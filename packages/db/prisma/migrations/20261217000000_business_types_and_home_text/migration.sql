-- Data only, no schema change.
-- The website now reads the business types and the home page text from these tables. Fill them
-- with what the website already shows, so wiring them changes nothing for visitors.

INSERT INTO "BusinessType" ("id", "label", "active", "sort")
SELECT 'bt_' || md5(v.label), v.label, true, v.sort
FROM (VALUES
  ('AI', 10),
  ('Contractor / Consultant', 20),
  ('E-Commerce', 30),
  ('Education', 40),
  ('Financial Services', 50),
  ('Food & Beverage', 60),
  ('Healthcare', 70),
  ('Import & Export', 80),
  ('IT & SaaS', 90),
  ('Manufacturing', 100),
  ('Marketing & Agency', 110),
  ('Media & Entertainment', 120),
  ('Real Estate', 130),
  ('Staffing & Recruiting', 140),
  ('Travel & Hospitality', 150),
  ('Warehouse & Logistics', 160),
  ('Other', 1000)
) AS v(label, sort)
ON CONFLICT ("label") DO NOTHING;

-- The stored headline and sub-line were old seed text that no page ever showed.
INSERT INTO "Setting" ("id", "key", "value") VALUES
  ('set_home_badge', 'home.badge', to_jsonb('Forming US companies for founders worldwide'::text)),
  ('set_home_headline', 'home.headline', to_jsonb('Your USA Business. Built Beyond Borders.'::text)),
  ('set_home_subline', 'home.subline', to_jsonb('Incorporation, Post-Incorporation, Bookkeeping and Taxation, Warehousing and Fulfilment all in one place.'::text))
ON CONFLICT ("key") DO UPDATE SET "value" = EXCLUDED."value";
