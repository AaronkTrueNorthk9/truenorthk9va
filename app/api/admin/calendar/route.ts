// iPhone calendar subscription feed (webcal). Read-only, protected by a secret key in the URL.
import { getDb } from "@/lib/schedule/db";
import { icsKey } from "@/lib/schedule/auth";
import { serviceById } from "@/lib/schedule/services";
import { addDays, nowLocal } from "@/lib/schedule/time";
import type { Booking } from "@/lib/schedule/core";

export const dynamic = "force-dynamic";
const esc = (s: string) => s.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\n/g, "\\n");
const stamp = (date: string, min: number) => date.replace(/-/g, "") + "T" + String(Math.floor(min / 60)).padStart(2, "0") + String(min % 60).padStart(2, "0") + "00";

export async function GET(req: Request) {
  const key = icsKey();
  if (!key || new URL(req.url).searchParams.get("key") !== key) return new Response("Not found", { status: 404 });
  const db = await getDb();
  const from = addDays(nowLocal().date, -30);
  const rows = await db.all<Booking>("SELECT * FROM bookings WHERE status = 'confirmed' AND date >= ? ORDER BY date, start_min", from);
  const now = new Date().toISOString().replace(/[-:]/g, "").slice(0, 15) + "Z";
  const lines = [
    "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//True North K9//Bookings//EN", "CALSCALE:GREGORIAN", "X-WR-CALNAME:True North K9 Bookings", "X-WR-TIMEZONE:America/New_York",
    "BEGIN:VTIMEZONE", "TZID:America/New_York",
    "BEGIN:DAYLIGHT", "TZOFFSETFROM:-0500", "TZOFFSETTO:-0400", "TZNAME:EDT", "DTSTART:19700308T020000", "RRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=2SU", "END:DAYLIGHT",
    "BEGIN:STANDARD", "TZOFFSETFROM:-0400", "TZOFFSETTO:-0500", "TZNAME:EST", "DTSTART:19701101T020000", "RRULE:FREQ=YEARLY;BYMONTH=11;BYDAY=1SU", "END:STANDARD",
    "END:VTIMEZONE",
  ];
  for (const b of rows) {
    const s = serviceById(b.service_id);
    lines.push("BEGIN:VEVENT", "UID:tnk9-" + b.id + "@truenorthk9va.com", "DTSTAMP:" + now,
      "DTSTART;TZID=America/New_York:" + stamp(b.date, b.start_min), "DTEND;TZID=America/New_York:" + stamp(b.date, b.end_min),
      "SUMMARY:" + esc((s?.name ?? b.service_id) + " - " + b.client_name + (b.dog_name ? " (" + b.dog_name + ")" : "")),
      "LOCATION:" + esc(b.address ?? ""),
      "DESCRIPTION:" + esc("Phone: " + b.phone + "\nEmail: " + (b.email ?? "") + (b.series_count > 1 ? "\nWeek " + b.series_index + " of " + b.series_count : "") + "\nNotes: " + (b.notes ?? "")),
      "END:VEVENT");
  }
  lines.push("END:VCALENDAR");
  return new Response(lines.join("\r\n") + "\r\n", { headers: { "Content-Type": "text/calendar; charset=utf-8", "Cache-Control": "no-store" } });
}
