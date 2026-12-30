-- items.object_terms: search words naming an item's object type.
-- Garments only: generic clothing words plus garment words in the title.
-- api/items.ts ranks rows whose object_terms match the query first.
--
-- One ALTER TABLE, so one table rewrite under an exclusive lock.
-- Re-run this file after editing items_object_terms(); stored rows
-- do not recompute on their own. Safe to re-run.

CREATE OR REPLACE FUNCTION items_object_terms(
  title text,
  department text,
  media_type text,
  category text
) RETURNS text
LANGUAGE sql IMMUTABLE PARALLEL SAFE AS $$
  SELECT CASE
    WHEN category = 'Sculpture & Objects' AND (
      department = 'Costume Institute'
      OR (
        media_type = 'Textile'
        AND immutable_unaccent(lower(coalesce(title, ''))) ~ g.words
        AND immutable_unaccent(lower(coalesce(title, ''))) !~ g.parts
      )
    )
    THEN concat_ws(
      ' ',
      'clothing costume garment fashion',
      (
        SELECT string_agg(DISTINCT m[1], ' ')
        FROM regexp_matches(immutable_unaccent(lower(coalesce(title, ''))), g.words, 'g') AS m
      )
    )
  END
  FROM (VALUES (
    '\m(costumes?|dress(?:es)?|gowns?|robes?|kimonos?|kosode|uchikake|haori|'
    'coats?|jackets?|bodices?|doublets?|waistcoats?|vests?|shawls?|saris?|'
    'scarf|scarves|sashes|sash|turbans?|hats?|bonnets?|caps?|hoods?|'
    'shoes?|slippers?|boots|stockings|socks|gloves?|mittens|sleeves?|'
    'mantles?|capes?|cloaks?|tunics?|skirts?|aprons?|suits?|ensembles?|'
    'garments?|caftans?|kaftans?|uniforms?|chasubles?|copes?|dalmatics?|'
    'stoles?|kesa|headdress(?:es)?|ghagra|phulkari)\M',
    -- Parts of garments and heraldry, not garments.
    '\m(coat of arms|fragments?|roundels?|bands?|borders?|inserts?|pieces?|'
    'panels?|strips?|fabric|yoke|segment(?:um)?)\M|for an? statue|from an? '
  )) AS g(words, parts)
$$;

-- The search_text field list must match matchesQuery() in src/logic/logic.ts.
ALTER TABLE items
  ADD COLUMN IF NOT EXISTS object_terms text
    GENERATED ALWAYS AS (items_object_terms(title, department, media_type, category)) STORED,
  ALTER COLUMN object_terms SET EXPRESSION AS (
    items_object_terms(title, department, media_type, category)
  ),
  ALTER COLUMN search_text SET EXPRESSION AS (
    immutable_unaccent(lower(
      coalesce(title, '') || ' ' ||
      coalesce(artist, '') || ' ' ||
      coalesce(category, '') || ' ' ||
      coalesce(medium, '') || ' ' ||
      coalesce(tags, '') || ' ' ||
      coalesce(region_primary, '') || ' ' ||
      coalesce(timeframe, '') || ' ' ||
      coalesce(media_type, '') || ' ' ||
      coalesce(palette, '') || ' ' ||
      coalesce(date, '') || ' ' ||
      coalesce(bio, '') || ' ' ||
      coalesce(place_of_origin, '') || ' ' ||
      coalesce(items_object_terms(title, department, media_type, category), '')
    ))
  );

CREATE INDEX IF NOT EXISTS items_object_terms_shuffle_idx
  ON items (shuffle_key, native_id) WHERE object_terms IS NOT NULL;

-- sql/066's list plus object_terms.
CREATE OR REPLACE FUNCTION items_set_updated_at() RETURNS trigger
LANGUAGE plpgsql AS $$
DECLARE
  bookkeeping CONSTANT text[] := ARRAY[
    'updated_at', 'shuffle_key', 'search_text', 'harmonized_at', 'rules_version',
    'source_verified_at', 'review_flags', 'human_reviewed_at',
    'master_dims_checked_at', 'accent_color_status', 'phash', 'curator_boost',
    'vibe_note', 'contributors', 'object_terms'
  ];
BEGIN
  IF NEW.updated_at IS DISTINCT FROM OLD.updated_at THEN
    RETURN NEW;
  END IF;
  IF (to_jsonb(NEW) - bookkeeping) IS DISTINCT FROM (to_jsonb(OLD) - bookkeeping) THEN
    NEW.updated_at := now();
  END IF;
  RETURN NEW;
END
$$;


-- ===========================================================================
-- Verify (optional)
-- ===========================================================================
--   SELECT count(*) FROM items WHERE object_terms IS NOT NULL
--      AND review_status NOT IN ('quarantined', 'rejected', 'delisted');
--   SELECT count(*) FROM items WHERE department = 'Costume Institute'
--      AND search_text LIKE '%costume%';
--   EXPLAIN SELECT id FROM items WHERE search_text LIKE '%dress%';
--   EXPLAIN SELECT id FROM items WHERE object_terms LIKE '%dress%'
--      ORDER BY shuffle_key, native_id LIMIT 50;
