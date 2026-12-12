import type { Db, Stmt } from "./db";
import { schedServices, serviceById, durationLabel, type SchedService } from "./services";
import { addDays, dayDiff, fmtDate, fmtTime, nowLocal, weekday } from "./time";
import { sendEmail } from "@/lib/email";
import { business } from "@/lib/content";

export type Settings = { buffer_min: number; min_notice_hours: number; max_days_ahead: number; slot_step_min: number };
export type Hours = { weekday: number; enabled: number; start_min: number; end_min: number };
export type Block = { id: number; date: string; all_day: number; start_min: number; end_min: number; note: string | null; is_sample: number };
export type Booking = {
  id: number; series_id: string; series_index: number; series_count: number; service_id: string; date: string;
  start_min: number; end_min: number; status: string; client_name: string; phone: string; email: string | null;
  dog_name: string | null; dog_age?: string | null; breed?: string | null; health_notes?: string | null; address: string | null; notes: string | null; token: string; source: string;
  reminder_sent: number; is_sample: number;
};

export async function getSettings(db: Db): Promise<Settings> {
  const rows = await db.all<{ key: string; value: string }>("SELECT key, value FROM settings");
  const s = Object.fromEntries(rows.map((r) => [r.key, Number(r.value)]));
  return { buffer_min: s.buffer_min ?? 30, min_notice_hours: s.min_notice_hours ?? 12, max_days_ahead: s.max_days_ahead ?? 60, slot_step_min: s.slot_step_min ?? 30 };
}
export const getHours = (db: Db) => db.all<Hours>("SELECT * FROM weekly_hours ORDER BY weekday");

type Ctx = { settings: Settings; hours: Hours[]; bookings: Booking[]; blocks: Block[]; now: { date: string; min: number } };
type Exclude = { seriesId?: string; bookingId?: number };

async function loadCtx(db: Db, from: string, to: string, ex: Exclude = {}): Promise<Ctx> {
  const [settings, hours, bookings, blocks] = await Promise.all([
    getSettings(db), getHours(db),
    db.all<Booking>("SELECT * FROM bookings WHERE status = 'confirmed' AND date BETWEEN ? AND ?", from, to),
    db.all<Block>("SELECT * FROM blocks WHERE date BETWEEN ? AND ?", from, to),
  ]);
  return {
    settings, hours, blocks, now: nowLocal(),
    bookings: bookings.filter((b) => b.series_id !== ex.seriesId && b.id !== ex.bookingId),
  };
}

/** Why a time is not available, or null when it is free. */
function problem(ctx: Ctx, date: string, start: number, end: number, opts: { checkHours: boolean }): string | null {
  if (opts.checkHours) {
    const h = ctx.hours.find((x) => x.weekday === weekday(date));
    if (!h || !h.enabled || start < h.start_min || end > h.end_min) return "outside working hours";
  }
  for (const bl of ctx.blocks) {
    if (bl.date === date && (bl.all_day || (bl.start_min < end && bl.end_min > start))) return "blocked time" + (bl.note ? " (" + bl.note + ")" : "");
  }
  const buf = ctx.settings.buffer_min;
  for (const b of ctx.bookings) {
    if (b.date === date && b.start_min - buf < end && b.end_min + buf > start) return "overlaps another booking (with " + buf + " min travel buffer)";
  }
  return null;
}

function seriesDates(date: string, weeks: number) {
  return Array.from({ length: weeks }, (_, i) => addDays(date, 7 * i));
}

function noticeOk(ctx: Ctx, date: string, start: number) {
  const minutesAway = dayDiff(ctx.now.date, date) * 1440 + start - ctx.now.min;
  return minutesAway >= ctx.settings.min_notice_hours * 60 && dayDiff(ctx.now.date, date) <= ctx.settings.max_days_ahead;
}

export async function availability(db: Db, service: SchedService, ex: Exclude = {}) {
  const now = nowLocal();
  const settings = await getSettings(db);
  const last = addDays(now.date, settings.max_days_ahead);
  const ctx = await loadCtx(db, now.date, addDays(last, 7 * service.weeks), ex);
  const days: { date: string; slots: number[] }[] = [];
  for (let d = 0; d <= settings.max_days_ahead; d++) {
    const date = addDays(now.date, d);
    const h = ctx.hours.find((x) => x.weekday === weekday(date));
    if (!h || !h.enabled) continue;
    const slots: number[] = [];
    for (let s = h.start_min; s + service.minutes <= h.end_min; s += settings.slot_step_min) {
      if (!noticeOk(ctx, date, s)) continue;
      if (seriesDates(date, service.weeks).every((dt) => !problem(ctx, dt, s, s + service.minutes, { checkHours: true }))) slots.push(s);
    }
    if (slots.length) days.push({ date, slots });
  }
  return days;
}

export type ClientInfo = { client_name: string; phone: string; email?: string; dog_name?: string; dog_age?: string; breed?: string; health_notes?: string; address?: string; notes?: string };

export async function createBooking(db: Db, input: ClientInfo & { service_id: string; date: string; start_min: number }, opts: { manual?: boolean; override?: boolean } = {}) {
  const service = serviceById(input.service_id);
  if (!service) return { error: "Unknown service." } as const;
  const dates = seriesDates(input.date, service.weeks);
  const end = input.start_min + service.minutes;
  const ctx = await loadCtx(db, input.date, dates[dates.length - 1]);
  if (!opts.manual && !noticeOk(ctx, input.date, input.start_min)) return { error: "That time is too soon or too far ahead." } as const;
  if (!opts.override) {
    for (const dt of dates) {
      const p = problem(ctx, dt, input.start_min, end, { checkHours: !opts.manual });
      if (p) return { error: (service.weeks > 1 ? fmtDate(dt) + ": " : "") + "Sorry, that time was just taken or isn't available (" + p + ").", conflict: true } as const;
    }
  }
  const seriesId = crypto.randomUUID();
  const token = crypto.randomUUID().replace(/-/g, "");
  const stmts: Stmt[] = dates.map((dt, i) => ({
    sql: "INSERT INTO bookings (series_id, series_index, series_count, service_id, date, start_min, end_min, client_name, phone, email, dog_name, dog_age, breed, health_notes, address, notes, token, source) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)",
    params: [seriesId, i + 1, dates.length, service.id, dt, input.start_min, end, input.client_name, input.phone, input.email || null, input.dog_name || null, input.dog_age || null, input.breed || null, input.health_notes || null, input.address || null, input.notes || null, token, opts.manual ? "manual" : "online"],
  }));
  try {
    await db.batch(stmts);
  } catch {
    return { error: "Sorry, that time was just taken. Please pick another.", conflict: true } as const;
  }
  const bookings = await db.all<Booking>("SELECT * FROM bookings WHERE series_id = ? ORDER BY date", seriesId);
  return { ok: true, seriesId, token, bookings } as const;
}

export async function seriesByToken(db: Db, token: string) {
  return db.all<Booking>("SELECT * FROM bookings WHERE token = ? ORDER BY date", token);
}

/** Cancel: a whole series (client) or one booking (admin). */
export async function cancel(db: Db, where: { token?: string; id?: number }) {
  const today = nowLocal().date;
  if (where.token) return db.run("UPDATE bookings SET status = 'cancelled' WHERE token = ? AND status = 'confirmed' AND date >= ?", where.token, today);
  return db.run("UPDATE bookings SET status = 'cancelled' WHERE id = ?", where.id);
}

/** Move one booking (admin) or a whole series to a new first date/time (client reschedule). */
export async function move(db: Db, target: { token?: string; id?: number }, date: string, start: number, opts: { manual?: boolean; override?: boolean } = {}) {
  const rows = target.token
    ? (await seriesByToken(db, target.token)).filter((b) => b.status === "confirmed")
    : await db.all<Booking>("SELECT * FROM bookings WHERE id = ?", target.id);
  if (!rows.length) return { error: "Booking not found." } as const;
  const service = serviceById(rows[0].service_id)!;
  const dates = target.token ? seriesDates(date, rows.length) : [date];
  const end = start + service.minutes;
  const ctx = await loadCtx(db, date, dates[dates.length - 1], target.token ? { seriesId: rows[0].series_id } : { bookingId: rows[0].id });
  if (!opts.manual && !noticeOk(ctx, date, start)) return { error: "That time is too soon or too far ahead." } as const;
  if (!opts.override) {
    for (const dt of dates) {
      const p = problem(ctx, dt, start, end, { checkHours: !opts.manual });
      if (p) return { error: fmtDate(dt) + " at " + fmtTime(start) + " isn't available (" + p + ").", conflict: true } as const;
    }
  }
  try {
    // Two steps in one atomic batch so the unique index never sees a temporary clash.
    await db.batch([
      ...rows.map((b) => ({ sql: "UPDATE bookings SET status = 'moving' WHERE id = ?", params: [b.id] })),
      ...rows.map((b, i) => ({ sql: "UPDATE bookings SET date = ?, start_min = ?, end_min = ?, status = 'confirmed', reminder_sent = 0 WHERE id = ?", params: [dates[i], start, end, b.id] })),
    ]);
  } catch {
    return { error: "That time was just taken.", conflict: true } as const;
  }
  return { ok: true } as const;
}

// ---------- Email (dry-run aware; every message is also logged in email_log) ----------
export function describe(rows: Booking[]) {
  const s = serviceById(rows[0].service_id)!;
  const when = rows.length > 1
    ? "Every " + fmtDate(rows[0].date, { weekday: "long" }) + " at " + fmtTime(rows[0].start_min) + " for " + rows.length + " weeks:\n" + rows.map((r) => "  - " + fmtDate(r.date)).join("\n")
    : fmtDate(rows[0].date) + " at " + fmtTime(rows[0].start_min);
  return { service: s, when };
}

/** Records an email. The body (which can contain private links) is only kept for dry-run emails. */
export async function logEmail(db: Db, kind: string, to: string, subject: string, text: string, dryRun: boolean) {
  await db.run("INSERT INTO email_log (to_addr, subject, body, kind, dry_run) VALUES (?,?,?,?,?)", to, subject, dryRun ? text : "(not stored)", kind, dryRun ? 1 : 0);
}

async function mail(db: Db, kind: string, to: string, subject: string, text: string) {
  const res = await sendEmail({ to, subject, text });
  await logEmail(db, kind, to, subject, text, res.dryRun);
}

export async function notify(db: Db, kind: "booked" | "cancelled" | "moved", rows: Booking[], siteUrl: string) {
  const b = rows[0];
  const { service, when } = describe(rows);
  const manage = siteUrl + "/book/manage/" + b.token;
  const aaron = process.env.CONTACT_TO_EMAIL ?? business.email;
  const verb = kind === "booked" ? "confirmed" : kind === "moved" ? "rescheduled" : "cancelled";
  if (b.email) {
    await mail(db, "client-" + kind, b.email, "Your True North K9 booking is " + verb, [
      "Hi " + b.client_name.split(" ")[0] + ",", "",
      "Your booking is " + verb + ".", "",
      service.name + " (" + service.price + (service.weeks > 1 ? " total, " + durationLabel(service.minutes) + " each" : ", " + durationLabel(service.minutes)) + ")",
      when, "",
      b.address ? "Location: " + b.address : "",
      kind !== "cancelled" ? "Need to cancel or change the time? " + manage : "",
      "", "No payment is taken online. You'll pay Aaron in person.",
      "Questions? Call or text Aaron at 540-847-5327.", "", "True North K9",
    ].filter((l, i, a) => l !== "" || a[i - 1] !== "").join("\n"));
  }
  await mail(db, "aaron-" + kind, aaron, "Booking " + verb + ": " + service.name + " - " + b.client_name, [
    "Booking " + verb + ".", "", "Service: " + service.name + " (" + service.price + ")", "When: " + when, "",
    "Client: " + b.client_name, "Phone: " + b.phone, "Email: " + (b.email || "none"), "Dog: " + (b.dog_name || "-"), "Dog's age: " + (b.dog_age || "-"), "Breed / mix: " + (b.breed || "-"), "Health issues / food allergies: " + (b.health_notes || "-"),
    "Address/area: " + (b.address || "-"), "Notes: " + (b.notes || "-"), "", "Admin: " + siteUrl + "/admin",
  ].join("\n"));
}

/** Sends reminders for confirmed bookings starting within the next 24 hours. Run hourly (Cloudflare Cron Trigger). */
export async function sendDueReminders(db: Db, siteUrl: string) {
  const now = nowLocal();
  const rows = await db.all<Booking>("SELECT * FROM bookings WHERE status = 'confirmed' AND reminder_sent = 0 AND date BETWEEN ? AND ?", now.date, addDays(now.date, 1));
  let sent = 0;
  for (const b of rows) {
    const away = dayDiff(now.date, b.date) * 1440 + b.start_min - now.min;
    if (away <= 0 || away > 24 * 60) continue;
    const s = serviceById(b.service_id)!;
    if (b.email) {
      await mail(db, "reminder", b.email, "Reminder: True North K9 tomorrow at " + fmtTime(b.start_min), [
        "Hi " + b.client_name.split(" ")[0] + ",", "",
        "A reminder of your " + s.name + (b.series_count > 1 ? " (week " + b.series_index + " of " + b.series_count + ")" : "") + " on " + fmtDate(b.date) + " at " + fmtTime(b.start_min) + ".",
        b.address ? "Location: " + b.address : "", "", "Need to change it? " + siteUrl + "/book/manage/" + b.token, "", "True North K9 - 540-847-5327",
      ].join("\n"));
    }
    await db.run("UPDATE bookings SET reminder_sent = 1 WHERE id = ?", b.id);
    sent++;
  }
  return sent;
}

export { schedServices };
