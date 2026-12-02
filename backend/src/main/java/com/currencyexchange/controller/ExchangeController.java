package com.currencyexchange.controller;

import com.currencyexchange.dto.ExchangeDtos.TradeRequest;
import com.currencyexchange.dto.ExchangeDtos.TradeResponse;
import com.currencyexchange.security.AuthenticatedUserPrincipal;
import com.currencyexchange.service.ExchangeService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/exchange")
public class ExchangeController {

    private final ExchangeService exchangeService;

    public ExchangeController(ExchangeService exchangeService) {
        this.exchangeService = exchangeService;
    }

    @PostMapping("/buy")
    public ResponseEntity<TradeResponse> buyCurrency(
        @AuthenticationPrincipal AuthenticatedUserPrincipal principal,
        @RequestHeader(value = "Idempotency-Key", required = false) String idempotencyKey,
        @Valid @RequestBody TradeRequest request
    ) {
        return ResponseEntity.ok(exchangeService.buyCurrency(principal.getId(), request, idempotencyKey));
    }

    @PostMapping("/sell")
    public ResponseEntity<TradeResponse> sellCurrency(
        @AuthenticationPrincipal AuthenticatedUserPrincipal principal,
        @RequestHeader(value = "Idempotency-Key", required = false) String idempotencyKey,
        @Valid @RequestBody TradeRequest request
    ) {
        return ResponseEntity.ok(exchangeService.sellCurrency(principal.getId(), request, idempotencyKey));
    }
}
