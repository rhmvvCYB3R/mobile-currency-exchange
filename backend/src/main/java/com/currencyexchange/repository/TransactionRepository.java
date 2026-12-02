package com.currencyexchange.repository;

import com.currencyexchange.entity.Transaction;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface TransactionRepository extends JpaRepository<Transaction, Long> {
    List<Transaction> findAllByUserIdOrderByCreatedAtDescIdDesc(Long userId);
}
