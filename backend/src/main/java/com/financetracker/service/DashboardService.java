package com.financetracker.service;

import com.financetracker.dto.DashboardSummaryResponse;
import com.financetracker.dto.TransactionResponse;
import com.financetracker.repository.TransactionRepository;
import com.financetracker.security.UserPrincipal;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.YearMonth;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.List;

@Service
public class DashboardService {

    private final TransactionRepository transactionRepository;

    public DashboardService(TransactionRepository transactionRepository) {
        this.transactionRepository = transactionRepository;
    }

    private Long currentUserId() {
        UserPrincipal principal = (UserPrincipal) SecurityContextHolder.getContext().getAuthentication().getPrincipal();
        return principal.getId();
    }

    @Transactional(readOnly = true)
    public DashboardSummaryResponse getSummary() {
        Long userId = currentUserId();
        YearMonth currentMonth = YearMonth.now();
        LocalDate start = currentMonth.atDay(1);
        LocalDate end = currentMonth.atEndOfMonth();

        BigDecimal monthlyIncome = transactionRepository.sumIncomeByUserIdAndDateRange(userId, start, end);
        BigDecimal monthlyExpenses = transactionRepository.sumExpensesByUserIdAndDateRange(userId, start, end);
        BigDecimal netSavings = monthlyIncome.subtract(monthlyExpenses);
        BigDecimal savingsRate = BigDecimal.ZERO;
        if (monthlyIncome.compareTo(BigDecimal.ZERO) > 0) {
            savingsRate = netSavings.divide(monthlyIncome, 4, RoundingMode.HALF_UP).multiply(BigDecimal.valueOf(100));
        }

        List<DashboardSummaryResponse.CategoryBreakdown> categoryBreakdown = new ArrayList<>();
        List<Object[]> rows = transactionRepository.sumExpensesByCategory(userId, start, end);
        for (Object[] row : rows) {
            categoryBreakdown.add(new DashboardSummaryResponse.CategoryBreakdown(
                    row[0].toString(),
                    (BigDecimal) row[1]
            ));
        }

        List<DashboardSummaryResponse.MonthlyTrend> monthlyTrend = new ArrayList<>();
        for (int i = 5; i >= 0; i--) {
            YearMonth month = currentMonth.minusMonths(i);
            LocalDate mStart = month.atDay(1);
            LocalDate mEnd = month.atEndOfMonth();
            BigDecimal income = transactionRepository.sumIncomeByUserIdAndDateRange(userId, mStart, mEnd);
            BigDecimal expenses = transactionRepository.sumExpensesByUserIdAndDateRange(userId, mStart, mEnd);
            monthlyTrend.add(new DashboardSummaryResponse.MonthlyTrend(
                    month.format(DateTimeFormatter.ofPattern("MMM yyyy")),
                    income,
                    expenses
            ));
        }

        List<TransactionResponse> recentTransactions = transactionRepository.findTop5ByUserIdOrderByDateDesc(userId)
                .stream()
                .map(TransactionResponse::from)
                .toList();

        DashboardSummaryResponse response = new DashboardSummaryResponse();
        response.setMonthlyIncome(monthlyIncome);
        response.setMonthlyExpenses(monthlyExpenses);
        response.setNetSavings(netSavings);
        response.setSavingsRate(savingsRate);
        response.setCategoryBreakdown(categoryBreakdown);
        response.setMonthlyTrend(monthlyTrend);
        response.setRecentTransactions(recentTransactions);
        return response;
    }
}
