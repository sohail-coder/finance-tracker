package com.financetracker.config;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import com.financetracker.entity.*;
import com.financetracker.repository.BudgetRepository;
import com.financetracker.repository.TransactionRepository;
import com.financetracker.repository.UserRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Profile;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.YearMonth;
import java.util.List;
import java.util.Random;

@Component
@Profile("dev")
public class DevDataLoader implements CommandLineRunner {

    private final UserRepository userRepository;
    private final TransactionRepository transactionRepository;
    private final BudgetRepository budgetRepository;
    private final PasswordEncoder passwordEncoder;

    private static final Logger logger = LoggerFactory.getLogger(DevDataLoader.class);

    private static final Category[] EXPENSE_CATEGORIES = {
            Category.FOOD, Category.RENT, Category.TRANSPORT, Category.ENTERTAINMENT, Category.HEALTH, Category.OTHER
    };

    public DevDataLoader(UserRepository userRepository, TransactionRepository transactionRepository,
                         BudgetRepository budgetRepository, PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.transactionRepository = transactionRepository;
        this.budgetRepository = budgetRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    public void run(String... args) {
        try {
            doRun();
        } catch (Exception e) {
            logger.warn("Dev data seeding skipped or failed: " + e.getMessage());
        }
    }

    private void doRun() {
        if (userRepository.count() > 0) return;

        User user = new User("demo", "demo@example.com", passwordEncoder.encode("demo123"));
        final User seedUser = userRepository.save(user);

        Random rand = new Random(42);
        YearMonth startMonth = YearMonth.now().minusMonths(2);

        for (int m = 0; m < 3; m++) {
            YearMonth month = startMonth.plusMonths(m);
            LocalDate monthStart = month.atDay(1);
            LocalDate monthEnd = month.atEndOfMonth();

            // Income
            Transaction income = new Transaction();
            income.setUser(seedUser);
            income.setAmount(new BigDecimal("4500.00"));
            income.setCategory(Category.INCOME);
            income.setDescription("Salary");
            income.setDate(monthStart.plusDays(rand.nextInt(5)));
            income.setType(TransactionType.INCOME);
            transactionRepository.save(income);

            // Expenses across categories
            List.of(
                    new Object[]{Category.RENT, "1200.00", "Monthly rent"},
                    new Object[]{Category.FOOD, "350.00", "Groceries"},
                    new Object[]{Category.FOOD, "85.00", "Restaurant"},
                    new Object[]{Category.TRANSPORT, "120.00", "Gas"},
                    new Object[]{Category.TRANSPORT, "65.00", "Public transit"},
                    new Object[]{Category.ENTERTAINMENT, "45.00", "Streaming"},
                    new Object[]{Category.ENTERTAINMENT, "30.00", "Movies"},
                    new Object[]{Category.HEALTH, "25.00", "Pharmacy"},
                    new Object[]{Category.OTHER, "55.00", "Misc"}
            ).forEach(row -> {
                Transaction t = new Transaction();
                t.setUser(seedUser);
                t.setAmount(new BigDecimal((String) row[1]));
                t.setCategory((Category) row[0]);
                t.setDescription((String) row[2]);
                t.setDate(monthStart.plusDays(5 + rand.nextInt(20)));
                t.setType(TransactionType.EXPENSE);
                transactionRepository.save(t);
            });
        }

        // Budgets for current month
        final YearMonth seedMonth = YearMonth.now();
        for (Category cat : EXPENSE_CATEGORIES) {
            Budget b = new Budget();
            b.setUser(seedUser);
            b.setCategory(cat);
            b.setMonth(seedMonth);
            b.setMonthlyLimit(switch (cat.name()) {
                case "RENT" -> new BigDecimal("1200");
                case "FOOD" -> new BigDecimal("500");
                case "TRANSPORT" -> new BigDecimal("200");
                case "ENTERTAINMENT" -> new BigDecimal("100");
                case "HEALTH" -> new BigDecimal("50");
                default -> new BigDecimal("100");
            });
            b.setCurrentSpend(BigDecimal.ZERO);
            budgetRepository.save(b);
        }

        // Update budget currentSpend from this month's transactions
        transactionRepository.findByUserIdOrderByDateDesc(seedUser.getId(), org.springframework.data.domain.PageRequest.of(0, 100))
                .getContent().stream()
                .filter(t -> t.getType() == TransactionType.EXPENSE && YearMonth.from(t.getDate()).equals(seedMonth))
                .forEach(t -> budgetRepository.findByUserIdAndCategoryAndMonth(seedUser.getId(), t.getCategory(), seedMonth)
                        .ifPresent(b -> {
                            b.setCurrentSpend(b.getCurrentSpend().add(t.getAmount()));
                            budgetRepository.save(b);
                        }));
    }
}
