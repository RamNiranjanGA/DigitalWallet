-- Database Schema for Digital Wallet application

-- 1. Profiles Table (1:1 with auth.users)
CREATE TABLE IF NOT EXISTS public.profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    email TEXT UNIQUE,
    phone TEXT UNIQUE,
    username TEXT UNIQUE,
    transaction_pin TEXT, -- 4-digit security pin
    kyc_status TEXT DEFAULT 'unverified' CHECK (kyc_status IN ('unverified', 'pending', 'verified')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Wallets Table
CREATE TABLE IF NOT EXISTS public.wallets (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE UNIQUE,
    balance BIGINT NOT NULL DEFAULT 0 CHECK (balance >= 0),
    currency VARCHAR(3) NOT NULL DEFAULT 'USD',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Transactions Table
CREATE TABLE IF NOT EXISTS public.transactions (
    id TEXT PRIMARY KEY,
    sender_wallet_id UUID REFERENCES public.wallets(id) ON DELETE SET NULL,
    receiver_wallet_id UUID REFERENCES public.wallets(id) ON DELETE SET NULL,
    amount BIGINT NOT NULL CHECK (amount > 0),
    type TEXT NOT NULL CHECK (type IN ('topup', 'transfer')),
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'success', 'failed')),
    reference_id TEXT UNIQUE,
    metadata JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Enable indexes for performance
CREATE INDEX IF NOT EXISTS idx_transactions_sender_wallet ON public.transactions(sender_wallet_id);
CREATE INDEX IF NOT EXISTS idx_transactions_receiver_wallet ON public.transactions(receiver_wallet_id);
CREATE INDEX IF NOT EXISTS idx_profiles_username ON public.profiles(username);

-- Enable Row Level Security (RLS)
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.wallets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.transactions ENABLE ROW LEVEL SECURITY;

-- 4. RLS Policies

-- Profiles Policies
CREATE POLICY "Users can view their own profile" 
    ON public.profiles FOR SELECT 
    USING (auth.uid() = id);

CREATE POLICY "Users can update their own profile" 
    ON public.profiles FOR UPDATE 
    USING (auth.uid() = id);

CREATE POLICY "Users can search other profiles by username or phone"
    ON public.profiles FOR SELECT
    USING (true);

-- Wallets Policies
CREATE POLICY "Users can view their own wallet" 
    ON public.wallets FOR SELECT 
    USING (auth.uid() = user_id);

-- Transactions Policies
CREATE POLICY "Users can view their own transactions" 
    ON public.transactions FOR SELECT 
    USING (
        auth.uid() IN (
            SELECT user_id FROM public.wallets WHERE id = sender_wallet_id
            UNION
            SELECT user_id FROM public.wallets WHERE id = receiver_wallet_id
        )
    );

-- 5. Trigger Function to create profile and wallet on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO public.profiles (id, name, email, phone, username, kyc_status)
    VALUES (
        new.id,
        COALESCE(new.raw_user_meta_data->>'name', 'User'),
        new.email,
        new.phone,
        COALESCE(new.raw_user_meta_data->>'username', 'user_' || substr(new.id::text, 1, 8)),
        'unverified'
    );

    INSERT INTO public.wallets (user_id, balance, currency)
    VALUES (new.id, 20000, 'USD');

    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger execution
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- 6. Postgres Atomic Transfer Function (for Send Money P2P)
CREATE OR REPLACE FUNCTION public.transfer_money(
    p_sender_id UUID,
    p_receiver_id UUID,
    p_amount BIGINT,
    p_transaction_id TEXT,
    p_reference_id TEXT
) RETURNS VOID AS $$
DECLARE
    v_sender_wallet_id UUID;
    v_receiver_wallet_id UUID;
    v_sender_balance BIGINT;
BEGIN
    -- Get sender wallet details with locking
    SELECT id, balance INTO v_sender_wallet_id, v_sender_balance
    FROM public.wallets
    WHERE user_id = p_sender_id
    FOR UPDATE;

    IF v_sender_wallet_id IS NULL THEN
        RAISE EXCEPTION 'Sender wallet not found';
    END IF;

    IF v_sender_balance < p_amount THEN
        RAISE EXCEPTION 'Insufficient balance';
    END IF;

    -- Get receiver wallet details with locking
    SELECT id INTO v_receiver_wallet_id
    FROM public.wallets
    WHERE user_id = p_receiver_id
    FOR UPDATE;

    IF v_receiver_wallet_id IS NULL THEN
        RAISE EXCEPTION 'Receiver wallet not found';
    END IF;

    -- Debit sender
    UPDATE public.wallets
    SET balance = balance - p_amount, updated_at = NOW()
    WHERE id = v_sender_wallet_id;

    -- Credit receiver
    UPDATE public.wallets
    SET balance = balance + p_amount, updated_at = NOW()
    WHERE id = v_receiver_wallet_id;

    -- Record transaction
    INSERT INTO public.transactions (id, sender_wallet_id, receiver_wallet_id, amount, type, status, reference_id)
    VALUES (p_transaction_id, v_sender_wallet_id, v_receiver_wallet_id, p_amount, 'transfer', 'success', p_reference_id);

END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Helper function to credit wallet balance (top-up)
CREATE OR REPLACE FUNCTION public.topup_wallet_balance(
    p_wallet_id UUID,
    p_amount BIGINT
) RETURNS VOID AS $$
BEGIN
    UPDATE public.wallets
    SET balance = balance + p_amount, updated_at = NOW()
    WHERE id = p_wallet_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

