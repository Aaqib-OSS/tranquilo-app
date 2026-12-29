-- Read-only role for public catalogue queries. Safe to re-run.
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'tranquilo_read') THEN
    CREATE ROLE tranquilo_read NOLOGIN;
  END IF;
END
$$;

GRANT USAGE ON SCHEMA public TO tranquilo_read;
GRANT SELECT ON
  items,
  items_vocab,
  items_vocab_words,
  items_vocab_locale,
  items_vocab_locale_words,
  item_search_locale,
  translations,
  term_translations,
  storylines,
  shelves,
  set_of_works,
  hero_items,
  music_buckets,
  img_cache_entries,
  source_fetch_state
TO tranquilo_read;
