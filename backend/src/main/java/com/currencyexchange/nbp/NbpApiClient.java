package com.currencyexchange.nbp;

import com.currencyexchange.dto.RateDtos.ExchangeRateItem;
import com.currencyexchange.dto.RateDtos.HistoricalRatePoint;
import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.util.*;
import java.util.concurrent.CompletableFuture;

@Component
public class NbpApiClient {

    private static final BigDecimal TABLE_A_SPREAD = new BigDecimal("0.0100");
    private final RestClient restClient;

    public NbpApiClient(
        @Value("${app.nbp.base-url}") String baseUrl,
        @Value("${app.nbp.connect-timeout-ms:5000}") int connectTimeoutMs,
        @Value("${app.nbp.read-timeout-ms:8000}") int readTimeoutMs
    ) {
        SimpleClientHttpRequestFactory factory = new SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(connectTimeoutMs);
        factory.setReadTimeout(readTimeoutMs);

        this.restClient = RestClient.builder()
            .baseUrl(baseUrl)
            .requestFactory(factory)
            .build();
    }

    public List<ExchangeRateItem> fetchCurrentRates() {
        CompletableFuture<List<NbpTableResponse>> tableAFuture = CompletableFuture.supplyAsync(() ->
            restClient.get()
                .uri("/exchangerates/tables/A/?format=json")
                .retrieve()
                .body(new ParameterizedTypeReference<>() {})
        );

        CompletableFuture<List<NbpTableResponse>> tableCFuture = CompletableFuture.supplyAsync(() -> {
            try {
                return restClient.get()
                    .uri("/exchangerates/tables/C/?format=json")
                    .retrieve()
                    .body(new ParameterizedTypeReference<>() {});
            } catch (Exception ignored) {
                // Table A mid rates remain available even if Table C temporarily fails
                return List.of();
            }
        });

        List<NbpTableResponse> tableAResponses = tableAFuture.join();
        if (tableAResponses == null || tableAResponses.isEmpty()) {
            throw new IllegalStateException("Empty NBP Table A response");
        }

        NbpTableResponse tableA = tableAResponses.getFirst();
        LocalDate tableADate = LocalDate.parse(tableA.effectiveDate());

        Map<String, NbpRateEntry> tableCMap = new HashMap<>();
        LocalDate tableCDate = tableADate;
        List<NbpTableResponse> tableCResponses = tableCFuture.join();
        if (tableCResponses != null && !tableCResponses.isEmpty()) {
            NbpTableResponse tableC = tableCResponses.getFirst();
            tableCDate = LocalDate.parse(tableC.effectiveDate());
            for (NbpRateEntry entry : tableC.rates()) {
                tableCMap.put(entry.code().toUpperCase(Locale.ROOT), entry);
            }
        }

        List<ExchangeRateItem> result = new ArrayList<>();
        for (NbpRateEntry entryA : tableA.rates()) {
            String code = entryA.code().toUpperCase(Locale.ROOT);
            BigDecimal mid = entryA.mid().setScale(6, RoundingMode.HALF_UP);
            NbpRateEntry entryC = tableCMap.get(code);

            if (entryC != null && entryC.bid() != null && entryC.ask() != null) {
                result.add(new ExchangeRateItem(
                    code,
                    entryA.currency(),
                    "C",
                    mid,
                    entryC.bid().setScale(6, RoundingMode.HALF_UP),
                    entryC.ask().setScale(6, RoundingMode.HALF_UP),
                    tableCDate
                ));
            } else {
                BigDecimal bid = mid.multiply(BigDecimal.ONE.subtract(TABLE_A_SPREAD)).setScale(6, RoundingMode.HALF_UP);
                BigDecimal ask = mid.multiply(BigDecimal.ONE.add(TABLE_A_SPREAD)).setScale(6, RoundingMode.HALF_UP);
                result.add(new ExchangeRateItem(
                    code,
                    entryA.currency(),
                    "A",
                    mid,
                    bid,
                    ask,
                    tableADate
                ));
            }
        }
        return result;
    }

    public NbpHistoryPayload fetchRateHistory(String currencyCode, int days) {
        int clampedDays = Math.max(1, Math.min(days, 90));
        NbpSingleCurrencyResponse response = restClient.get()
            .uri("/exchangerates/rates/a/{code}/last/{count}/?format=json", currencyCode, clampedDays)
            .retrieve()
            .body(NbpSingleCurrencyResponse.class);

        if (response == null || response.rates() == null) {
            throw new IllegalStateException("Empty NBP historical rates response");
        }

        List<HistoricalRatePoint> points = response.rates().stream()
            .map(r -> new HistoricalRatePoint(
                LocalDate.parse(r.effectiveDate()),
                r.mid().setScale(6, RoundingMode.HALF_UP),
                r.no()
            ))
            .toList();

        return new NbpHistoryPayload(response.code(), response.currency(), points);
    }

    public record NbpHistoryPayload(String currencyCode, String currencyName, List<HistoricalRatePoint> points) {}

    @JsonIgnoreProperties(ignoreUnknown = true)
    record NbpTableResponse(String table, String no, String effectiveDate, List<NbpRateEntry> rates) {}

    @JsonIgnoreProperties(ignoreUnknown = true)
    record NbpRateEntry(String currency, String code, BigDecimal mid, BigDecimal bid, BigDecimal ask) {}

    @JsonIgnoreProperties(ignoreUnknown = true)
    record NbpSingleCurrencyResponse(String table, String currency, String code, List<NbpHistoricalEntry> rates) {}

    @JsonIgnoreProperties(ignoreUnknown = true)
    record NbpHistoricalEntry(String no, String effectiveDate, BigDecimal mid) {}
}
