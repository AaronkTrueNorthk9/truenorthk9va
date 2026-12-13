import type { Db, Stmt } from "./db";
import { schedServices, serviceById, durationLabel, type SchedService } from "./services";
import { addDays, dayDiff, fmtDate, fmtTime, isDate, nowLocal, weekday } from "./time";
import { normalPrice, visitPrice, multidayApplies, MULTIDAY_RATE_TEXT, CUSTOMER_MULTI } from "./pricing";
import { sendEmail } from "@/lib/email";
import { business } from "@/lib/content";
import { icsUrl, googleUrl } from "./ics";

export type Settings = { buffer_min: number; min_notice_hours: number; max_days_ahead: number; slot_step_min: number };
export type Hours = { weekday: number; enabled: number; start_min: number; end_min: number };
export type Block = { id: number; date: string; all_day: number; start_min: number; end_min: number; note: string | null; is_sample: number };
export type Booking = {
  id: number; series_id: string; series_index: number; series_count: number; service_id: string; date: string;
  start_min: number; end_min: number; status: string; client_name: string; phone: string; email: string | null;
  dog_name: string | null; dog_age?: string | null; breed?: string | null; health_notes?: string | null; address: string | null; notes: string | null; token: string; source: string;
  reminder_sent: number; is_sample: number; group_id?: string | null; price?: number | null;
};

export async function getSettings(db: Db): Promise<Settings> {
  const rows = await db.all<{ key: string; value: string }>("SELECT key, value FROM settings");
  const s = Object.fromEntries(rows.map((r) => [r.key, Number(r.value)]));
  return { buffer_min: s.buffer_min ?? 60, min_notice_hours: s.min_notice_hours ?? 12, max_days_ahead: s.max_days_ahead ?? 60, slot_step_min: s.slot_step_min ?? 30 };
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

// ---------- Repeat over several days (admin "+ Add"): the same visits every day, e.g. dog sitting ----------
export type VisitInput = { service_id: string; start_min: number };
export type GroupInput = ClientInfo & { start_date: string; end_date: string; visits: VisitInput[] };
/** hard = can never be saved (even with "allow overlaps"); date null = applies to every day. */
export type GroupConflict = { date: string | null; start_min: number | null; service: string; reason: string; hard: boolean };
export const GROUP_LIMITS = { maxDays: 31, maxPerDay: 6, maxTotal: 150 };

async function planGroup(db: Db, input: GroupInput) {
  if (!isDate(input.start_date) || !isDate(input.end_date)) return { error: "Pick a first day and a last day." } as const;
  if (input.end_date < input.start_date) return { error: "The last day can't be before the first day." } as const;
  const days = dayDiff(input.start_date, input.end_date) + 1;
  if (days > GROUP_LIMITS.maxDays) return { error: "That's more than " + GROUP_LIMITS.maxDays + " days. Please split it into shorter stretches." } as const;
  const visits = Array.isArray(input.visits) ? input.visits : [];
  if (!visits.length) return { error: "Add at least one visit per day." } as const;
  if (visits.length > GROUP_LIMITS.maxPerDay) return { error: "That's more than " + GROUP_LIMITS.maxPerDay + " visits a day." } as const;
  if (visits.length * days > GROUP_LIMITS.maxTotal) return { error: "That would be more than " + GROUP_LIMITS.maxTotal + " visits at once. Please split it up." } as const;
  const parts: { service: SchedService; start: number; end: number }[] = [];
  for (const v of visits) {
    const service = serviceById(v.service_id);
    if (!service || service.weeks !== 1) return { error: "One of the visits has a service that can't be repeated." } as const;
    if (!Number.isInteger(v.start_min) || v.start_min < 0 || v.start_min + service.minutes > 1440) return { error: "One of the visits has a start time that doesn't work." } as const;
    parts.push({ service, start: v.start_min, end: v.start_min + service.minutes });
  }
  parts.sort((a, b) => a.start - b.start);
  for (let i = 1; i < parts.length; i++) {
    if (parts[i].start === parts[i - 1].start) return { error: "Two visits start at the same time (" + fmtTime(parts[i].start) + "). Please change one." } as const;
  }
  const ctx = await loadCtx(db, input.start_date, input.end_date);
  const conflicts: GroupConflict[] = [];
  const buf = ctx.settings.buffer_min;
  for (let i = 1; i < parts.length; i++) {
    const a = parts[i - 1], b = parts[i];
    if (b.start - buf < a.end) conflicts.push({ date: null, start_min: b.start, service: b.service.name, reason: "starts less than " + buf + " min after the " + fmtTime(a.start) + " visit ends (travel buffer). This is the same every day", hard: false });
  }
  const plan: { date: string; service: SchedService; start: number; end: number }[] = [];
  for (let d = 0; d < days; d++) {
    const date = addDays(input.start_date, d);
    for (const p of parts) {
      plan.push({ date, ...p });
      const clash = ctx.bookings.find((x) => x.date === date && x.start_min === p.start);
      if (clash) { conflicts.push({ date, start_min: p.start, service: p.service.name, reason: "another booking already starts at exactly this time (" + clash.client_name + ")", hard: true }); continue; }
      const why = problem(ctx, date, p.start, p.end, { checkHours: false });
      if (why) conflicts.push({ date, start_min: p.start, service: p.service.name, reason: why, hard: false });
    }
  }
  return { ok: true, plan, conflicts, days, perDay: parts.length } as const;
}

/** Dry run: how many visits, and which of them clash with something. Saves nothing. */
export async function checkGroup(db: Db, input: GroupInput) {
  const p = await planGroup(db, input);
  if ("error" in p) return { error: p.error } as const;
  return { ok: true, count: p.plan.length, days: p.days, perDay: p.perDay, conflicts: p.conflicts } as const;
}

/** Creates every visit as its own normal booking (own id and manage token), tied together by group_id. All or nothing. */
export async function createGroup(db: Db, input: GroupInput, opts: { override?: boolean } = {}) {
  const p = await planGroup(db, input);
  if ("error" in p) return { error: p.error } as const;
  const hard = p.conflicts.filter((c) => c.hard);
  if (hard.length || (p.conflicts.length && !opts.override)) {
    return { error: hard.length ? "Some visits can't be added because another booking starts at exactly the same time." : "Some visits overlap something already on the calendar.", conflict: true, conflicts: p.conflicts } as const;
  }
  const out = await insertVisits(db, p.plan.map((v) => ({ date: v.date, service_id: v.service.id, start: v.start, end: v.end, price: visitPrice(v.service.id, p.days) })), input, "manual");
  if ("error" in out) return { error: out.error, conflict: true, conflicts: [] as GroupConflict[] } as const;
  return out;
}

/** Inserts visits as separate normal bookings (own id and manage token each) sharing one group_id. All or nothing. */
async function insertVisits(db: Db, visits: { date: string; service_id: string; start: number; end: number; price: number }[], client: ClientInfo, source: "manual" | "online") {
  const groupId = crypto.randomUUID();
  const stmts: Stmt[] = visits.map((v) => ({
    sql: "INSERT INTO bookings (series_id, series_index, series_count, group_id, price, service_id, date, start_min, end_min, client_name, phone, email, dog_name, dog_age, breed, health_notes, address, notes, token, source) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)",
    params: [crypto.randomUUID(), 1, 1, groupId, v.price, v.service_id, v.date, v.start, v.end, client.client_name, client.phone, client.email || null, client.dog_name || null, client.dog_age || null, client.breed || null, client.health_notes || null, client.address || null, client.notes || null, crypto.randomUUID().replace(/-/g, ""), source],
  }));
  try {
    await db.batch(stmts);
  } catch {
    return { error: "Something went wrong, so nothing was added. Please try again." } as const;
  }
  const bookings = await db.all<Booking>("SELECT * FROM bookings WHERE group_id = ? ORDER BY date, start_min", groupId);
  return { ok: true, groupId, bookings } as const;
}

// ---------- Customer multi-day dog sitting (public /book) ----------
export type MultiItem = { date: string; service_id: string; start_min: number };
/** kind: booked = another booking or travel buffer; unavailable = time off / outside hours; soon / far = notice rules; yours = overlaps another visit they picked. */
export type MultiConflict = { index: number; date: string; service_id: string; start_min: number; kind: "booked" | "unavailable" | "soon" | "far" | "yours"; suggestion: number | null; open: number[] };

async function planMulti(db: Db, raw: unknown) {
  if (!Array.isArray(raw) || !raw.length) return { error: "Please pick at least one day and one visit." } as const;
  if (raw.length > CUSTOMER_MULTI.maxVisits) return { error: "That's too many visits for one booking. Please book " + CUSTOMER_MULTI.maxDays + " days or fewer, with up to " + CUSTOMER_MULTI.maxPerDay + " visits a day." } as const;
  const items: MultiItem[] = [];
  for (const r of raw as Record<string, unknown>[]) {
    const it = { date: String(r?.date ?? ""), service_id: String(r?.service_id ?? ""), start_min: Number(r?.start_min) };
    if (!isDate(it.date) || !CUSTOMER_MULTI.serviceIds.includes(it.service_id) || !Number.isInteger(it.start_min) || it.start_min < 0 || it.start_min > 1439) return { error: "Something about those visits doesn't look right. Please start over." } as const;
    items.push(it);
  }
  const dates = [...new Set(items.map((i) => i.date))].sort();
  if (dates.length > CUSTOMER_MULTI.maxDays) return { error: "Please book " + CUSTOMER_MULTI.maxDays + " days or fewer at a time." } as const;
  for (const d of dates) {
    if (items.filter((i) => i.date === d).length > CUSTOMER_MULTI.maxPerDay) return { error: "Please book up to " + CUSTOMER_MULTI.maxPerDay + " visits per day." } as const;
  }
  const ctx = await loadCtx(db, dates[0], dates[dates.length - 1]);
  const step = ctx.settings.slot_step_min;
  if (items.some((i) => i.start_min % step !== 0)) return { error: "Please pick times on the half hour." } as const;
  const len = (i: MultiItem) => serviceById(i.service_id)!.minutes;
  const overlap = (a: MultiItem, b: MultiItem) => a.start_min < b.start_min + len(b) && b.start_min < a.start_min + len(a);
  // Process in time order so that when two of the customer's own visits overlap, the later one is flagged.
  const order = items.map((it, index) => ({ it, index })).sort((a, b) => a.it.date.localeCompare(b.it.date) || a.it.start_min - b.it.start_min || a.index - b.index);
  const conflicts: MultiConflict[] = [];
  const freeAt = (it: MultiItem, start: number, others: MultiItem[]) => {
    const cand = { ...it, start_min: start };
    return noticeOk(ctx, it.date, start) && !problem(ctx, it.date, start, start + len(it), { checkHours: true }) && !others.some((o) => overlap(cand, o));
  };
  order.forEach(({ it, index }, k) => {
    const earlier = order.slice(0, k).filter((o) => o.it.date === it.date).map((o) => o.it);
    const end = it.start_min + len(it);
    let kind: MultiConflict["kind"] | null = null;
    if (!noticeOk(ctx, it.date, it.start_min)) kind = dayDiff(ctx.now.date, it.date) > ctx.settings.max_days_ahead ? "far" : "soon";
    else {
      const why = problem(ctx, it.date, it.start_min, end, { checkHours: true });
      if (why) kind = why.startsWith("overlaps") ? "booked" : "unavailable";
      else if (earlier.some((o) => overlap(it, o))) kind = "yours";
    }
    if (!kind) return;
    const others = items.filter((o, oi) => oi !== index && o.date === it.date);
    const h = ctx.hours.find((x) => x.weekday === weekday(it.date));
    const open: number[] = [];
    if (h && h.enabled) for (let s = h.start_min; s + len(it) <= h.end_min; s += step) if (freeAt(it, s, others)) open.push(s);
    let suggestion: number | null = null;
    for (const s of open) {
      const d = Math.abs(s - it.start_min), best = suggestion === null ? Infinity : Math.abs(suggestion - it.start_min);
      if (d < best || (d === best && s > suggestion!)) suggestion = s; // ties go to the later time
    }
    conflicts.push({ index, date: it.date, service_id: it.service_id, start_min: it.start_min, kind, suggestion, open });
  });
  conflicts.sort((a, b) => a.index - b.index);
  const days = dates.length;
  const prices = items.map((i) => visitPrice(i.service_id, days));
  return { ok: true, items, conflicts, days, prices, total: prices.reduce((n, p) => n + p, 0), noticeHours: ctx.settings.min_notice_hours } as const;
}

/** Checks every visit a customer picked. Saves nothing. */
export async function checkMulti(db: Db, raw: unknown) {
  const p = await planMulti(db, raw);
  if ("error" in p) return { error: p.error } as const;
  return { ok: true, count: p.items.length, days: p.days, prices: p.prices, total: p.total, noticeHours: p.noticeHours, conflicts: p.conflicts } as const;
}

/** Books all of a customer's multi-day visits at once (auto-confirmed), or none of them if anything is no longer free. */
export async function createMulti(db: Db, raw: unknown, client: ClientInfo) {
  const p = await planMulti(db, raw);
  if ("error" in p) return { error: p.error } as const;
  if (p.conflicts.length) return { error: "Some times were just taken or are no longer available.", conflict: true, conflicts: p.conflicts, prices: p.prices, total: p.total, days: p.days, noticeHours: p.noticeHours } as const;
  const out = await insertVisits(db, p.items.map((i, n) => ({ date: i.date, service_id: i.service_id, start: i.start_min, end: i.start_min + serviceById(i.service_id)!.minutes, price: p.prices[n] })), client, "online");
  if ("error" in out) return { error: "Sorry, one of those times was just taken, so nothing was booked. Please check your times again.", conflict: true, conflicts: [] as MultiConflict[], prices: p.prices, total: p.total, days: p.days, noticeHours: p.noticeHours } as const;
  return out;
}

/** One combined email to the client (if they have an email) and one to Aaron for a whole group. */
export async function notifyGroup(db: Db, rows: Booking[], siteUrl: string) {
  const b = rows[0];
  const byDate = new Map<string, Booking[]>();
  for (const r of rows) byDate.set(r.date, [...(byDate.get(r.date) ?? []), r]);
  const lines = [...byDate.entries()].map(([date, list]) => fmtDate(date, { weekday: "short", month: "short", day: "numeric" }) + ": " + list.map((r) => fmtTime(r.start_min) + " (" + durationLabel(r.end_min - r.start_min) + ")").join(", "));
  const total = rows.reduce((n, r) => n + (r.price ?? normalPrice(r.service_id)), 0);
  const first = rows[0].date, last = rows[rows.length - 1].date;
  const range = first === last ? fmtDate(first, { month: "short", day: "numeric" }) : fmtDate(first, { month: "short", day: "numeric" }) + " to " + fmtDate(last, { month: "short", day: "numeric" });
  const kinds = [...new Set(rows.map((r) => {
    const s = serviceById(r.service_id);
    const charged = r.price ?? normalPrice(r.service_id);
    return (s?.name ?? r.service_id) + " - $" + charged + (s && charged !== normalPrice(r.service_id) ? " (normally " + s.price + ")" : "");
  }))];
  const days = new Set(rows.map((r) => r.date)).size;
  const rateLine = multidayApplies([...new Set(rows.map((r) => r.service_id))], days) ? MULTIDAY_RATE_TEXT : "";
  const aaron = process.env.CONTACT_TO_EMAIL ?? business.email;
  if (b.email) {
    const text = [
      "Hi " + b.client_name.split(" ")[0] + ",", "",
      "Your " + rows.length + " visits are confirmed for " + range + ":", "", ...lines, "",
      ...kinds, rateLine, "Total: $" + total, "",
      b.address ? "Location: " + b.address : "",
      "Need to change or cancel a visit? Call or text Aaron at 540-847-5327.",
      "Add to Calendar: " + icsUrl(siteUrl, b.token), "",
      "No payment is taken online. You'll pay Aaron in person.", "", "True North K9",
    ].filter((l, i, a) => l !== "" || a[i - 1] !== "").join("\n");
    await mail(db, "client-booked-group", b.email, "Your True North K9 visits are confirmed (" + range + ")", text, clientHtml(text, { ics: icsUrl(siteUrl, b.token) }));
  }
  await mail(db, "aaron-booked-group", aaron, (b.source === "online" ? "New online booking, " : "Booked ") + rows.length + " visits: " + b.client_name + " (" + range + ")", [
    rows.length + " visits " + (b.source === "online" ? "booked online by the client (auto-confirmed)." : "added.") , "", ...lines, "", ...kinds.map((k) => "Service: " + k), rateLine, "Total: $" + total, "",
    "Client: " + b.client_name, "Phone: " + b.phone, "Email: " + (b.email || "none"), "Dog: " + (b.dog_name || "-"),
    "Address/area: " + (b.address || "-"), "Notes: " + (b.notes || "-"), "", "Admin: " + siteUrl + "/admin",
  ].join("\n"));
}

// ---------- Cancel all upcoming bookings for one client (admin) ----------
/** Digits of a phone number, without a leading US "1". */
export const phoneDigits = (p: string | null | undefined) => { const d = String(p ?? "").replace(/\D/g, ""); return d.length === 11 && d.startsWith("1") ? d.slice(1) : d; };
const sameEmail = (a: string | null | undefined, b: string | null | undefined) => !!a && !!b && a.trim().toLowerCase() === b.trim().toLowerCase();

/** Upcoming = confirmed and not started yet (today's later bookings count; past ones never). */
export async function upcomingForClient(db: Db, ref: Booking) {
  const now = nowLocal();
  const rows = await db.all<Booking>("SELECT * FROM bookings WHERE status = 'confirmed' AND date >= ? ORDER BY date, start_min", now.date);
  const pd = phoneDigits(ref.phone);
  return rows
    .filter((r) => r.date > now.date || r.start_min > now.min)
    .filter((r) => sameEmail(r.email, ref.email) || (pd.length >= 7 && phoneDigits(r.phone) === pd));
}

/** Cancels exactly the listed bookings, all or nothing. Fails (nothing cancelled) if any of them changed in the meantime. */
export async function cancelMany(db: Db, ids: number[]) {
  const marks = ids.map(() => "?").join(",");
  const res = await db.run("UPDATE bookings SET status = 'cancelled' WHERE status = 'confirmed' AND id IN (" + marks + ") AND (SELECT COUNT(*) FROM bookings WHERE status = 'confirmed' AND id IN (" + marks + ")) = ?", ...ids, ...ids, ids.length);
  return res.changes;
}

/** One combined cancellation email to the client (if they have an email) and one to Aaron. */
export async function notifyCancelledMany(db: Db, rows: Booking[], siteUrl: string) {
  const b = rows[0];
  const line = (r: Booking) => "  - " + fmtDate(r.date, { weekday: "short", month: "short", day: "numeric" }) + " at " + fmtTime(r.start_min) + ": " + (serviceById(r.service_id)?.name ?? r.service_id) + (r.series_count > 1 ? " (week " + r.series_index + " of " + r.series_count + ")" : "");
  const aaron = process.env.CONTACT_TO_EMAIL ?? business.email;
  const n = rows.length;
  const clientEmail = (rows.find((r) => r.email && r.email.trim())?.email ?? "").trim();
  if (clientEmail) {
    await mail(db, "client-cancelled-many", clientEmail, "Your True North K9 bookings are cancelled (" + n + ")", [
      "Hi " + b.client_name.split(" ")[0] + ",", "",
      "These " + n + " bookings have been cancelled:", "", ...rows.map(line), "",
      "Want to book again? " + siteUrl + "/book", "", "Questions? Call or text Aaron at 540-847-5327.", "", "True North K9",
    ].join("\n"));
  }
  await mail(db, "aaron-cancelled-many", aaron, "Cancelled " + n + " bookings: " + b.client_name, [
    n + " upcoming bookings cancelled.", "", ...rows.map(line), "",
    "Client: " + b.client_name, "Phone: " + b.phone, "Email: " + (clientEmail || "none"), "", "Admin: " + siteUrl + "/admin",
  ].join("\n"));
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

async function mail(db: Db, kind: string, to: string, subject: string, text: string, html?: string) {
  const res = await sendEmail({ to, subject, text, html });
  // Dry-run log keeps the HTML too (after a marker) so local tests can check it.
  await logEmail(db, kind, to, subject, html && res.dryRun ? text + "\n[HTML]\n" + html : text, res.dryRun);
}

const htmlEsc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
/** HTML version of a plain-text client email, with an "Add to Calendar" button (and a Google Calendar link when there is one event). */
function clientHtml(text: string, cal: { ics: string; google?: string }) {
  // The plain "Add to Calendar: <link>" line is for the text version only; the HTML version has the button instead.
  text = text.split("\n").filter((l) => !l.startsWith("Add to Calendar: ")).join("\n");
  const body = htmlEsc(text).replace(/(https?:\/\/[^\s<]+)/g, '<a href="$1" style="color:#8a6a2f">$1</a>').replace(/\n/g, "<br>");
  const btn = '<a href="' + htmlEsc(cal.ics) + '" style="display:inline-block;background:#d4a94e;color:#0a0e1a;text-decoration:none;font-weight:600;font-size:16px;padding:14px 28px;border-radius:999px">Add to Calendar</a>';
  const g = cal.google ? '<p style="margin:12px 0 0;font-size:14px"><a href="' + htmlEsc(cal.google) + '" style="color:#8a6a2f">Google Calendar</a></p>' : "";
  return '<div style="font-family:-apple-system,Segoe UI,Helvetica,Arial,sans-serif;font-size:15px;line-height:1.5;color:#0a0e1a;max-width:560px"><div>' + body + '</div><p style="margin:22px 0 0">' + btn + "</p>" + g + "</div>";
}

export async function notify(db: Db, kind: "booked" | "cancelled" | "moved", rows: Booking[], siteUrl: string) {
  const b = rows[0];
  const { service, when } = describe(rows);
  const manage = siteUrl + "/book/manage/" + b.token;
  const aaron = process.env.CONTACT_TO_EMAIL ?? business.email;
  const verb = kind === "booked" ? "confirmed" : kind === "moved" ? "rescheduled" : "cancelled";
  if (b.email) {
    const text = [
      "Hi " + b.client_name.split(" ")[0] + ",", "",
      "Your booking is " + verb + ".", "",
      service.name + " (" + service.price + (service.weeks > 1 ? " total, " + durationLabel(service.minutes) + " each" : ", " + durationLabel(service.minutes)) + ")",
      when, "",
      b.address ? "Location: " + b.address : "",
      kind !== "cancelled" ? "Need to cancel or change the time? " + manage : "",
      kind === "booked" ? "Add to Calendar: " + icsUrl(siteUrl, b.token) : "",
      "", "No payment is taken online. You'll pay Aaron in person.",
      "Questions? Call or text Aaron at 540-847-5327.", "", "True North K9",
    ].filter((l, i, a) => l !== "" || a[i - 1] !== "").join("\n");
    await mail(db, "client-" + kind, b.email, "Your True North K9 booking is " + verb, text, kind === "booked" ? clientHtml(text, { ics: icsUrl(siteUrl, b.token), google: rows.length > 1 ? undefined : googleUrl(b) }) : undefined);
  }
  await mail(db, "aaron-" + kind, aaron, "Booking " + verb + ": " + service.name + " - " + b.client_name, [
    "Booking " + verb + ".", "", "Service: " + service.name + " (" + service.price + ")", "When: " + when, "",
    "Client: " + b.client_name, "Phone: " + b.phone, "Email: " + (b.email || "none"), "Dog: " + (b.dog_name || "-"), "Dog's age: " + (b.dog_age || "-"), "Breed / mix: " + (b.breed || "-"), "Health issues / food allergies: " + (b.health_notes || "-"),
    "Address/area: " + (b.address || "-"), "Notes: " + (b.notes || "-"), "", "Admin: " + siteUrl + "/admin",
  ].join("\n"));
}

/** Sends reminders for confirmed bookings starting within the next 24 hours. Run hourly (Cloudflare Cron Trigger).
 *  Visits that belong to a multi-day group get ONE reminder per day listing that day's visits, not one per visit. */
export async function sendDueReminders(db: Db, siteUrl: string) {
  const now = nowLocal();
  const rows = await db.all<Booking>("SELECT * FROM bookings WHERE status = 'confirmed' AND reminder_sent = 0 AND date BETWEEN ? AND ? ORDER BY date, start_min", now.date, addDays(now.date, 1));
  const away = (b: Booking) => dayDiff(now.date, b.date) * 1440 + b.start_min - now.min;
  let sent = 0;
  const doneGroups = new Set<string>();
  for (const b of rows) {
    if (away(b) <= 0 || away(b) > 24 * 60) continue;
    if (b.group_id) {
      const key = b.group_id + "|" + b.date;
      if (doneGroups.has(key)) continue;
      doneGroups.add(key);
      const day = rows.filter((r) => r.group_id === b.group_id && r.date === b.date);
      if (b.email) {
        await mail(db, "reminder-group", b.email, "Reminder: True North K9 visits " + fmtDate(b.date, { weekday: "long" }), [
          "Hi " + b.client_name.split(" ")[0] + ",", "",
          "A reminder of your visits on " + fmtDate(b.date) + ":", "",
          ...day.map((r) => "  - " + fmtTime(r.start_min) + " " + (serviceById(r.service_id)?.name ?? r.service_id)), "",
          b.address ? "Location: " + b.address : "", "", "Need to change a visit? Call or text Aaron at 540-847-5327.", "", "True North K9",
        ].filter((l, i, a) => l !== "" || a[i - 1] !== "").join("\n"));
      }
      for (const r of day) await db.run("UPDATE bookings SET reminder_sent = 1 WHERE id = ?", r.id);
      sent++;
      continue;
    }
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
