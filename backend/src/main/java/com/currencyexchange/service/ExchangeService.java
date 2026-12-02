package com.currencyexchange.service;

import com.currencyexchange.dto.ExchangeDtos.TradeRequest;
import com.currencyexchange.dto.ExchangeDtos.TradeResponse;
import com.currencyexchange.dto.RateDtos.ExchangeRateItem;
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
import java.util.Locale;
import java.util.Optional;

@Service
public class ExchangeService {

    private final UserRepository userRepository;
    private final WalletRepository walletRepository;
    private final TransactionRepository transactionRepository;
    private final RateService rateService;
    private final IdempotencyService idempotencyService;
    private final BigDecimal maxTradePln;

    public ExchangeService(
        UserRepository userRepository,
        WalletRepository walletRepository,
        TransactionRepository transactionRepository,
        RateService rateService,
        IdempotencyService idempotencyService,
        @Value("${app.limits.max-trade-pln:500000.00}") BigDecimal maxTradePln
    ) {
        this.userRepository = userRepository;
        this.walletRepository = walletRepository;
        this.transactionRepository = transactionRepository;
        this.rateService = rateService;
        this.idempotencyService = idempotencyService;
        this.maxTradePln = maxTradePln;
    }

    @Transactional
    public TradeResponse buyCurrency(Long userId, TradeRequest request, String rawIdempotencyKey) {
        return executeTrade(userId, TransactionType.BUY, request, rawIdempotencyKey);
    }

    @Transactional
    public TradeResponse sellCurrency(Long userId, TradeRequest request, String rawIdempotencyKey) {
        return executeTrade(userId, TransactionType.SELL, request, rawIdempotencyKey);
    }

    private TradeResponse executeTrade(
        Long userId,
        TransactionType type,
        TradeRequest request,
        String rawIdempotencyKey
    ) {
        String endpoint = type == TransactionType.BUY
            ? "POST:/api/exchange/buy"
            : "POST:/api/exchange/sell";
        String idempotencyKey = idempotencyService.validateKey(rawIdempotencyKey);
        String currencyCode = request.currencyCode().trim().toUpperCase(Locale.ROOT);
        TradeRequest normalizedRequest = new TradeRequest(currencyCode, request.foreignAmount());

        Optional<TradeResponse> replay = idempotencyService.findExistingResponse(
            userId,
            idempotencyKey,
            endpoint,
            normalizedRequest,
            TradeResponse.class
        );
        if (replay.isPresent()) {
            return replay.get();
        }

        BigDecimal foreignAmount = request.foreignAmount().setScale(4, RoundingMode.HALF_UP);
        if (foreignAmount.compareTo(BigDecimal.ZERO) <= 0) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "INVALID_AMOUNT", "Trade amount must be positive");
        }

        ExchangeRateItem rateItem = rateService.getAuthoritativeRate(currencyCode);
        BigDecimal appliedRate = type == TransactionType.BUY ? rateItem.askRate() : rateItem.bidRate();
        BigDecimal plnAmount = foreignAmount.multiply(appliedRate).setScale(4, RoundingMode.HALF_UP);

        if (plnAmount.compareTo(BigDecimal.ZERO) <= 0) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "AMOUNT_TOO_SMALL", "Calculated PLN amount is too small");
        }
        if (plnAmount.compareTo(maxTradePln) > 0) {
            throw new ApiException(
                HttpStatus.BAD_REQUEST,
                "TRADE_LIMIT_EXCEEDED",
                "Single trade cannot exceed " + maxTradePln + " PLN"
            );
        }

        User user = userRepository.findById(userId)
            .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "USER_NOT_FOUND", "User not found"));

        // Lock PLN wallet before foreign wallet in deterministic order to avoid deadlocks
        Wallet plnWallet = getOrCreateLockedWallet(user, "PLN");
        Wallet foreignWallet = getOrCreateLockedWallet(user, currencyCode);

        if (type == TransactionType.BUY) {
            if (plnWallet.getBalance().compareTo(plnAmount) < 0) {
                throw new ApiException(
                    HttpStatus.UNPROCESSABLE_ENTITY,
                    "INSUFFICIENT_PLN_BALANCE",
                    "Insufficient PLN balance. Required: " + plnAmount + " PLN, Available: " + plnWallet.getBalance() + " PLN"
                );
            }
            plnWallet.setBalance(plnWallet.getBalance().subtract(plnAmount).setScale(4, RoundingMode.HALF_UP));
            foreignWallet.setBalance(foreignWallet.getBalance().add(foreignAmount).setScale(4, RoundingMode.HALF_UP));
        } else {
            if (foreignWallet.getBalance().compareTo(foreignAmount) < 0) {
                throw new ApiException(
                    HttpStatus.UNPROCESSABLE_ENTITY,
                    "INSUFFICIENT_CURRENCY_BALANCE",
                    "Insufficient " + currencyCode + " balance. Required: " + foreignAmount + ", Available: " + foreignWallet.getBalance()
                );
            }
            foreignWallet.setBalance(foreignWallet.getBalance().subtract(foreignAmount).setScale(4, RoundingMode.HALF_UP));
            plnWallet.setBalance(plnWallet.getBalance().add(plnAmount).setScale(4, RoundingMode.HALF_UP));
        }

        walletRepository.save(plnWallet);
        walletRepository.save(foreignWallet);

        Transaction tx = new Transaction();
        tx.setUser(user);
        tx.setType(type);
        tx.setSourceCurrency(type == TransactionType.BUY ? "PLN" : currencyCode);
        tx.setTargetCurrency(type == TransactionType.BUY ? currencyCode : "PLN");
        tx.setSourceAmount(type == TransactionType.BUY ? plnAmount : foreignAmount);
        tx.setTargetAmount(type == TransactionType.BUY ? foreignAmount : plnAmount);
        tx.setExchangeRate(appliedRate);
        tx.setRateTable("NBP-" + rateItem.tableType());
        tx.setRateEffectiveDate(rateItem.effectiveDate());
        tx.setSimulated(false);
        tx.setStatus(TransactionStatus.COMPLETED);
        tx.setIdempotencyKey(idempotencyKey);
        tx.setDescription(
            (type == TransactionType.BUY ? "Bought " : "Sold ") + foreignAmount + " " + currencyCode + " at NBP rate " + appliedRate
        );
        tx = transactionRepository.save(tx);

        List<WalletResponse> wallets = walletRepository.findAllByUserIdOrderByCurrencyCodeAsc(userId).stream()
            .map(WalletService::toDto)
            .toList();

        TradeResponse response = new TradeResponse(TransactionService.toDto(tx), wallets);
        idempotencyService.saveRecord(user, idempotencyKey, endpoint, normalizedRequest, HttpStatus.OK.value(), response);
        return response;
    }

    private Wallet getOrCreateLockedWallet(User user, String currencyCode) {
        return walletRepository.findByUserIdAndCurrencyCodeForUpdate(user.getId(), currencyCode)
            .orElseGet(() -> {
                Wallet w = new Wallet();
                w.setUser(user);
                w.setCurrencyCode(currencyCode);
                w.setBalance(BigDecimal.ZERO.setScale(4, RoundingMode.HALF_UP));
                return walletRepository.save(w);
            });
    }
}
