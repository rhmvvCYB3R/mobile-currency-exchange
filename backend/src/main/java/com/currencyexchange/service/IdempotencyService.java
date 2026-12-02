package com.currencyexchange.service;

import com.currencyexchange.entity.IdempotencyRecord;
import com.currencyexchange.entity.User;
import com.currencyexchange.exception.ApiException;
import com.currencyexchange.repository.IdempotencyRecordRepository;
import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.HexFormat;
import java.util.Optional;

@Service
public class IdempotencyService {

    private final IdempotencyRecordRepository repository;
    private final ObjectMapper objectMapper;

    public IdempotencyService(IdempotencyRecordRepository repository, ObjectMapper objectMapper) {
        this.repository = repository;
        this.objectMapper = objectMapper;
    }

    public String validateKey(String idempotencyKey) {
        if (idempotencyKey == null || idempotencyKey.isBlank()) {
            throw new ApiException(
                HttpStatus.BAD_REQUEST,
                "MISSING_IDEMPOTENCY_KEY",
                "Idempotency-Key header is required for data-changing operations"
            );
        }
        String trimmed = idempotencyKey.trim();
        if (trimmed.length() > 100) {
            throw new ApiException(
                HttpStatus.BAD_REQUEST,
                "INVALID_IDEMPOTENCY_KEY",
                "Idempotency-Key must be at most 100 characters"
            );
        }
        return trimmed;
    }

    public <T> Optional<T> findExistingResponse(
        Long userId,
        String idempotencyKey,
        String endpoint,
        Object requestPayload,
        Class<T> responseType
    ) {
        String requestHash = hashPayload(requestPayload);
        Optional<IdempotencyRecord> existing = repository.findByUserIdAndIdempotencyKeyAndEndpoint(
            userId,
            idempotencyKey,
            endpoint
        );

        if (existing.isEmpty()) {
            return Optional.empty();
        }

        IdempotencyRecord record = existing.get();
        if (!record.getRequestHash().equals(requestHash)) {
            throw new ApiException(
                HttpStatus.CONFLICT,
                "IDEMPOTENCY_CONFLICT",
                "Idempotency-Key was already used with a different request payload"
            );
        }

        try {
            return Optional.of(objectMapper.readValue(record.getResponseBody(), responseType));
        } catch (JsonProcessingException e) {
            throw new ApiException(
                HttpStatus.INTERNAL_SERVER_ERROR,
                "IDEMPOTENCY_DESERIALIZATION_ERROR",
                "Failed to restore idempotent response"
            );
        }
    }

    public void saveRecord(
        User user,
        String idempotencyKey,
        String endpoint,
        Object requestPayload,
        int status,
        Object responseBody
    ) {
        try {
            IdempotencyRecord record = new IdempotencyRecord();
            record.setUser(user);
            record.setIdempotencyKey(idempotencyKey);
            record.setEndpoint(endpoint);
            record.setRequestHash(hashPayload(requestPayload));
            record.setResponseStatus(status);
            record.setResponseBody(objectMapper.writeValueAsString(responseBody));
            repository.save(record);
        } catch (JsonProcessingException e) {
            throw new ApiException(
                HttpStatus.INTERNAL_SERVER_ERROR,
                "IDEMPOTENCY_SERIALIZATION_ERROR",
                "Failed to persist idempotency record"
            );
        }
    }

    private String hashPayload(Object payload) {
        try {
            String json = objectMapper.writeValueAsString(payload);
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            byte[] hash = digest.digest(json.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(hash);
        } catch (JsonProcessingException | NoSuchAlgorithmException e) {
            throw new IllegalStateException("Failed to hash request payload", e);
        }
    }
}
