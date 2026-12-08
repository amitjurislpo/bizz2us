-- Prices move from packages/core/src/pricing.catalog.ts into the database (CatalogItem).
-- Admin Settings edits these rows; the website reads them on every request.

-- AlterTable: optional struck-through "was" price.
ALTER TABLE "CatalogItem" ADD COLUMN "listPriceUsd" DECIMAL(12,2);

-- AlterTable: an order line keeps its name and price snapshot when its catalog item is deleted.
ALTER TABLE "OrderItem" DROP CONSTRAINT "OrderItem_catalogItemId_fkey";
ALTER TABLE "OrderItem" ALTER COLUMN "catalogItemId" DROP NOT NULL;
ALTER TABLE "OrderItem" ADD CONSTRAINT "OrderItem_catalogItemId_fkey" FOREIGN KEY ("catalogItemId") REFERENCES "CatalogItem"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- Remove the previous prices (Amit, 2026-12-09). Existing order lines keep their snapshots.
DELETE FROM "CatalogItem"
WHERE "slug" IN ('starter-llc', 'premium-c-corp', 'warehousing', 'virtual-mailbox', 'bookkeeping', 'boir');

-- Current prices. Existing rows with the same slug are brought to these values.
INSERT INTO "CatalogItem" ("id", "type", "slug", "name", "description", "priceUsd", "listPriceUsd", "billing", "mandatory", "active", "sort", "warnings")
VALUES
  (gen_random_uuid()::text, 'PLAN',    'start-plan',               'Start',                               'Formation: LLC or C-Corp, EIN setup, formation documents, bank account help.', 99.00,   399.00, 'ONE_TIME', false, true, 10, '[]'),
  (gen_random_uuid()::text, 'PLAN',    'juris-one',                'Juris One (pay once, 12 months)',     'Formation plus registered agent, Mailroom Premium, accounting and tax filing for 12 months.', 1999.00, NULL,   'YEARLY',   false, true, 20, '[]'),
  (gen_random_uuid()::text, 'PLAN',    'juris-one-monthly',        'Juris One (monthly, 12 months)',      'Juris One paid monthly for 12 months.', 199.00,  362.00, 'MONTHLY',  false, true, 21, '[]'),
  (gen_random_uuid()::text, 'ADDON',   'registered-agent',         'Registered agent',                    'Per state, per year. Required by law.', 299.00,  NULL,   'YEARLY',   false, true, 30, '[]'),
  (gen_random_uuid()::text, 'ADDON',   'mailroom-basic-monthly',   'Mailroom Basic (monthly)',            NULL, 49.00,   NULL,   'MONTHLY',  false, true, 60, '[]'),
  (gen_random_uuid()::text, 'ADDON',   'mailroom-basic-yearly',    'Mailroom Basic (yearly)',             NULL, 441.00,  NULL,   'YEARLY',   false, true, 61, '[]'),
  (gen_random_uuid()::text, 'ADDON',   'mailroom-premium-monthly', 'Mailroom Premium (monthly)',          NULL, 50.00,   NULL,   'MONTHLY',  false, true, 62, '[]'),
  (gen_random_uuid()::text, 'ADDON',   'mailroom-premium-yearly',  'Mailroom Premium (yearly)',           NULL, 450.00,  NULL,   'YEARLY',   false, true, 63, '[]'),
  (gen_random_uuid()::text, 'ADDON',   'accounting-monthly',       'Accounting (monthly)',                NULL, 199.00,  NULL,   'MONTHLY',  false, true, 70, '[]'),
  (gen_random_uuid()::text, 'ADDON',   'accounting-yearly',        'Accounting (yearly)',                 NULL, 1990.00, NULL,   'YEARLY',   false, true, 71, '[]'),
  (gen_random_uuid()::text, 'ADDON',   'tax-ccorp',                'US tax filing (C-Corp)',              'Federal and state returns for a C-Corp, per year.', 1699.00, NULL,   'YEARLY',   false, true, 85, '[]'),
  (gen_random_uuid()::text, 'SERVICE', 'warehousing-consultation', 'Warehousing consultation (Global plan)', '30-minute call about warehousing and fulfilment.', 99.00, NULL, 'ONE_TIME', false, true, 88, '[]'),
  (gen_random_uuid()::text, 'SERVICE', 'expert-call',              'Expert consultation (30 min)',        NULL, 99.00,   NULL,   'ONE_TIME', false, true, 90, '[]')
ON CONFLICT ("slug") DO UPDATE SET
  "type" = EXCLUDED."type",
  "name" = EXCLUDED."name",
  "description" = EXCLUDED."description",
  "priceUsd" = EXCLUDED."priceUsd",
  "listPriceUsd" = EXCLUDED."listPriceUsd",
  "billing" = EXCLUDED."billing",
  "active" = true,
  "sort" = EXCLUDED."sort";
