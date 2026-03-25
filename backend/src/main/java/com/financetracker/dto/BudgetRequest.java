package com.financetracker.dto;

import com.financetracker.entity.Category;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PositiveOrZero;
import jakarta.validation.constraints.Pattern;

import java.math.BigDecimal;
import java.time.YearMonth;

public class BudgetRequest {

    @NotNull
    private Category category;

    @NotNull
    @PositiveOrZero
    private BigDecimal monthlyLimit;

    @NotNull
    @Pattern(regexp = "\\d{4}-\\d{2}", message = "Month must be yyyy-MM")
    private String month;

    public Category getCategory() {
        return category;
    }

    public void setCategory(Category category) {
        this.category = category;
    }

    public BigDecimal getMonthlyLimit() {
        return monthlyLimit;
    }

    public void setMonthlyLimit(BigDecimal monthlyLimit) {
        this.monthlyLimit = monthlyLimit;
    }

    public String getMonth() {
        return month;
    }

    public void setMonth(String month) {
        this.month = month;
    }

    public YearMonth getMonthAsYearMonth() {
        return month == null ? null : YearMonth.parse(month);
    }
}
