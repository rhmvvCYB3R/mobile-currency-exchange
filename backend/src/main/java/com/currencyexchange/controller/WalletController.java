package com.currencyexchange.controller;

import com.currencyexchange.dto.WalletDtos.SimulatedTopUpRequest;
import com.currencyexchange.dto.WalletDtos.TopUpResponse;
import com.currencyexchange.dto.WalletDtos.WalletResponse;
import com.currencyexchange.security.AuthenticatedUserPrincipal;
import com.currencyexchange.service.WalletService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/wallets")
public class WalletController {

    private final WalletService walletService;

    public WalletController(WalletService walletService) {
        this.walletService = walletService;
    }

    @GetMapping
    public ResponseEntity<List<WalletResponse>> getWallets(
        @AuthenticationPrincipal AuthenticatedUserPrincipal principal
    ) {
        return ResponseEntity.ok(walletService.getUserWallets(principal.getId()));
    }

    @PostMapping("/top-up")
    public ResponseEntity<TopUpResponse> topUpSimulated(
        @AuthenticationPrincipal AuthenticatedUserPrincipal principal,
        @RequestHeader(value = "Idempotency-Key", required = false) String idempotencyKey,
        @Valid @RequestBody SimulatedTopUpRequest request
    ) {
        return ResponseEntity.ok(walletService.topUpSimulated(principal.getId(), request, idempotencyKey));
    }
}
