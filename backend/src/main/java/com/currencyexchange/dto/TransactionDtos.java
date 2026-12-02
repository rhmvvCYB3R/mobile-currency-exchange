package com.currencyexchange.dto;

import com.currencyexchange.entity.TransactionStatus;
import com.currencyexchange.entity.TransactionType;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;

public final class TransactionDtos {

    private TransactionDtos() {}

    public record TransactionResponse(
        Long id,
        TransactionType type,
        String sourceCurrency,
        String targetCurrency,
        BigDecimal sourceAmount,
        BigDecimal targetAmount,
        BigDecimal exchangeRate,
        String rateTable,
        LocalDate rateEffectiveDate,
        boolean simulated,
        TransactionStatus status,
        String idempotencyKey,
        String description,
        Instant createdAt
    ) {}
}
