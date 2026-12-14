-- Run once in Neon SQL Editor before using the API.
-- Demo project: no payments, shipping operations or fabricated order-status changes.
CREATE TABLE IF NOT EXISTS vanelle_inquiries (
    id uuid PRIMARY KEY,
    inquiry_type text NOT NULL CHECK (inquiry_type IN ('customer', 'business')),
    name varchar(90) NOT NULL,
    email varchar(254) NOT NULL,
    subject varchar(140) NOT NULL,
    message text NOT NULL,
    company varchar(140),
    product varchar(100),
    quantity varchar(60),
    destination varchar(110),
    created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_vanelle_inquiries_email_created ON vanelle_inquiries(email, created_at DESC);

CREATE TABLE IF NOT EXISTS vanelle_orders (
    id varchar(50) PRIMARY KEY,
    created_at timestamptz NOT NULL DEFAULT now(),
    email varchar(254) NOT NULL,
    customer_name varchar(110) NOT NULL,
    phone varchar(25),
    country varchar(80) NOT NULL,
    city varchar(120) NOT NULL,
    address text NOT NULL,
    postal varchar(35) NOT NULL,
    shipping_method varchar(20) NOT NULL,
    payment_preference varchar(60) NOT NULL,
    items jsonb NOT NULL,
    subtotal_cents integer NOT NULL CHECK (subtotal_cents >= 0),
    shipping_cents integer NOT NULL CHECK (shipping_cents >= 0),
    total_cents integer NOT NULL CHECK (total_cents >= 0),
    status varchar(24) NOT NULL DEFAULT 'awaiting_payment' CHECK(status IN ('recorded','awaiting_payment'))
);
CREATE INDEX IF NOT EXISTS idx_vanelle_orders_email ON vanelle_orders(email);

-- Account registration & session authentication. Run these statements in Neon SQL Editor.
CREATE TABLE IF NOT EXISTS vanelle_users (
    id uuid PRIMARY KEY,
    name varchar(80) NOT NULL,
    email varchar(254) UNIQUE NOT NULL,
    password_hash text NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS vanelle_sessions (
    id uuid PRIMARY KEY,
    user_id uuid NOT NULL REFERENCES vanelle_users(id) ON DELETE CASCADE,
    token_hash char(64) UNIQUE NOT NULL,
    expires_at timestamptz NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_vanelle_sessions_user ON vanelle_sessions (user_id);
CREATE INDEX IF NOT EXISTS idx_vanelle_sessions_expiry ON vanelle_sessions (expires_at);

-- Existing databases: new orders begin pending payment; no payment is confirmed by this API.
ALTER TABLE vanelle_orders DROP CONSTRAINT IF EXISTS vanelle_orders_status_check;
ALTER TABLE vanelle_orders ADD CONSTRAINT vanelle_orders_status_check CHECK (status IN ('recorded','awaiting_payment'));
ALTER TABLE vanelle_orders ALTER COLUMN status SET DEFAULT 'awaiting_payment';

ALTER TABLE vanelle_orders ADD COLUMN IF NOT EXISTS phone varchar(25);
