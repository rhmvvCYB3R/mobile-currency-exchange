package com.currencyexchange.repository;

import com.currencyexchange.entity.Wallet;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface WalletRepository extends JpaRepository<Wallet, Long> {

    List<Wallet> findAllByUserIdOrderByCurrencyCodeAsc(Long userId);

    Optional<Wallet> findByUserIdAndCurrencyCode(Long userId, String currencyCode);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT w FROM Wallet w WHERE w.user.id = :userId AND w.currencyCode = :currencyCode")
    Optional<Wallet> findByUserIdAndCurrencyCodeForUpdate(
        @Param("userId") Long userId,
        @Param("currencyCode") String currencyCode
    );
}
