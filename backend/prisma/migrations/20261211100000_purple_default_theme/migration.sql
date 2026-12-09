-- The platform's default theme moved from blue to purple. Stores still using
-- the old default colors get the new ones; stores with their own colors keep them.
UPDATE "stores"
SET "theme" = jsonb_set(
  jsonb_set(
    jsonb_set("theme", '{colors,primary}', '"#7C3AED"'),
    '{colors,primaryHover}', '"#4C1D95"'
  ),
  '{colors,primarySoft}', '"#EDE9FE"'
)
WHERE upper("theme" -> 'colors' ->> 'primary') = '#2563EB'
  AND upper("theme" -> 'colors' ->> 'primaryHover') = '#1E3A8A'
  AND upper("theme" -> 'colors' ->> 'primarySoft') = '#DBEAFE';
