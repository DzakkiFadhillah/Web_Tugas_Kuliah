ALTER TABLE vanelle_orders ADD COLUMN IF NOT EXISTS phone varchar(25);
ALTER TABLE vanelle_orders ADD COLUMN IF NOT EXISTS shipping_method varchar(20);
ALTER TABLE vanelle_orders ADD COLUMN IF NOT EXISTS payment_preference varchar(60);
ALTER TABLE vanelle_orders ADD COLUMN IF NOT EXISTS items jsonb NOT NULL DEFAULT '[]'::jsonb;
ALTER TABLE vanelle_orders ADD COLUMN IF NOT EXISTS status varchar(24) NOT NULL DEFAULT 'awaiting_payment';
ALTER TABLE vanelle_orders DROP CONSTRAINT IF EXISTS vanelle_orders_status_check;
ALTER TABLE vanelle_orders ADD CONSTRAINT vanelle_orders_status_check CHECK (status IN ('recorded','awaiting_payment'));
ALTER TABLE vanelle_orders ALTER COLUMN status SET DEFAULT 'awaiting_payment';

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
CREATE UNIQUE INDEX IF NOT EXISTS idx_vanelle_users_email_lower ON vanelle_users(lower(email));
CREATE INDEX IF NOT EXISTS idx_vanelle_sessions_user ON vanelle_sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_vanelle_sessions_expiry ON vanelle_sessions(expires_at);

CREATE TABLE IF NOT EXISTS vanelle_order_items (
  order_id varchar(50) NOT NULL REFERENCES vanelle_orders(id) ON DELETE CASCADE,
  item_key varchar(160) NOT NULL,
  slug varchar(70) NOT NULL,
  name varchar(120) NOT NULL,
  image varchar(300) NOT NULL,
  grade varchar(25),
  size varchar(25) NOT NULL,
  qty integer NOT NULL CHECK (qty > 0),
  unit_price_cents integer NOT NULL CHECK (unit_price_cents >= 0),
  PRIMARY KEY (order_id, item_key)
);
-- Legacy snapshots remain untouched; normalized rows are a safe, repeatable projection.
INSERT INTO vanelle_order_items (order_id, item_key, slug, name, image, grade, size, qty, unit_price_cents)
SELECT o.id,
       LEFT(COALESCE(NULLIF(item->>'key',''), o.id || ':' || ordinality::text), 160),
       COALESCE(NULLIF(item->>'slug',''), 'legacy-item'),
       COALESCE(NULLIF(item->>'name',''), 'Legacy item'),
       COALESCE(item->>'image',''),
       NULLIF(item->>'grade',''),
       COALESCE(NULLIF(item->>'size',''), 'unknown'),
       CASE WHEN COALESCE(item->>'qty','') ~ '^[1-9][0-9]{0,3}$' THEN (item->>'qty')::integer ELSE 1 END,
       CASE WHEN COALESCE(item->>'unitPrice','') ~ '^[0-9]+(\.[0-9]{1,2})?$' THEN round((item->>'unitPrice')::numeric * 100)::integer ELSE 0 END
FROM vanelle_orders o
CROSS JOIN LATERAL jsonb_array_elements(CASE WHEN jsonb_typeof(o.items) = 'array' THEN o.items ELSE '[]'::jsonb END) WITH ORDINALITY AS legacy(item, ordinality)
ON CONFLICT (order_id, item_key) DO NOTHING;

ALTER TABLE vanelle_orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE vanelle_inquiries ENABLE ROW LEVEL SECURITY;
ALTER TABLE vanelle_users ENABLE ROW LEVEL SECURITY;
ALTER TABLE vanelle_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE vanelle_order_items ENABLE ROW LEVEL SECURITY;
