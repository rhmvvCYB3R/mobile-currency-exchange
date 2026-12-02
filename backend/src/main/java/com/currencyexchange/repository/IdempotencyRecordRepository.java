package com.currencyexchange.repository;

import com.currencyexchange.entity.IdempotencyRecord;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface IdempotencyRecordRepository extends JpaRepository<IdempotencyRecord, Long> {
    Optional<IdempotencyRecord> findByUserIdAndIdempotencyKeyAndEndpoint(
        Long userId,
        String idempotencyKey,
        String endpoint
    );
}
