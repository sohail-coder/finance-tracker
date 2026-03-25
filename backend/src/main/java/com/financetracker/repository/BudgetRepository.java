package com.financetracker.repository;

import com.financetracker.entity.Budget;
import com.financetracker.entity.Category;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.YearMonth;
import java.util.List;
import java.util.Optional;

public interface BudgetRepository extends JpaRepository<Budget, Long> {

    List<Budget> findByUserIdAndMonthOrderByCategory(Long userId, YearMonth month);

    Optional<Budget> findByUserIdAndCategoryAndMonth(Long userId, Category category, YearMonth month);

    boolean existsByUserIdAndCategoryAndMonth(Long userId, Category category, YearMonth month);
}
