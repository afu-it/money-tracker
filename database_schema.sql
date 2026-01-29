-- Money Tracker - Supabase Database Schema

-- Create transactions table
CREATE TABLE IF NOT EXISTS transactions (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  month_key TEXT NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('income', 'expense')),
  name TEXT NOT NULL,
  amount DECIMAL(10,2) NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create debts table
CREATE TABLE IF NOT EXISTS debts (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  platform TEXT,
  include_in_total BOOLEAN DEFAULT true,
  due_day INTEGER,
  is_advanced BOOLEAN DEFAULT false,
  total_amount DECIMAL(10,2) NOT NULL,
  monthly_payment DECIMAL(10,2),
  monthly_amounts JSONB,
  duration INTEGER NOT NULL,
  start_month INTEGER NOT NULL,
  start_year INTEGER NOT NULL,
  already_paid_count INTEGER DEFAULT 0,
  paid_months INTEGER[] DEFAULT ARRAY[]::INTEGER[],
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create savings table
CREATE TABLE IF NOT EXISTS savings (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  include_in_total BOOLEAN DEFAULT true,
  target_amount DECIMAL(10,2) NOT NULL,
  target_date DATE,
  platform TEXT,
  initial_amount DECIMAL(10,2) DEFAULT 0,
  monthly_amount DECIMAL(10,2) NOT NULL,
  duration INTEGER NOT NULL,
  saved_months INTEGER[] DEFAULT ARRAY[]::INTEGER[],
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create assets table
CREATE TABLE IF NOT EXISTS assets (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  asset_name TEXT NOT NULL UNIQUE,
  history JSONB NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_transactions_month ON transactions(month_key);
CREATE INDEX IF NOT EXISTS idx_transactions_type ON transactions(type);
CREATE INDEX IF NOT EXISTS idx_debts_name ON debts(name);
CREATE INDEX IF NOT EXISTS idx_savings_name ON savings(name);
CREATE INDEX IF NOT EXISTS idx_assets_name ON assets(asset_name);
