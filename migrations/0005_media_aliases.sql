-- Preserve original public URLs while serving verified managed media from R2.
CREATE TABLE IF NOT EXISTS mc_media_aliases (
  path TEXT PRIMARY KEY,
  media_id TEXT NOT NULL REFERENCES mc_media(id),
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS mc_media_aliases_media ON mc_media_aliases(media_id);
