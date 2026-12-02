package com.currencyexchange.service;

import com.currencyexchange.dto.TransactionDtos.TransactionResponse;
import com.currencyexchange.entity.Transaction;
import com.currencyexchange.repository.TransactionRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class TransactionService {

    private final TransactionRepository transactionRepository;

    public TransactionService(TransactionRepository transactionRepository) {
        this.transactionRepository = transactionRepository;
    }

    @Transactional(readOnly = true)
    public List<TransactionResponse> getUserTransactions(Long userId) {
        return transactionRepository.findAllByUserIdOrderByCreatedAtDescIdDesc(userId).stream()
            .map(TransactionService::toDto)
            .toList();
    }

    public static TransactionResponse toDto(Transaction tx) {
        return new TransactionResponse(
            tx.getId(),
            tx.getType(),
            tx.getSourceCurrency(),
            tx.getTargetCurrency(),
            tx.getSourceAmount(),
            tx.getTargetAmount(),
            tx.getExchangeRate(),
            tx.getRateTable(),
            tx.getRateEffectiveDate(),
            tx.isSimulated(),
            tx.getStatus(),
            tx.getIdempotencyKey(),
            tx.getDescription(),
            tx.getCreatedAt()
        );
    }
}
