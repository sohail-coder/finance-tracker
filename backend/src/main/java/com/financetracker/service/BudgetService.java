package com.financetracker.service;

import com.financetracker.dto.BudgetRequest;
import com.financetracker.dto.BudgetResponse;
import com.financetracker.entity.Budget;
import com.financetracker.entity.Category;
import com.financetracker.entity.User;
import com.financetracker.exception.ResourceNotFoundException;
import com.financetracker.repository.BudgetRepository;
import com.financetracker.repository.UserRepository;
import com.financetracker.security.UserPrincipal;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.YearMonth;
import java.util.List;
import java.util.stream.Collectors;

@Service
public class BudgetService {

    private final BudgetRepository budgetRepository;
    private final UserRepository userRepository;

    public BudgetService(BudgetRepository budgetRepository, UserRepository userRepository) {
        this.budgetRepository = budgetRepository;
        this.userRepository = userRepository;
    }

    private Long currentUserId() {
        UserPrincipal principal = (UserPrincipal) SecurityContextHolder.getContext().getAuthentication().getPrincipal();
        return principal.getId();
    }

    @Transactional(readOnly = true)
    public List<BudgetResponse> getBudgets(YearMonth month) {
        if (month == null) {
            month = YearMonth.now();
        }
        return budgetRepository.findByUserIdAndMonthOrderByCategory(currentUserId(), month)
                .stream()
                .map(BudgetResponse::from)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public BudgetResponse getById(Long id) {
        Budget b = budgetRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Budget not found"));
        if (!b.getUser().getId().equals(currentUserId())) {
            throw new ResourceNotFoundException("Budget not found");
        }
        return BudgetResponse.from(b);
    }

    @Transactional
    public BudgetResponse create(BudgetRequest request) {
        User user = userRepository.findById(currentUserId())
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));
        YearMonth ym = request.getMonthAsYearMonth();
        if (budgetRepository.existsByUserIdAndCategoryAndMonth(user.getId(), request.getCategory(), ym)) {
            throw new IllegalArgumentException("Budget already exists for this category and month");
        }
        Budget b = new Budget();
        b.setUser(user);
        b.setCategory(request.getCategory());
        b.setMonthlyLimit(request.getMonthlyLimit());
        b.setMonth(ym);
        b.setCurrentSpend(BigDecimal.ZERO);
        b = budgetRepository.save(b);
        return BudgetResponse.from(b);
    }

    @Transactional
    public BudgetResponse update(Long id, BudgetRequest request) {
        Budget b = budgetRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Budget not found"));
        if (!b.getUser().getId().equals(currentUserId())) {
            throw new ResourceNotFoundException("Budget not found");
        }
        b.setMonthlyLimit(request.getMonthlyLimit());
        b.setCategory(request.getCategory());
        b.setMonth(request.getMonthAsYearMonth());
        b = budgetRepository.save(b);
        return BudgetResponse.from(b);
    }

    @Transactional
    public void delete(Long id) {
        Budget b = budgetRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Budget not found"));
        if (!b.getUser().getId().equals(currentUserId())) {
            throw new ResourceNotFoundException("Budget not found");
        }
        budgetRepository.delete(b);
    }

    @Transactional
    public void updateCurrentSpend(Long userId, Category category, java.time.LocalDate date, BigDecimal amount) {
        YearMonth month = YearMonth.from(date);
        budgetRepository.findByUserIdAndCategoryAndMonth(userId, category, month)
                .ifPresent(budget -> {
                    budget.setCurrentSpend(budget.getCurrentSpend().add(amount));
                    budgetRepository.save(budget);
                });
    }
}
