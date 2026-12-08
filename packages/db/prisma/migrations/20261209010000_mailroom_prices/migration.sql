-- Mailroom prices (Amit, 2026-12-09): Basic $29/month, Premium $49/month.
-- Yearly keeps 25% off 12 months: Basic 29 x 12 x 0.75 = $261, Premium 49 x 12 x 0.75 = $441.
UPDATE "CatalogItem" SET "priceUsd" = 29.00  WHERE "slug" = 'mailroom-basic-monthly';
UPDATE "CatalogItem" SET "priceUsd" = 261.00 WHERE "slug" = 'mailroom-basic-yearly';
UPDATE "CatalogItem" SET "priceUsd" = 49.00  WHERE "slug" = 'mailroom-premium-monthly';
UPDATE "CatalogItem" SET "priceUsd" = 441.00 WHERE "slug" = 'mailroom-premium-yearly';
