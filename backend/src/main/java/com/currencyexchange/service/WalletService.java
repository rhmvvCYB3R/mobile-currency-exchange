package com.currencyexchange.service;

import com.currencyexchange.dto.WalletDtos.SimulatedTopUpRequest;
import com.currencyexchange.dto.WalletDtos.TopUpResponse;
import com.currencyexchange.dto.WalletDtos.WalletResponse;
import com.currencyexchange.entity.*;
import com.currencyexchange.exception.ApiException;
import com.currencyexchange.repository.TransactionRepository;
import com.currencyexchange.repository.UserRepository;
import com.currencyexchange.repository.WalletRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.List;
import java.util.Optional;

@Service
public class WalletService {

    private static final String TOP_UP_ENDPOINT = "POST:/api/wallets/top-up";
    private static final String SIMULATED_NOTICE = "Simulated virtual funding — no real money was transferred.";

    private final WalletRepository walletRepository;
    private final UserRepository userRepository;
    private final TransactionRepository transactionRepository;
    private final IdempotencyService idempotencyService;
    private final BigDecimal maxSimulatedTopUp;

    public WalletService(
        WalletRepository walletRepository,
        UserRepository userRepository,
        TransactionRepository transactionRepository,
        IdempotencyService idempotencyService,
        @Value("${app.limits.max-simulated-top-up:100000.00}") BigDecimal maxSimulatedTopUp
    ) {
        this.walletRepository = walletRepository;
        this.userRepository = userRepository;
        this.transactionRepository = transactionRepository;
        this.idempotencyService = idempotencyService;
        this.maxSimulatedTopUp = maxSimulatedTopUp;
    }

    @Transactional(readOnly = true)
    public List<WalletResponse> getUserWallets(Long userId) {
        return walletRepository.findAllByUserIdOrderByCurrencyCodeAsc(userId).stream()
            .map(WalletService::toDto)
            .toList();
    }

    @Transactional
    public TopUpResponse topUpSimulated(Long userId, SimulatedTopUpRequest request, String rawIdempotencyKey) {
        String idempotencyKey = idempotencyService.validateKey(rawIdempotencyKey);

        Optional<TopUpResponse> replay = idempotencyService.findExistingResponse(
            userId,
            idempotencyKey,
            TOP_UP_ENDPOINT,
            request,
            TopUpResponse.class
        );
        if (replay.isPresent()) {
            return replay.get();
        }

        BigDecimal amount = request.amount().setScale(4, RoundingMode.HALF_UP);
        if (amount.compareTo(BigDecimal.ZERO) <= 0) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "INVALID_AMOUNT", "Top-up amount must be positive");
        }
        if (amount.compareTo(maxSimulatedTopUp) > 0) {
            throw new ApiException(
                HttpStatus.BAD_REQUEST,
                "TOP_UP_LIMIT_EXCEEDED",
                "Single simulated top-up cannot exceed " + maxSimulatedTopUp + " PLN"
            );
        }

        User user = userRepository.findById(userId)
            .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "USER_NOT_FOUND", "User not found"));

        Wallet plnWallet = walletRepository.findByUserIdAndCurrencyCodeForUpdate(userId, "PLN")
            .orElseGet(() -> {
                Wallet w = new Wallet();
                w.setUser(user);
                w.setCurrencyCode("PLN");
                w.setBalance(BigDecimal.ZERO.setScale(4, RoundingMode.HALF_UP));
                return walletRepository.save(w);
            });

        plnWallet.setBalance(plnWallet.getBalance().add(amount).setScale(4, RoundingMode.HALF_UP));
        walletRepository.save(plnWallet);

        Transaction tx = new Transaction();
        tx.setUser(user);
        tx.setType(TransactionType.SIMULATED_TOP_UP);
        tx.setSourceCurrency("PLN");
        tx.setTargetCurrency("PLN");
        tx.setSourceAmount(amount);
        tx.setTargetAmount(amount);
        tx.setExchangeRate(BigDecimal.ONE.setScale(6, RoundingMode.HALF_UP));
        tx.setSimulated(true);
        tx.setStatus(TransactionStatus.COMPLETED);
        tx.setIdempotencyKey(idempotencyKey);
        tx.setDescription("Simulated virtual PLN account funding");
        tx = transactionRepository.save(tx);

        List<WalletResponse> updatedWallets = getUserWallets(userId);
        TopUpResponse response = new TopUpResponse(
            true,
            SIMULATED_NOTICE,
            TransactionService.toDto(tx),
            updatedWallets
        );

        idempotencyService.saveRecord(user, idempotencyKey, TOP_UP_ENDPOINT, request, HttpStatus.OK.value(), response);
        return response;
    }

    public static WalletResponse toDto(Wallet wallet) {
        return new WalletResponse(wallet.getCurrencyCode(), wallet.getBalance(), wallet.getUpdatedAt());
    }
}
