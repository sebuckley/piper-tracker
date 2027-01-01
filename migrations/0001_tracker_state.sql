CREATE TABLE tracker_state (
  child_id TEXT PRIMARY KEY NOT NULL,
  revision TEXT NOT NULL,
  state TEXT NOT NULL
);

CREATE TABLE tracker_migration_backup (
  id TEXT PRIMARY KEY NOT NULL,
  child_id TEXT NOT NULL,
  revision TEXT NOT NULL,
  state TEXT NOT NULL,
  created_at INTEGER NOT NULL
);
