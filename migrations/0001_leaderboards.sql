-- Global per-track leaderboards. Every lap is stored; reads show the top 10.
CREATE TABLE IF NOT EXISTS leaderboard_entries (
  id TEXT PRIMARY KEY,
  track_id TEXT NOT NULL,
  name TEXT NOT NULL,
  time REAL NOT NULL,
  date TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_leaderboard_track_time
  ON leaderboard_entries (track_id, time ASC, date ASC);
