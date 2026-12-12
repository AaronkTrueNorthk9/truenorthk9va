-- Adds optional dog details to bookings (additive; existing rows stay unchanged).
ALTER TABLE bookings ADD COLUMN dog_age TEXT;
ALTER TABLE bookings ADD COLUMN breed TEXT;
ALTER TABLE bookings ADD COLUMN health_notes TEXT;
