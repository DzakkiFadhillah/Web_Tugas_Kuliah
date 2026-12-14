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
  items jsonb NOT NULL DEFAULT '[]'::jsonb,
  subtotal_cents integer NOT NULL CHECK (subtotal_cents >= 0),
  shipping_cents integer NOT NULL CHECK (shipping_cents >= 0),
  total_cents integer NOT NULL CHECK (total_cents >= 0),
  status varchar(24) NOT NULL DEFAULT 'awaiting_payment'
);
CREATE TABLE IF NOT EXISTS vanelle_inquiries (
  id uuid PRIMARY KEY,
  inquiry_type text NOT NULL CHECK (inquiry_type IN ('customer','business')),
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
CREATE INDEX IF NOT EXISTS idx_vanelle_orders_email_created ON vanelle_orders(email, created_at DESC);
