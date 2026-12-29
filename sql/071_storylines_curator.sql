-- Credit for a storyline by an outside curator. curated_by is the public
-- name exactly as the curator chose it. ai_drafted is false only when the
-- curator wrote the whole text without AI; NULL means drafted with AI.
-- Idempotent.

ALTER TABLE storylines ADD COLUMN IF NOT EXISTS curated_by TEXT;
ALTER TABLE storylines ADD COLUMN IF NOT EXISTS ai_drafted BOOLEAN;
