package com.currencyexchange.controller;

import com.currencyexchange.dto.RateDtos.CurrentRatesResponse;
import com.currencyexchange.dto.RateDtos.RateHistoryResponse;
import com.currencyexchange.service.RateService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/rates")
public class RateController {

    private final RateService rateService;

    public RateController(RateService rateService) {
        this.rateService = rateService;
    }

    @GetMapping("/current")
    public ResponseEntity<CurrentRatesResponse> getCurrentRates(
        @RequestParam(defaultValue = "false") boolean refresh
    ) {
        return ResponseEntity.ok(rateService.getCurrentRates(refresh));
    }

    @GetMapping("/{currency}/history")
    public ResponseEntity<RateHistoryResponse> getRateHistory(
        @PathVariable String currency,
        @RequestParam(defaultValue = "30") int days
    ) {
        return ResponseEntity.ok(rateService.getRateHistory(currency, days));
    }
}
