-- Credit for a caption (caption_tea) by an outside curator. Same meaning as
-- storylines.curated_by/ai_drafted in 071. Nullable so an older backup
-- still restores. Idempotent.

ALTER TABLE items ADD COLUMN IF NOT EXISTS caption_curated_by TEXT;
ALTER TABLE items ADD COLUMN IF NOT EXISTS caption_ai_drafted BOOLEAN;
