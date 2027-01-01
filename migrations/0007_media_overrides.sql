-- Reversible public-media changes; original R2 objects and URLs remain intact.
CREATE TABLE IF NOT EXISTS mc_media_overrides (
  media_id TEXT PRIMARY KEY REFERENCES mc_media(id),
  replacement_id TEXT REFERENCES mc_media(id),
  hidden INTEGER NOT NULL DEFAULT 0 CHECK(hidden IN(0,1)),
  updated_at TEXT NOT NULL,
  updated_by TEXT REFERENCES mc_administrators(id),
  CHECK(replacement_id IS NULL OR replacement_id != media_id)
);
CREATE INDEX IF NOT EXISTS mc_media_overrides_replacement ON mc_media_overrides(replacement_id);
