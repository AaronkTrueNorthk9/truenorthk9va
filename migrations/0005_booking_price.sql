-- Price charged for a booking, in dollars. Used for repeat (multi-day) visits so a discounted
-- multi-day rate stays on each visit even if other visits in the group are later cancelled.
-- NULL means the service's normal price (every existing booking, and single + Add / online bookings).
ALTER TABLE bookings ADD COLUMN price INTEGER;
