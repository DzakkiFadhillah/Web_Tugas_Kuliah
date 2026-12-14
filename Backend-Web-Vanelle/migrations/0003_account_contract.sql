ALTER TABLE vanelle_orders ADD COLUMN IF NOT EXISTS user_id uuid REFERENCES vanelle_users(id) ON DELETE SET NULL;
ALTER TABLE vanelle_orders ADD COLUMN IF NOT EXISTS order_status varchar(24);
ALTER TABLE vanelle_orders ADD COLUMN IF NOT EXISTS payment_status varchar(24);
UPDATE vanelle_orders SET order_status = CASE WHEN status = 'recorded' THEN 'placed' ELSE 'placed' END WHERE order_status IS NULL;
UPDATE vanelle_orders SET payment_status = 'unpaid' WHERE payment_status IS NULL;
ALTER TABLE vanelle_orders ALTER COLUMN order_status SET NOT NULL;
ALTER TABLE vanelle_orders ALTER COLUMN order_status SET DEFAULT 'placed';
ALTER TABLE vanelle_orders ALTER COLUMN payment_status SET NOT NULL;
ALTER TABLE vanelle_orders ALTER COLUMN payment_status SET DEFAULT 'unpaid';
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'vanelle_orders_order_status_check') THEN
    ALTER TABLE vanelle_orders ADD CONSTRAINT vanelle_orders_order_status_check CHECK (order_status IN ('placed','cancelled'));
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'vanelle_orders_payment_status_check') THEN
    ALTER TABLE vanelle_orders ADD CONSTRAINT vanelle_orders_payment_status_check CHECK (payment_status IN ('unpaid','pending','paid','failed','refunded'));
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'vanelle_orders_total_check') THEN
    ALTER TABLE vanelle_orders ADD CONSTRAINT vanelle_orders_total_check CHECK (total_cents = subtotal_cents + shipping_cents);
  END IF;
END $$;
CREATE INDEX IF NOT EXISTS idx_vanelle_orders_user_created ON vanelle_orders(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_vanelle_orders_email_lower ON vanelle_orders(lower(email));
ALTER TABLE vanelle_order_items ADD COLUMN IF NOT EXISTS line_total_cents integer;
UPDATE vanelle_order_items SET line_total_cents = qty * unit_price_cents WHERE line_total_cents IS NULL;
ALTER TABLE vanelle_order_items ALTER COLUMN line_total_cents SET NOT NULL;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'vanelle_order_items_line_total_check') THEN
    ALTER TABLE vanelle_order_items ADD CONSTRAINT vanelle_order_items_line_total_check CHECK (line_total_cents = unit_price_cents * qty);
  END IF;
END $$;
CREATE INDEX IF NOT EXISTS idx_vanelle_order_items_order ON vanelle_order_items(order_id);
ALTER TABLE vanelle_orders ENABLE ROW LEVEL SECURITY;
