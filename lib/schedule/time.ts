// Time helpers. Everything is Fredericksburg local time (America/New_York), independent of server zone.
export const TZ = "America/New_York";

export function nowLocal(d: Date = new Date()) {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-US", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" })
      .formatToParts(d).map((p) => [p.type, p.value]),
  );
  return { date: parts.year + "-" + parts.month + "-" + parts.day, min: Number(parts.hour) * 60 + Number(parts.minute) };
}

const toUTC = (date: string) => Date.UTC(Number(date.slice(0, 4)), Number(date.slice(5, 7)) - 1, Number(date.slice(8, 10)));
export function addDays(date: string, n: number) {
  return new Date(toUTC(date) + n * 86400000).toISOString().slice(0, 10);
}
export const dayDiff = (a: string, b: string) => Math.round((toUTC(b) - toUTC(a)) / 86400000);
export const weekday = (date: string) => new Date(toUTC(date)).getUTCDay();

export function fmtTime(min: number) {
  const h = Math.floor(min / 60), m = min % 60;
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return h12 + ":" + String(m).padStart(2, "0") + " " + (h < 12 || h === 24 ? "AM" : "PM");
}
export function fmtDate(date: string, opts: Intl.DateTimeFormatOptions = { weekday: "long", month: "long", day: "numeric" }) {
  return new Date(toUTC(date) + 12 * 3600000).toLocaleDateString("en-US", { ...opts, timeZone: "UTC" });
}
export const isDate = (s: unknown): s is string => typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s);
