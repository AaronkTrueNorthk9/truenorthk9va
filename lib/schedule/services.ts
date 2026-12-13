// Bookable services. Names and prices match lib/content.ts.
export type SchedService = {
  id: string;
  group: "Dog Training" | "Dog Sitting";
  name: string;
  price: string;
  minutes: number;
  weeks: number; // 1 = single session; 8 or 3 = same weekday/time every week
  note?: string;
  publicPlace?: boolean; // CGC Test only: held in a public place
};

export const schedServices: SchedService[] = [
  { id: "consult", group: "Dog Training", name: "Consultation", price: "$50", minutes: 60, weeks: 1, note: "In-home meeting about your dog's behavior and goals. The $50 is deducted from any training package you enroll in." },
  { id: "private", group: "Dog Training", name: "Private Training Session", price: "$100", minutes: 60, weeks: 1 },
  { id: "foundation", group: "Dog Training", name: "Beginner Foundation (8-Week Course)", price: "$600", minutes: 60, weeks: 8, note: "8 weekly 1-hour sessions, same day and time each week." },
  { id: "expanded", group: "Dog Training", name: "Expanded Obedience (8-Week Course)", price: "$600", minutes: 60, weeks: 8, note: "8 weekly 1-hour sessions, same day and time each week." },
  { id: "cgc-prep", group: "Dog Training", name: "CGC Prep & Evaluation (3 Weeks)", price: "$300", minutes: 60, weeks: 3, note: "3 weekly 1-hour sessions preparing for and completing the AKC Canine Good Citizen evaluation." },
  { id: "cgc-test", group: "Dog Training", name: "CGC Test (Evaluation Only)", price: "$20", minutes: 30, weeks: 1, note: "For a trained dog that needs the test only.", publicPlace: true },
  { id: "visit-30", group: "Dog Sitting", name: "Dog Sitting - 30-Minute Visit", price: "$25", minutes: 30, weeks: 1 },
  { id: "visit-60", group: "Dog Sitting", name: "Dog Sitting - 1-Hour Visit", price: "$45", minutes: 60, weeks: 1 },
];

export const serviceById = (id: string) => schedServices.find((s) => s.id === id);
export const durationLabel = (m: number) => (m >= 60 ? (m / 60) + " hr" : m + " min");

// Site service ids (lib/content.ts) -> booking service ids. Multi-Day Dog Sitting has no
// bookable slot, so it keeps the request form.
export const siteToBooking: Record<string, string> = {
  consultation: "consult",
  "private-training": "private",
  "puppy-foundation": "foundation",
  "expanded-obedience": "expanded",
  "canine-good-citizen": "cgc-prep",
  "cgc-test": "cgc-test",
  "30-minute-visit": "visit-30",
  "1-hour-visit": "visit-60",
  "multi-day-sitting": "multi-day", // opens the multi-day flow on /book (not a normal schedule service)
};

/** Where a site service's "Book Now" goes: straight to booking with the service picked, or the request form. */
export function bookHref(siteServiceId: string, category: "training" | "care") {
  const b = siteToBooking[siteServiceId];
  return b ? "/book?service=" + b : "/get-started?service=" + category + "&offering=" + siteServiceId;
}

// Shown wherever the CGC Test (Evaluation Only) appears. Only that service is held in a public place.
export const CGC_PUBLIC_PLACE_NOTE = "CGC evaluations are held in a public, dog-friendly place: Home Depot, Tractor Supply or Lowe's, or another dog-friendly spot you choose.";
export const CGC_PLACES = ["Home Depot", "Tractor Supply", "Lowe's"] as const;
