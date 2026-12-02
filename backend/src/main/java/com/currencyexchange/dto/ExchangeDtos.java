package com.currencyexchange.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import java.math.BigDecimal;
import java.util.List;

public final class ExchangeDtos {

    private ExchangeDtos() {}

    public record TradeRequest(
        @NotBlank(message = "Currency code is required")
        @Pattern(regexp = "^[A-Za-z]{3}$", message = "Currency code must be a 3-letter ISO code")
        String currencyCode,

        @NotNull(message = "Foreign currency amount is required")
        @DecimalMin(value = "0.01", message = "Amount must be at least 0.01")
        BigDecimal foreignAmount
    ) {}

    public record TradeResponse(
        TransactionDtos.TransactionResponse transaction,
        List<WalletDtos.WalletResponse> wallets
    ) {}
}
