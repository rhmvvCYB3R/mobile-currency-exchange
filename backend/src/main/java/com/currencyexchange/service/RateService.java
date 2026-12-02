package com.currencyexchange.service;

import com.currencyexchange.dto.RateDtos.CurrentRatesResponse;
import com.currencyexchange.dto.RateDtos.ExchangeRateItem;
import com.currencyexchange.dto.RateDtos.RateHistoryResponse;
import com.currencyexchange.entity.CachedExchangeRate;
import com.currencyexchange.exception.ApiException;
import com.currencyexchange.nbp.NbpApiClient;
import com.currencyexchange.nbp.NbpApiClient.NbpHistoryPayload;
import com.currencyexchange.repository.CachedExchangeRateRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
public class RateService {

    private final NbpApiClient nbpApiClient;
    private final CachedExchangeRateRepository cacheRepository;
    private final Duration cacheTtl;

    public RateService(
        NbpApiClient nbpApiClient,
        CachedExchangeRateRepository cacheRepository,
        @Value("${app.nbp.cache-ttl-minutes:15}") long cacheTtlMinutes
    ) {
        this.nbpApiClient = nbpApiClient;
        this.cacheRepository = cacheRepository;
        this.cacheTtl = Duration.ofMinutes(cacheTtlMinutes);
    }

    @Transactional
    public CurrentRatesResponse getCurrentRates(boolean forceRefresh) {
        List<CachedExchangeRate> cached = cacheRepository.findAllByOrderByCurrencyCodeAsc();
        Instant now = Instant.now();

        if (!forceRefresh && !cached.isEmpty()) {
            Instant latestFetch = cached.stream()
                .map(CachedExchangeRate::getFetchedAt)
                .max(Instant::compareTo)
                .orElse(Instant.EPOCH);
            if (Duration.between(latestFetch, now).compareTo(cacheTtl) < 0) {
                return new CurrentRatesResponse(
                    "PLN",
                    "NBP_CACHE_FRESH",
                    false,
                    latestFetch,
                    cached.stream().map(this::toDto).toList()
                );
            }
        }

        try {
            List<ExchangeRateItem> liveRates = nbpApiClient.fetchCurrentRates();
            saveCache(liveRates, now);
            return new CurrentRatesResponse(
                "PLN",
                "NBP_LIVE",
                false,
                now,
                liveRates
            );
        } catch (Exception ex) {
            if (!cached.isEmpty()) {
                Instant latestFetch = cached.stream()
                    .map(CachedExchangeRate::getFetchedAt)
                    .max(Instant::compareTo)
                    .orElse(now);
                return new CurrentRatesResponse(
                    "PLN",
                    "NBP_CACHE_FALLBACK",
                    true,
                    latestFetch,
                    cached.stream().map(this::toDto).toList()
                );
            }
            throw new ApiException(
                HttpStatus.SERVICE_UNAVAILABLE,
                "NBP_UNAVAILABLE",
                "Unable to fetch exchange rates from NBP API and no cached rates are available"
            );
        }
    }

    @Transactional
    public ExchangeRateItem getAuthoritativeRate(String currencyCode) {
        String normalized = currencyCode.toUpperCase(Locale.ROOT);
        if ("PLN".equals(normalized)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "INVALID_CURRENCY", "Cannot exchange PLN to PLN");
        }
        CurrentRatesResponse current = getCurrentRates(false);
        return current.rates().stream()
            .filter(r -> r.currencyCode().equalsIgnoreCase(normalized))
            .findFirst()
            .orElseThrow(() -> new ApiException(
                HttpStatus.BAD_REQUEST,
                "UNSUPPORTED_CURRENCY",
                "Unsupported currency code: " + normalized
            ));
    }

    public RateHistoryResponse getRateHistory(String currencyCode, int days) {
        String normalized = currencyCode.toUpperCase(Locale.ROOT);
        int clampedDays = Math.max(1, Math.min(days, 90));
        try {
            NbpHistoryPayload payload = nbpApiClient.fetchRateHistory(normalized, clampedDays);
            return new RateHistoryResponse(
                payload.currencyCode(),
                payload.currencyName(),
                "PLN",
                clampedDays,
                "NBP_LIVE",
                payload.points()
            );
        } catch (Exception ex) {
            throw new ApiException(
                HttpStatus.SERVICE_UNAVAILABLE,
                "NBP_HISTORY_UNAVAILABLE",
                "Unable to fetch historical rates for " + normalized
            );
        }
    }

    private void saveCache(List<ExchangeRateItem> items, Instant fetchedAt) {
        Map<String, CachedExchangeRate> existingByCode = cacheRepository.findAll().stream()
            .collect(Collectors.toMap(CachedExchangeRate::getCurrencyCode, Function.identity()));

        List<CachedExchangeRate> toSave = items.stream().map(item -> {
            CachedExchangeRate entity = existingByCode.getOrDefault(item.currencyCode(), new CachedExchangeRate());
            entity.setCurrencyCode(item.currencyCode());
            entity.setCurrencyName(item.currencyName());
            entity.setTableType(item.tableType());
            entity.setMidRate(item.midRate());
            entity.setBidRate(item.bidRate());
            entity.setAskRate(item.askRate());
            entity.setEffectiveDate(item.effectiveDate());
            entity.setFetchedAt(fetchedAt);
            return entity;
        }).toList();

        cacheRepository.saveAll(toSave);
    }

    private ExchangeRateItem toDto(CachedExchangeRate entity) {
        return new ExchangeRateItem(
            entity.getCurrencyCode(),
            entity.getCurrencyName(),
            entity.getTableType(),
            entity.getMidRate(),
            entity.getBidRate(),
            entity.getAskRate(),
            entity.getEffectiveDate()
        );
    }
}
