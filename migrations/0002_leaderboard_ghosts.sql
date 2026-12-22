-- Optional compact ghost trace ([t, x, z, heading, progress] JSON) per leaderboard entry
-- so other players can watch a run or race against its ghost.
ALTER TABLE leaderboard_entries ADD COLUMN ghost TEXT;
