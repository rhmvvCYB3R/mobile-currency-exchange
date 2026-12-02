package com.currencyexchange.repository;

import com.currencyexchange.entity.CachedExchangeRate;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface CachedExchangeRateRepository extends JpaRepository<CachedExchangeRate, Long> {
    List<CachedExchangeRate> findAllByOrderByCurrencyCodeAsc();
    Optional<CachedExchangeRate> findByCurrencyCode(String currencyCode);
}
