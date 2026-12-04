-- ============================================================================
-- WHEREISMYMONEY - SUPABASE SCHEMA & MULTI-TENANT SECURITY MIGRATION
-- Run this script in your Supabase SQL Editor.
-- It is 100% idempotent (safe to run on a new project or an existing database).
-- ============================================================================

-- 1. TABLES DEFINITION (with strict user_id defaults & constraints)

-- Create transactions table
CREATE TABLE IF NOT EXISTS transactions (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  subtitle TEXT,
  amount DECIMAL(12, 2) NOT NULL CHECK (amount >= 0),
  type TEXT NOT NULL CHECK (type IN ('income', 'expense')),
  category TEXT NOT NULL,
  status TEXT DEFAULT 'completed' CHECK (status IN ('completed', 'pending', 'failed')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Create budgets table
CREATE TABLE IF NOT EXISTS budgets (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  category TEXT NOT NULL,
  limit_amount DECIMAL(12, 2) NOT NULL CHECK (limit_amount > 0),
  spent_amount DECIMAL(12, 2) DEFAULT 0 CHECK (spent_amount >= 0),
  period TEXT DEFAULT 'monthly' CHECK (period IN ('weekly', 'monthly', 'yearly')),
  alert_threshold INTEGER DEFAULT 80 CHECK (alert_threshold BETWEEN 1 AND 100),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Create bills table
CREATE TABLE IF NOT EXISTS bills (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  amount DECIMAL(12, 2) NOT NULL CHECK (amount >= 0),
  due_date DATE NOT NULL,
  is_paid BOOLEAN DEFAULT false,
  category TEXT DEFAULT 'Bills',
  notes TEXT,
  transaction_id UUID REFERENCES transactions(id) ON DELETE SET NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Create recurring_services table
CREATE TABLE IF NOT EXISTS recurring_services (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  amount DECIMAL(12, 2) NOT NULL CHECK (amount >= 0),
  next_payment_date DATE NOT NULL,
  tag TEXT DEFAULT 'Monthly',
  icon TEXT DEFAULT 'Film',
  category TEXT DEFAULT 'Subscriptions',
  is_active BOOLEAN DEFAULT true,
  last_paid_date DATE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Create categories table
CREATE TABLE IF NOT EXISTS categories (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('income', 'expense')),
  icon TEXT DEFAULT 'ShoppingBag',
  color TEXT DEFAULT '#9fa7ff',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- ============================================================================
-- 2. IDEMPOTENT MIGRATIONS FOR EXISTING DATABASES
-- ============================================================================

-- Transactions upgrades
ALTER TABLE transactions ADD COLUMN IF NOT EXISTS status TEXT DEFAULT 'completed' CHECK (status IN ('completed', 'pending', 'failed'));
ALTER TABLE transactions ALTER COLUMN user_id SET DEFAULT auth.uid();

-- Budgets upgrades
ALTER TABLE budgets ADD COLUMN IF NOT EXISTS period TEXT DEFAULT 'monthly' CHECK (period IN ('weekly', 'monthly', 'yearly'));
ALTER TABLE budgets ADD COLUMN IF NOT EXISTS alert_threshold INTEGER DEFAULT 80 CHECK (alert_threshold BETWEEN 1 AND 100);
ALTER TABLE budgets ALTER COLUMN user_id SET DEFAULT auth.uid();

-- Bills upgrades
ALTER TABLE bills ADD COLUMN IF NOT EXISTS transaction_id UUID REFERENCES transactions(id) ON DELETE SET NULL;
ALTER TABLE bills ADD COLUMN IF NOT EXISTS category TEXT DEFAULT 'Bills';
ALTER TABLE bills ADD COLUMN IF NOT EXISTS notes TEXT;
ALTER TABLE bills ALTER COLUMN user_id SET DEFAULT auth.uid();

-- Recurring services upgrades
ALTER TABLE recurring_services ADD COLUMN IF NOT EXISTS category TEXT DEFAULT 'Subscriptions';
ALTER TABLE recurring_services ADD COLUMN IF NOT EXISTS is_active BOOLEAN DEFAULT true;
ALTER TABLE recurring_services ADD COLUMN IF NOT EXISTS last_paid_date DATE;
ALTER TABLE recurring_services ALTER COLUMN user_id SET DEFAULT auth.uid();

-- Categories upgrades
ALTER TABLE categories ALTER COLUMN user_id SET DEFAULT auth.uid();

-- ============================================================================
-- 3. MULTI-TENANT ROW LEVEL SECURITY (RLS) HARDENING
-- Uses (select auth.uid()) for PostgreSQL initPlan caching at scale
-- Restricted strictly to 'authenticated' role so anonymous requests are rejected
-- ============================================================================

ALTER TABLE transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE budgets ENABLE ROW LEVEL SECURITY;
ALTER TABLE bills ENABLE ROW LEVEL SECURITY;
ALTER TABLE recurring_services ENABLE ROW LEVEL SECURITY;
ALTER TABLE categories ENABLE ROW LEVEL SECURITY;

-- Transactions policies
DROP POLICY IF EXISTS "Users can view their own transactions" ON transactions;
DROP POLICY IF EXISTS "Users can insert their own transactions" ON transactions;
DROP POLICY IF EXISTS "Users can update their own transactions" ON transactions;
DROP POLICY IF EXISTS "Users can delete their own transactions" ON transactions;

CREATE POLICY "Users can view their own transactions" ON transactions
  FOR SELECT TO authenticated USING ((select auth.uid()) = user_id);
CREATE POLICY "Users can insert their own transactions" ON transactions
  FOR INSERT TO authenticated WITH CHECK ((select auth.uid()) = user_id);
CREATE POLICY "Users can update their own transactions" ON transactions
  FOR UPDATE TO authenticated USING ((select auth.uid()) = user_id) WITH CHECK ((select auth.uid()) = user_id);
CREATE POLICY "Users can delete their own transactions" ON transactions
  FOR DELETE TO authenticated USING ((select auth.uid()) = user_id);

-- Budgets policies
DROP POLICY IF EXISTS "Users can view their own budgets" ON budgets;
DROP POLICY IF EXISTS "Users can insert their own budgets" ON budgets;
DROP POLICY IF EXISTS "Users can update their own budgets" ON budgets;
DROP POLICY IF EXISTS "Users can delete their own budgets" ON budgets;

CREATE POLICY "Users can view their own budgets" ON budgets
  FOR SELECT TO authenticated USING ((select auth.uid()) = user_id);
CREATE POLICY "Users can insert their own budgets" ON budgets
  FOR INSERT TO authenticated WITH CHECK ((select auth.uid()) = user_id);
CREATE POLICY "Users can update their own budgets" ON budgets
  FOR UPDATE TO authenticated USING ((select auth.uid()) = user_id) WITH CHECK ((select auth.uid()) = user_id);
CREATE POLICY "Users can delete their own budgets" ON budgets
  FOR DELETE TO authenticated USING ((select auth.uid()) = user_id);

-- Bills policies
DROP POLICY IF EXISTS "Users can view their own bills" ON bills;
DROP POLICY IF EXISTS "Users can insert their own bills" ON bills;
DROP POLICY IF EXISTS "Users can update their own bills" ON bills;
DROP POLICY IF EXISTS "Users can delete their own bills" ON bills;

CREATE POLICY "Users can view their own bills" ON bills
  FOR SELECT TO authenticated USING ((select auth.uid()) = user_id);
CREATE POLICY "Users can insert their own bills" ON bills
  FOR INSERT TO authenticated WITH CHECK ((select auth.uid()) = user_id);
CREATE POLICY "Users can update their own bills" ON bills
  FOR UPDATE TO authenticated USING ((select auth.uid()) = user_id) WITH CHECK ((select auth.uid()) = user_id);
CREATE POLICY "Users can delete their own bills" ON bills
  FOR DELETE TO authenticated USING ((select auth.uid()) = user_id);

-- Recurring Services policies
DROP POLICY IF EXISTS "Users can view their own recurring_services" ON recurring_services;
DROP POLICY IF EXISTS "Users can insert their own recurring_services" ON recurring_services;
DROP POLICY IF EXISTS "Users can update their own recurring_services" ON recurring_services;
DROP POLICY IF EXISTS "Users can delete their own recurring_services" ON recurring_services;

CREATE POLICY "Users can view their own recurring_services" ON recurring_services
  FOR SELECT TO authenticated USING ((select auth.uid()) = user_id);
CREATE POLICY "Users can insert their own recurring_services" ON recurring_services
  FOR INSERT TO authenticated WITH CHECK ((select auth.uid()) = user_id);
CREATE POLICY "Users can update their own recurring_services" ON recurring_services
  FOR UPDATE TO authenticated USING ((select auth.uid()) = user_id) WITH CHECK ((select auth.uid()) = user_id);
CREATE POLICY "Users can delete their own recurring_services" ON recurring_services
  FOR DELETE TO authenticated USING ((select auth.uid()) = user_id);

-- Categories policies
DROP POLICY IF EXISTS "Users can view their own categories" ON categories;
DROP POLICY IF EXISTS "Users can insert their own categories" ON categories;
DROP POLICY IF EXISTS "Users can update their own categories" ON categories;
DROP POLICY IF EXISTS "Users can delete their own categories" ON categories;

CREATE POLICY "Users can view their own categories" ON categories
  FOR SELECT TO authenticated USING ((select auth.uid()) = user_id);
CREATE POLICY "Users can insert their own categories" ON categories
  FOR INSERT TO authenticated WITH CHECK ((select auth.uid()) = user_id);
CREATE POLICY "Users can update their own categories" ON categories
  FOR UPDATE TO authenticated USING ((select auth.uid()) = user_id) WITH CHECK ((select auth.uid()) = user_id);
CREATE POLICY "Users can delete their own categories" ON categories
  FOR DELETE TO authenticated USING ((select auth.uid()) = user_id);

-- ============================================================================
-- 4. HIGH-PERFORMANCE COMPOSITE INDEXES FOR THOUSANDS OF USERS
-- ============================================================================

CREATE INDEX IF NOT EXISTS idx_transactions_user_created ON transactions (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_transactions_user_cat_type ON transactions (user_id, category, type, status);
CREATE INDEX IF NOT EXISTS idx_budgets_user_category ON budgets (user_id, category);
CREATE INDEX IF NOT EXISTS idx_bills_user_due_paid ON bills (user_id, is_paid, due_date ASC);
CREATE INDEX IF NOT EXISTS idx_recurring_user_next_date ON recurring_services (user_id, next_payment_date ASC);
CREATE INDEX IF NOT EXISTS idx_categories_user_type ON categories (user_id, type);

-- ============================================================================
-- 5. HYBRID BUDGET AUTOMATIC SYNCHRONIZATION TRIGGER
-- Automatically keeps budgets.spent_amount in sync with completed expense
-- transactions for each budget's configured period (weekly, monthly, yearly).
-- ============================================================================

CREATE OR REPLACE FUNCTION sync_budget_spent_amount()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  target_user_id UUID;
BEGIN
  target_user_id := COALESCE(NEW.user_id, OLD.user_id);

  UPDATE budgets b
  SET spent_amount = COALESCE((
    SELECT SUM(t.amount)
    FROM transactions t
    WHERE t.user_id = b.user_id
      AND t.category = b.category
      AND t.type = 'expense'
      AND t.status != 'failed'
      AND t.created_at >= CASE
        WHEN b.period = 'weekly' THEN date_trunc('week', now())
        WHEN b.period = 'yearly' THEN date_trunc('year', now())
        ELSE date_trunc('month', now())
      END
  ), 0)
  WHERE b.user_id = target_user_id;

  RETURN COALESCE(NEW, OLD);
END;
$$;

DROP TRIGGER IF EXISTS trg_sync_budget_spent ON transactions;
CREATE TRIGGER trg_sync_budget_spent
AFTER INSERT OR UPDATE OR DELETE ON transactions
FOR EACH ROW
EXECUTE FUNCTION sync_budget_spent_amount();
