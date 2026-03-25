-- Seed script for PostgreSQL: 3 months of sample transactions and budgets.
-- Prerequisites:
--   1. App has been run at least once so tables exist (e.g. with spring.jpa.hibernate.ddl-auto=update or validate).
--   2. You have registered a user in the app (e.g. username: demo, password: demo123).
--   3. Set :user_id below to that user's id (from users.id). If you just registered, it is often 1.

-- Replace 1 with your actual user id from: SELECT id FROM users WHERE username = 'demo';
\set user_id 1

-- Sample transactions: 3 months of income + expenses (adjust month range if needed)
-- Month 1
INSERT INTO transactions (user_id, amount, category, description, date, type) VALUES
(:user_id, 4500.00, 'INCOME', 'Salary', CURRENT_DATE - INTERVAL '2 months' + (random() * 5)::int, 'INCOME'),
(:user_id, 1200.00, 'RENT', 'Monthly rent', CURRENT_DATE - INTERVAL '2 months' + 5, 'EXPENSE'),
(:user_id, 350.00, 'FOOD', 'Groceries', CURRENT_DATE - INTERVAL '2 months' + 10, 'EXPENSE'),
(:user_id, 85.00, 'FOOD', 'Restaurant', CURRENT_DATE - INTERVAL '2 months' + 12, 'EXPENSE'),
(:user_id, 120.00, 'TRANSPORT', 'Gas', CURRENT_DATE - INTERVAL '2 months' + 8, 'EXPENSE'),
(:user_id, 65.00, 'TRANSPORT', 'Public transit', CURRENT_DATE - INTERVAL '2 months' + 15, 'EXPENSE'),
(:user_id, 45.00, 'ENTERTAINMENT', 'Streaming', CURRENT_DATE - INTERVAL '2 months' + 3, 'EXPENSE'),
(:user_id, 30.00, 'ENTERTAINMENT', 'Movies', CURRENT_DATE - INTERVAL '2 months' + 18, 'EXPENSE'),
(:user_id, 25.00, 'HEALTH', 'Pharmacy', CURRENT_DATE - INTERVAL '2 months' + 7, 'EXPENSE'),
(:user_id, 55.00, 'OTHER', 'Misc', CURRENT_DATE - INTERVAL '2 months' + 20, 'EXPENSE');

-- Month 2
INSERT INTO transactions (user_id, amount, category, description, date, type) VALUES
(:user_id, 4500.00, 'INCOME', 'Salary', CURRENT_DATE - INTERVAL '1 month' + (random() * 5)::int, 'INCOME'),
(:user_id, 1200.00, 'RENT', 'Monthly rent', CURRENT_DATE - INTERVAL '1 month' + 5, 'EXPENSE'),
(:user_id, 380.00, 'FOOD', 'Groceries', CURRENT_DATE - INTERVAL '1 month' + 10, 'EXPENSE'),
(:user_id, 90.00, 'FOOD', 'Restaurant', CURRENT_DATE - INTERVAL '1 month' + 14, 'EXPENSE'),
(:user_id, 110.00, 'TRANSPORT', 'Gas', CURRENT_DATE - INTERVAL '1 month' + 9, 'EXPENSE'),
(:user_id, 65.00, 'TRANSPORT', 'Public transit', CURRENT_DATE - INTERVAL '1 month' + 16, 'EXPENSE'),
(:user_id, 45.00, 'ENTERTAINMENT', 'Streaming', CURRENT_DATE - INTERVAL '1 month' + 2, 'EXPENSE'),
(:user_id, 50.00, 'ENTERTAINMENT', 'Concert', CURRENT_DATE - INTERVAL '1 month' + 19, 'EXPENSE'),
(:user_id, 30.00, 'HEALTH', 'Pharmacy', CURRENT_DATE - INTERVAL '1 month' + 6, 'EXPENSE'),
(:user_id, 40.00, 'OTHER', 'Misc', CURRENT_DATE - INTERVAL '1 month' + 22, 'EXPENSE');

-- Current month
INSERT INTO transactions (user_id, amount, category, description, date, type) VALUES
(:user_id, 4500.00, 'INCOME', 'Salary', DATE_TRUNC('month', CURRENT_DATE)::date + (random() * 5)::int, 'INCOME'),
(:user_id, 1200.00, 'RENT', 'Monthly rent', DATE_TRUNC('month', CURRENT_DATE)::date + 5, 'EXPENSE'),
(:user_id, 320.00, 'FOOD', 'Groceries', DATE_TRUNC('month', CURRENT_DATE)::date + 8, 'EXPENSE'),
(:user_id, 75.00, 'FOOD', 'Restaurant', DATE_TRUNC('month', CURRENT_DATE)::date + 12, 'EXPENSE'),
(:user_id, 100.00, 'TRANSPORT', 'Gas', DATE_TRUNC('month', CURRENT_DATE)::date + 4, 'EXPENSE'),
(:user_id, 65.00, 'TRANSPORT', 'Public transit', DATE_TRUNC('month', CURRENT_DATE)::date + 11, 'EXPENSE'),
(:user_id, 45.00, 'ENTERTAINMENT', 'Streaming', DATE_TRUNC('month', CURRENT_DATE)::date + 1, 'EXPENSE'),
(:user_id, 35.00, 'ENTERTAINMENT', 'Movies', DATE_TRUNC('month', CURRENT_DATE)::date + 15, 'EXPENSE'),
(:user_id, 20.00, 'HEALTH', 'Pharmacy', DATE_TRUNC('month', CURRENT_DATE)::date + 7, 'EXPENSE'),
(:user_id, 60.00, 'OTHER', 'Misc', DATE_TRUNC('month', CURRENT_DATE)::date + 18, 'EXPENSE');

-- Budgets for current month (current_spend can be updated by app when transactions are added)
INSERT INTO budgets (user_id, category, monthly_limit, current_spend, budget_month) VALUES
(:user_id, 'RENT', 1200.00, 1200.00, TO_CHAR(CURRENT_DATE, 'YYYY-MM')),
(:user_id, 'FOOD', 500.00, 395.00, TO_CHAR(CURRENT_DATE, 'YYYY-MM')),
(:user_id, 'TRANSPORT', 200.00, 165.00, TO_CHAR(CURRENT_DATE, 'YYYY-MM')),
(:user_id, 'ENTERTAINMENT', 100.00, 80.00, TO_CHAR(CURRENT_DATE, 'YYYY-MM')),
(:user_id, 'HEALTH', 50.00, 20.00, TO_CHAR(CURRENT_DATE, 'YYYY-MM')),
(:user_id, 'OTHER', 100.00, 60.00, TO_CHAR(CURRENT_DATE, 'YYYY-MM'))
ON CONFLICT (user_id, category, budget_month) DO NOTHING;
