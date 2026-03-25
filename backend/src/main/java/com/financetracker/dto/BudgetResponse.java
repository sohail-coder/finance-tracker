package com.financetracker.dto;

import com.financetracker.entity.Budget;
import com.financetracker.entity.Category;

import java.math.BigDecimal;
import java.time.YearMonth;

public class BudgetResponse {

    private Long id;
    private Category category;
    private BigDecimal monthlyLimit;
    private BigDecimal currentSpend;
    private YearMonth month;

    public static BudgetResponse from(Budget b) {
        BudgetResponse r = new BudgetResponse();
        r.setId(b.getId());
        r.setCategory(b.getCategory());
        r.setMonthlyLimit(b.getMonthlyLimit());
        r.setCurrentSpend(b.getCurrentSpend());
        r.setMonth(b.getMonth());
        return r;
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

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

    public BigDecimal getCurrentSpend() {
        return currentSpend;
    }

    public void setCurrentSpend(BigDecimal currentSpend) {
        this.currentSpend = currentSpend;
    }

    public YearMonth getMonth() {
        return month;
    }

    public void setMonth(YearMonth month) {
        this.month = month;
    }
}
