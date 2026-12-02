package com.currencyexchange;

import com.currencyexchange.dto.RateDtos.ExchangeRateItem;
import com.currencyexchange.dto.RateDtos.HistoricalRatePoint;
import com.currencyexchange.nbp.NbpApiClient;
import com.currencyexchange.nbp.NbpApiClient.NbpHistoryPayload;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class CurrencyExchangeIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @MockitoBean
    private NbpApiClient nbpApiClient;

    @BeforeEach
    void setupRatesMock() {
        List<ExchangeRateItem> rates = List.of(
            new ExchangeRateItem(
                "EUR",
                "euro",
                "C",
                new BigDecimal("4.300000"),
                new BigDecimal("4.250000"),
                new BigDecimal("4.350000"),
                LocalDate.of(2026, 12, 1)
            ),
            new ExchangeRateItem(
                "USD",
                "dolar amerykański",
                "C",
                new BigDecimal("4.000000"),
                new BigDecimal("3.950000"),
                new BigDecimal("4.050000"),
                LocalDate.of(2026, 12, 1)
            )
        );
        when(nbpApiClient.fetchCurrentRates()).thenReturn(rates);
        when(nbpApiClient.fetchRateHistory("EUR", 7)).thenReturn(
            new NbpHistoryPayload(
                "EUR",
                "euro",
                List.of(
                    new HistoricalRatePoint(LocalDate.of(2026, 11, 29), new BigDecimal("4.280000"), "231/A/NBP/2026"),
                    new HistoricalRatePoint(LocalDate.of(2026, 12, 1), new BigDecimal("4.300000"), "233/A/NBP/2026")
                )
            )
        );
    }

    @Test
    void healthEndpointIsPublic() throws Exception {
        mockMvc.perform(get("/api/health"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.status").value("UP"));
    }

    @Test
    void fullUserExchangeFlowWithIdempotencyAndValidation() throws Exception {
        String email = "alice+" + UUID.randomUUID() + "@example.com";

        // 1. Register
        MvcResult regResult = mockMvc.perform(post("/api/auth/register")
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                    {"email":"%s","fullName":"Alice Tester","password":"secret123"}
                    """.formatted(email)))
            .andExpect(status().isCreated())
            .andExpect(jsonPath("$.token").isNotEmpty())
            .andExpect(jsonPath("$.user.email").value(email))
            .andReturn();

        String token = objectMapper.readTree(regResult.getResponse().getContentAsString()).get("token").asText();

        // Duplicate registration rejected
        mockMvc.perform(post("/api/auth/register")
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                    {"email":"%s","fullName":"Alice Tester","password":"secret123"}
                    """.formatted(email)))
            .andExpect(status().isConflict())
            .andExpect(jsonPath("$.code").value("EMAIL_ALREADY_EXISTS"));

        // Protected endpoint rejects unauthenticated call
        mockMvc.perform(get("/api/wallets"))
            .andExpect(status().isUnauthorized());

        // 2. Simulated top-up requires Idempotency-Key
        mockMvc.perform(post("/api/wallets/top-up")
                .header("Authorization", "Bearer " + token)
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                    {"amount":1000.00}
                    """))
            .andExpect(status().isBadRequest())
            .andExpect(jsonPath("$.code").value("MISSING_IDEMPOTENCY_KEY"));

        // 3. Simulated top-up succeeds and is idempotent on retry
        String topUpKey = UUID.randomUUID().toString();
        mockMvc.perform(post("/api/wallets/top-up")
                .header("Authorization", "Bearer " + token)
                .header("Idempotency-Key", topUpKey)
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                    {"amount":1000.00}
                    """))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.simulated").value(true))
            .andExpect(jsonPath("$.transaction.simulated").value(true))
            .andExpect(jsonPath("$.wallets[0].balance").value(1000.0));

        // Retry with same Idempotency-Key does NOT double-credit
        mockMvc.perform(post("/api/wallets/top-up")
                .header("Authorization", "Bearer " + token)
                .header("Idempotency-Key", topUpKey)
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                    {"amount":1000.00}
                    """))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.wallets[0].balance").value(1000.0));

        // Reusing same key with different payload returns 409 Conflict
        mockMvc.perform(post("/api/wallets/top-up")
                .header("Authorization", "Bearer " + token)
                .header("Idempotency-Key", topUpKey)
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                    {"amount":500.00}
                    """))
            .andExpect(status().isConflict())
            .andExpect(jsonPath("$.code").value("IDEMPOTENCY_CONFLICT"));

        // 4. Buy 100 EUR at authoritative NBP ask rate (4.35 -> 435.00 PLN)
        String buyKey = UUID.randomUUID().toString();
        MvcResult buyResult = mockMvc.perform(post("/api/exchange/buy")
                .header("Authorization", "Bearer " + token)
                .header("Idempotency-Key", buyKey)
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                    {"currencyCode":"EUR","foreignAmount":100.00}
                    """))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.transaction.type").value("BUY"))
            .andExpect(jsonPath("$.transaction.sourceAmount").value(435.0))
            .andExpect(jsonPath("$.transaction.targetAmount").value(100.0))
            .andExpect(jsonPath("$.transaction.exchangeRate").value(4.35))
            .andReturn();

        JsonNode buyJson = objectMapper.readTree(buyResult.getResponse().getContentAsString());
        assertThat(buyJson.get("wallets").size()).isEqualTo(2);

        // Retry same buy with same Idempotency-Key must not charge again
        mockMvc.perform(post("/api/exchange/buy")
                .header("Authorization", "Bearer " + token)
                .header("Idempotency-Key", buyKey)
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                    {"currencyCode":"EUR","foreignAmount":100.00}
                    """))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.wallets[?(@.currencyCode=='PLN')].balance").value(565.0));

        // 5. Attempting to buy more EUR than PLN balance allows returns 422
        mockMvc.perform(post("/api/exchange/buy")
                .header("Authorization", "Bearer " + token)
                .header("Idempotency-Key", UUID.randomUUID().toString())
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                    {"currencyCode":"EUR","foreignAmount":500.00}
                    """))
            .andExpect(status().isUnprocessableEntity())
            .andExpect(jsonPath("$.code").value("INSUFFICIENT_PLN_BALANCE"));

        // 6. Sell 50 EUR at authoritative NBP bid rate (4.25 -> +212.50 PLN)
        mockMvc.perform(post("/api/exchange/sell")
                .header("Authorization", "Bearer " + token)
                .header("Idempotency-Key", UUID.randomUUID().toString())
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                    {"currencyCode":"EUR","foreignAmount":50.00}
                    """))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.transaction.type").value("SELL"))
            .andExpect(jsonPath("$.transaction.targetAmount").value(212.5))
            .andExpect(jsonPath("$.wallets[?(@.currencyCode=='EUR')].balance").value(50.0))
            .andExpect(jsonPath("$.wallets[?(@.currencyCode=='PLN')].balance").value(777.5));

        // 7. Selling more EUR than held returns 422
        mockMvc.perform(post("/api/exchange/sell")
                .header("Authorization", "Bearer " + token)
                .header("Idempotency-Key", UUID.randomUUID().toString())
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                    {"currencyCode":"EUR","foreignAmount":99.00}
                    """))
            .andExpect(status().isUnprocessableEntity())
            .andExpect(jsonPath("$.code").value("INSUFFICIENT_CURRENCY_BALANCE"));

        // 8. Transaction history shows 3 completed transactions
        mockMvc.perform(get("/api/transactions")
                .header("Authorization", "Bearer " + token))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.length()").value(3));
    }

    @Test
    void ratesEndpointFallsBackToCachedRatesWhenNbpFails() throws Exception {
        // First fetch succeeds and populates DB cache
        mockMvc.perform(get("/api/rates/current?refresh=true"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.source").value("NBP_LIVE"))
            .andExpect(jsonPath("$.stale").value(false))
            .andExpect(jsonPath("$.rates[0].currencyCode").value("EUR"));

        // Simulate NBP API outage
        when(nbpApiClient.fetchCurrentRates()).thenThrow(new RuntimeException("NBP timeout"));

        mockMvc.perform(get("/api/rates/current?refresh=true"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.source").value("NBP_CACHE_FALLBACK"))
            .andExpect(jsonPath("$.stale").value(true))
            .andExpect(jsonPath("$.rates.length()").value(2));

        // Historical rates endpoint
        mockMvc.perform(get("/api/rates/EUR/history?days=7"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.currencyCode").value("EUR"))
            .andExpect(jsonPath("$.history.length()").value(2));
    }
}
