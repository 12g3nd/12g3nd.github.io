-- Removal requests: a visitor asking for their guestbook entry to come down.
-- Safe to re-run, and touches nothing that already exists: the table creation
-- is guarded, and `entries` is not read or altered.
--
--   npm run backup   (first, as before any change to the live database)
--   npx wrangler d1 execute sjsys-guestbook --remote --file=./removal.sql
--
-- A request does not delete anything by itself. It sits here until you read it,
-- find the entry by hand and remove it, so a stranger typing someone else's
-- name into the form cannot take their entry down.

CREATE TABLE IF NOT EXISTS removal_requests (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  name       TEXT    NOT NULL,   -- the name as it appears on the entry
  email      TEXT    NOT NULL,   -- where to say it's done
  note       TEXT    NOT NULL DEFAULT '',
  handled    INTEGER NOT NULL DEFAULT 0,
  created_at TEXT    NOT NULL DEFAULT (datetime('now'))
);

-- The only read is "what's still waiting", newest first.
CREATE INDEX IF NOT EXISTS idx_removal_handled_created ON removal_requests (handled, created_at DESC);
