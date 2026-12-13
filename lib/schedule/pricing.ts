// Prices and the multi-day dog sitting discount. Safe to use in the browser (admin screen) and on the server.
// To change the discount later, edit only the constants in this file.
import { serviceById } from "./services";

/** A repeat booking covering this many days (or more) gets the multi-day rates below. */
export const MULTIDAY_MIN_DAYS = 3;
/** Multi-day price in dollars, by service id. Services not listed keep their normal price. */
export const MULTIDAY_RATES: Record<string, number> = {
  "visit-30": 20, // Dog Sitting - 30-Minute Visit (normally $25)
  "visit-60": 40, // Dog Sitting - 1-Hour Visit (normally $45)
};

export const normalPrice = (serviceId: string) => Number((serviceById(serviceId)?.price ?? "").replace(/\D/g, ""));

/** Price of one visit: the multi-day rate when the booking covers MULTIDAY_MIN_DAYS+ days and the service has one. */
export function visitPrice(serviceId: string, days: number) {
  return days >= MULTIDAY_MIN_DAYS && MULTIDAY_RATES[serviceId] != null ? MULTIDAY_RATES[serviceId] : normalPrice(serviceId);
}

/** True when the discount applies to at least one of these services over this many days. */
export const multidayApplies = (serviceIds: string[], days: number) =>
  days >= MULTIDAY_MIN_DAYS && serviceIds.some((id) => MULTIDAY_RATES[id] != null && MULTIDAY_RATES[id] !== normalPrice(id));

/** e.g. "Multi-day rate: $20 per 30-min visit, $40 per 1-hour visit (3+ days)" */
export const MULTIDAY_RATE_TEXT = "Multi-day rate: " +
  Object.entries(MULTIDAY_RATES).map(([id, p]) => "$" + p + " per " + (id === "visit-30" ? "30-min" : id === "visit-60" ? "1-hour" : id) + " visit").join(", ") +
  " (" + MULTIDAY_MIN_DAYS + "+ days)";

/** Limits for the customer-facing multi-day dog sitting booking on /book. */
export const CUSTOMER_MULTI = { maxDays: 14, maxPerDay: 3, serviceIds: ["visit-30", "visit-60"], maxVisits: 42 };
