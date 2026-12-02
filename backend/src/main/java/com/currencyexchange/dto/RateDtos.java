package com.currencyexchange.dto;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;

public final class RateDtos {

    private RateDtos() {}

    public record ExchangeRateItem(
        String currencyCode,
        String currencyName,
        String tableType,
        BigDecimal midRate,
        BigDecimal bidRate,
        BigDecimal askRate,
        LocalDate effectiveDate
    ) {}

    public record CurrentRatesResponse(
        String baseCurrency,
        String source,
        boolean stale,
        Instant fetchedAt,
        List<ExchangeRateItem> rates
    ) {}

    public record HistoricalRatePoint(
        LocalDate effectiveDate,
        BigDecimal midRate,
        String tableNo
    ) {}

    public record RateHistoryResponse(
        String currencyCode,
        String currencyName,
        String baseCurrency,
        int daysRequested,
        String source,
        List<HistoricalRatePoint> history
    ) {}
}
