CREATE TABLE IF NOT EXISTS mc_fulfillment_plans (
 id TEXT PRIMARY KEY,
 order_id TEXT NOT NULL REFERENCES mc_orders(id),
 carrier TEXT NOT NULL CHECK(carrier IN('evri','inpost')),
 packet TEXT NOT NULL CHECK(json_valid(packet)),
 status TEXT NOT NULL CHECK(status='prepared'),
 created_by TEXT NOT NULL REFERENCES mc_administrators(id),
 created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS mc_fulfillment_order ON mc_fulfillment_plans(order_id,created_at);
