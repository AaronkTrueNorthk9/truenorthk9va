-- Multi-day repeat bookings (admin "+ Add" > Repeat over several days).
-- Every visit is still its own normal booking row; group_id just links the visits that were
-- created together so they can be recognised later. NULL for all existing bookings.
ALTER TABLE bookings ADD COLUMN group_id TEXT;
CREATE INDEX IF NOT EXISTS bookings_group ON bookings(group_id);
