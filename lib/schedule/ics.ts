// Public per-booking calendar file (.ics). Access is by the booking's own manage token, the same secret used by /book/manage/<token>.
import type { Db } from "./db";
import type { Booking } from "./core";
import { serviceById } from "./services";

const esc = (s: string) => s.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");
const stamp = (date: string, min: number) => date.replace(/-/g, "") + "T" + String(Math.floor(min / 60)).padStart(2, "0") + String(min % 60).padStart(2, "0") + "00";

/** Folds lines longer than 75 octets (RFC 5545), without splitting a UTF-8 character. */
function fold(line: string) {
  const enc = new TextEncoder();
  if (enc.encode(line).length <= 75) return line;
  const out: string[] = [];
  let cur = "", len = 0, limit = 75;
  for (const ch of line) {
    const n = enc.encode(ch).length;
    if (len + n > limit) { out.push(cur); cur = " "; len = 1; limit = 75; }
    cur += ch; len += n;
  }
  out.push(cur);
  return out.join("\r\n");
}

/** The confirmed visits this token may show: the whole multi-day group, or the whole course series (which shares one token). */
export async function calendarRows(db: Db, token: string) {
  if (!/^[a-f0-9]{32}$/.test(token)) return [];
  const row = await db.first<Booking>("SELECT * FROM bookings WHERE token = ?", token);
  if (!row) return [];
  if (row.group_id) return db.all<Booking>("SELECT * FROM bookings WHERE group_id = ? AND status = 'confirmed' ORDER BY date, start_min", row.group_id);
  return db.all<Booking>("SELECT * FROM bookings WHERE token = ? AND status = 'confirmed' ORDER BY date, start_min", token);
}

export function buildIcs(rows: Booking[]) {
  const now = new Date().toISOString().replace(/[-:]/g, "").slice(0, 15) + "Z";
  const lines = [
    "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//True North K9//Booking//EN", "CALSCALE:GREGORIAN", "METHOD:PUBLISH",
    "BEGIN:VTIMEZONE", "TZID:America/New_York",
    "BEGIN:DAYLIGHT", "TZOFFSETFROM:-0500", "TZOFFSETTO:-0400", "TZNAME:EDT", "DTSTART:19700308T020000", "RRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=2SU", "END:DAYLIGHT",
    "BEGIN:STANDARD", "TZOFFSETFROM:-0400", "TZOFFSETTO:-0500", "TZNAME:EST", "DTSTART:19701101T020000", "RRULE:FREQ=YEARLY;BYMONTH=11;BYDAY=1SU", "END:STANDARD",
    "END:VTIMEZONE",
  ];
  for (const b of rows) {
    const s = serviceById(b.service_id);
    const desc = "Questions or need to change this? Call or text Aaron at 540-847-5327." + (b.series_count > 1 ? "\nWeek " + b.series_index + " of " + b.series_count : "");
    lines.push("BEGIN:VEVENT", "UID:tnk9-" + b.id + "@truenorthk9va.com", "DTSTAMP:" + now,
      "DTSTART;TZID=America/New_York:" + stamp(b.date, b.start_min), "DTEND;TZID=America/New_York:" + stamp(b.date, b.end_min),
      "SUMMARY:" + esc("True North K9: " + (s?.name ?? b.service_id)),
      "LOCATION:" + esc(b.address ?? ""),
      "DESCRIPTION:" + esc(desc),
      "STATUS:CONFIRMED",
      "BEGIN:VALARM", "ACTION:DISPLAY", "DESCRIPTION:" + esc("True North K9: " + (s?.name ?? b.service_id) + " in 1 hour"), "TRIGGER:-PT1H", "END:VALARM",
      "END:VEVENT");
  }
  lines.push("END:VCALENDAR");
  return lines.map(fold).join("\r\n") + "\r\n";
}

export const icsUrl = (siteUrl: string, token: string) => siteUrl + "/api/schedule/ics?token=" + token;

/** Minutes that America/New_York is behind UTC at a given instant (240 in summer, 300 in winter). */
function nyOffset(utcMs: number) {
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-US", { timeZone: "America/New_York", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(new Date(utcMs)).map((x) => [x.type, x.value]));
  const local = Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute);
  return Math.round((utcMs - local) / 60000);
}
const utcStamp = (b: { date: string; min: number }) => {
  const wall = Date.UTC(+b.date.slice(0, 4), +b.date.slice(5, 7) - 1, +b.date.slice(8, 10), Math.floor(b.min / 60), b.min % 60);
  let utc = wall + nyOffset(wall) * 60000;
  utc = wall + nyOffset(utc) * 60000;
  return new Date(utc).toISOString().replace(/[-:]/g, "").slice(0, 15) + "Z";
};

/** Google Calendar "add event" link for one visit. */
export function googleUrl(b: Booking) {
  const s = serviceById(b.service_id);
  const q = new URLSearchParams({
    action: "TEMPLATE",
    text: "True North K9: " + (s?.name ?? b.service_id),
    dates: utcStamp({ date: b.date, min: b.start_min }) + "/" + utcStamp({ date: b.date, min: b.end_min }),
    details: "Questions or need to change this? Call or text Aaron at 540-847-5327.",
    location: b.address ?? "",
    ctz: "America/New_York",
  });
  return "https://calendar.google.com/calendar/render?" + q.toString();
}
