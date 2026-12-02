package com.currencyexchange.dto;

import java.time.Instant;
import java.util.Map;

public record ApiErrorResponse(
    String code,
    String message,
    int status,
    Instant timestamp,
    Map<String, String> fieldErrors
) {}
