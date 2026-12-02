package com.currencyexchange.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotNull;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

public final class WalletDtos {

    private WalletDtos() {}

    public record WalletResponse(
        String currencyCode,
        BigDecimal balance,
        Instant updatedAt
    ) {}

    public record SimulatedTopUpRequest(
        @NotNull(message = "Amount is required")
        @DecimalMin(value = "0.01", message = "Top-up amount must be at least 0.01 PLN")
        BigDecimal amount
    ) {}

    public record TopUpResponse(
        boolean simulated,
        String notice,
        TransactionDtos.TransactionResponse transaction,
        List<WalletResponse> wallets
    ) {}
}
