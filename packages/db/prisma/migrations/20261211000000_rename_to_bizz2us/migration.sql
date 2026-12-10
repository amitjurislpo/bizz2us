-- Brand rename: the plan is now called "Bizz2US One". Slugs ("juris-one") stay as internal ids.
UPDATE "CatalogItem"
SET "name" = replace("name", 'Juris One', 'Bizz2US One'),
    "description" = replace("description", 'Juris One', 'Bizz2US One')
WHERE "name" LIKE '%Juris One%' OR "description" LIKE '%Juris One%';

-- Plan slugs follow the new name.
UPDATE "CatalogItem" SET "slug" = 'bizz2us-one' WHERE "slug" = 'juris-one';
UPDATE "CatalogItem" SET "slug" = 'bizz2us-one-monthly' WHERE "slug" = 'juris-one-monthly';
