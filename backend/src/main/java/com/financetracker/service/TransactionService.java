package com.financetracker.service;

import com.financetracker.dto.TransactionRequest;
import com.financetracker.dto.TransactionResponse;
import com.financetracker.entity.Transaction;
import com.financetracker.entity.TransactionType;
import com.financetracker.entity.User;
import com.financetracker.exception.ResourceNotFoundException;
import com.financetracker.repository.TransactionRepository;
import com.financetracker.repository.UserRepository;
import com.financetracker.security.UserPrincipal;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;

@Service
public class TransactionService {

    private final TransactionRepository transactionRepository;
    private final UserRepository userRepository;
    private final BudgetService budgetService;

    public TransactionService(TransactionRepository transactionRepository, UserRepository userRepository,
                              BudgetService budgetService) {
        this.transactionRepository = transactionRepository;
        this.userRepository = userRepository;
        this.budgetService = budgetService;
    }

    private Long currentUserId() {
        UserPrincipal principal = (UserPrincipal) SecurityContextHolder.getContext().getAuthentication().getPrincipal();
        return principal.getId();
    }

    @Transactional(readOnly = true)
    public Page<TransactionResponse> getTransactions(Pageable pageable, com.financetracker.entity.Category category,
                                                     TransactionType type, LocalDate startDate, LocalDate endDate) {
        Long userId = currentUserId();
        Page<Transaction> page = transactionRepository.findByUserIdAndFilters(userId, category, type, startDate, endDate, pageable);
        return page.map(TransactionResponse::from);
    }

    @Transactional(readOnly = true)
    public TransactionResponse getById(Long id) {
        Transaction t = transactionRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Transaction not found"));
        if (!t.getUser().getId().equals(currentUserId())) {
            throw new ResourceNotFoundException("Transaction not found");
        }
        return TransactionResponse.from(t);
    }

    @Transactional
    public TransactionResponse create(TransactionRequest request) {
        User user = userRepository.findById(currentUserId())
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));
        Transaction t = new Transaction();
        t.setUser(user);
        t.setAmount(request.getAmount());
        t.setCategory(request.getCategory());
        t.setDescription(request.getDescription());
        t.setDate(request.getDate());
        t.setType(request.getType());
        t = transactionRepository.save(t);
        if (request.getType() == TransactionType.EXPENSE) {
            budgetService.updateCurrentSpend(user.getId(), request.getCategory(), request.getDate(), request.getAmount());
        }
        return TransactionResponse.from(t);
    }

    @Transactional
    public TransactionResponse update(Long id, TransactionRequest request) {
        Transaction t = transactionRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Transaction not found"));
        if (!t.getUser().getId().equals(currentUserId())) {
            throw new ResourceNotFoundException("Transaction not found");
        }
        if (t.getType() == TransactionType.EXPENSE) {
            budgetService.updateCurrentSpend(t.getUser().getId(), t.getCategory(), t.getDate(), t.getAmount().negate());
        }
        t.setAmount(request.getAmount());
        t.setCategory(request.getCategory());
        t.setDescription(request.getDescription());
        t.setDate(request.getDate());
        t.setType(request.getType());
        t = transactionRepository.save(t);
        if (request.getType() == TransactionType.EXPENSE) {
            budgetService.updateCurrentSpend(t.getUser().getId(), request.getCategory(), request.getDate(), request.getAmount());
        }
        return TransactionResponse.from(t);
    }

    @Transactional
    public void delete(Long id) {
        Transaction t = transactionRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Transaction not found"));
        if (!t.getUser().getId().equals(currentUserId())) {
            throw new ResourceNotFoundException("Transaction not found");
        }
        if (t.getType() == TransactionType.EXPENSE) {
            budgetService.updateCurrentSpend(t.getUser().getId(), t.getCategory(), t.getDate(), t.getAmount().negate());
        }
        transactionRepository.delete(t);
    }
}
