// Admin API: bookings, hours, settings, blocks. Requires the admin cookie.
import { NextResponse } from "next/server";
import { getDb } from "@/lib/schedule/db";
import { cancel, cancelMany, notifyCancelledMany, upcomingForClient, checkGroup, createBooking, createGroup, getHours, getSettings, move, notify, notifyGroup, type Booking } from "@/lib/schedule/core";
import { isAdmin, icsKey, siteUrl } from "@/lib/schedule/auth";
import { addDays, isDate, nowLocal } from "@/lib/schedule/time";

export const dynamic = "force-dynamic";
const deny = () => NextResponse.json({ error: "Please log in." }, { status: 401 });

export async function GET(req: Request) {
  if (!(await isAdmin())) return deny();
  const u = new URL(req.url);
  const today = nowLocal().date;
  const from = isDate(u.searchParams.get("from")) ? u.searchParams.get("from")! : today;
  const to = isDate(u.searchParams.get("to")) ? u.searchParams.get("to")! : addDays(from, 60);
  const db = await getDb();
  const [bookings, blocks, hours, settings] = await Promise.all([
    db.all<Booking>("SELECT * FROM bookings WHERE date BETWEEN ? AND ? AND status = 'confirmed' ORDER BY date, start_min", from, to),
    u.searchParams.get("blocks") === "range"
      ? db.all("SELECT * FROM blocks WHERE date BETWEEN ? AND ? ORDER BY date, start_min", from, to)
      : db.all("SELECT * FROM blocks WHERE date >= ? ORDER BY date, start_min", today),
    getHours(db), getSettings(db),
  ]);
  return NextResponse.json({ today, bookings, blocks, hours, settings, icsUrl: icsKey() ? siteUrl(req) + "/api/admin/calendar?key=" + icsKey() : null });
}

export async function POST(req: Request) {
  if (!(await isAdmin())) return deny();
  const b = await req.json().catch(() => ({}));
  const db = await getDb();
  switch (b.action) {
    case "add-booking": {
      const res = await createBooking(db, b.booking, { manual: true, override: !!b.override });
      if ("error" in res) return NextResponse.json({ error: res.error }, { status: 409 });
      if (b.notifyClient) await notify(db, "booked", res.bookings, siteUrl(req)).catch(() => {});
      return NextResponse.json({ ok: true });
    }
    case "check-repeat": {
      const res = await checkGroup(db, b.repeat);
      if ("error" in res) return NextResponse.json({ error: res.error }, { status: 400 });
      return NextResponse.json(res);
    }
    case "add-repeat": {
      const res = await createGroup(db, b.repeat, { override: !!b.override });
      if ("error" in res) return NextResponse.json({ error: res.error, conflicts: "conflicts" in res ? res.conflicts : undefined }, { status: "conflict" in res ? 409 : 400 });
      if (b.notifyClient) await notifyGroup(db, res.bookings, siteUrl(req)).catch(() => {});
      return NextResponse.json({ ok: true, count: res.bookings.length });
    }
    case "cancel-booking": {
      const row = await db.first<Booking>("SELECT * FROM bookings WHERE id = ?", b.id);
      if (!row) return NextResponse.json({ error: "Not found" }, { status: 404 });
      await cancel(db, { id: row.id });
      if (b.notifyClient) await notify(db, "cancelled", [row], siteUrl(req)).catch(() => {});
      return NextResponse.json({ ok: true });
    }
    case "client-upcoming": {
      const row = await db.first<Booking>("SELECT * FROM bookings WHERE id = ?", b.id);
      if (!row) return NextResponse.json({ error: "Not found" }, { status: 404 });
      const rows = await upcomingForClient(db, row);
      return NextResponse.json({ bookings: rows.map((r) => ({ id: r.id, date: r.date, start_min: r.start_min, end_min: r.end_min, service_id: r.service_id, series_index: r.series_index, series_count: r.series_count, client_name: r.client_name })) });
    }
    case "cancel-client-upcoming": {
      const row = await db.first<Booking>("SELECT * FROM bookings WHERE id = ?", b.id);
      if (!row) return NextResponse.json({ error: "Not found" }, { status: 404 });
      const ids = Array.isArray(b.ids) ? b.ids.filter((x: unknown) => Number.isInteger(x)) as number[] : [];
      if (!ids.length) return NextResponse.json({ error: "Nothing to cancel." }, { status: 400 });
      const upcoming = await upcomingForClient(db, row);
      const chosen = upcoming.filter((r) => ids.includes(r.id));
      if (chosen.length !== ids.length) return NextResponse.json({ error: "This client's bookings changed since you opened this. Nothing was cancelled. Please close and try again." }, { status: 409 });
      const changed = await cancelMany(db, ids);
      if (changed !== ids.length) return NextResponse.json({ error: "Something changed, so nothing was cancelled. Please try again." }, { status: 409 });
      if (b.notifyClient) await notifyCancelledMany(db, chosen, siteUrl(req)).catch(() => {});
      return NextResponse.json({ ok: true, count: ids.length });
    }
    case "move-booking": {
      if (!isDate(b.date) || !Number.isInteger(b.start_min)) return NextResponse.json({ error: "Pick a date and time." }, { status: 400 });
      const res = await move(db, { id: b.id }, b.date, b.start_min, { manual: true, override: !!b.override });
      if ("error" in res) return NextResponse.json({ error: res.error }, { status: 409 });
      const row = await db.first<Booking>("SELECT * FROM bookings WHERE id = ?", b.id);
      if (b.notifyClient && row) await notify(db, "moved", [row], siteUrl(req)).catch(() => {});
      return NextResponse.json({ ok: true });
    }
    case "save-hours": {
      for (const h of b.hours as { weekday: number; enabled: boolean; start_min: number; end_min: number }[]) {
        if (h.end_min <= h.start_min) return NextResponse.json({ error: "End time must be after start time." }, { status: 400 });
        await db.run("UPDATE weekly_hours SET enabled = ?, start_min = ?, end_min = ? WHERE weekday = ?", h.enabled ? 1 : 0, h.start_min, h.end_min, h.weekday);
      }
      for (const k of ["buffer_min", "min_notice_hours", "max_days_ahead"]) {
        const v = Number(b.settings?.[k]);
        if (Number.isFinite(v) && v >= 0) await db.run("INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value", k, String(v));
      }
      return NextResponse.json({ ok: true });
    }
    case "add-block": {
      if (!isDate(b.date)) return NextResponse.json({ error: "Pick a date." }, { status: 400 });
      const allDay = !!b.all_day;
      if (!allDay && !(b.end_min > b.start_min)) return NextResponse.json({ error: "End must be after start." }, { status: 400 });
      const days = Math.max(1, Math.min(60, Number(b.days) || 1));
      for (let i = 0; i < days; i++) {
        await db.run("INSERT INTO blocks (date, all_day, start_min, end_min, note) VALUES (?,?,?,?,?)", addDays(b.date, i), allDay ? 1 : 0, allDay ? 0 : b.start_min, allDay ? 1440 : b.end_min, String(b.note ?? "").slice(0, 200) || null);
      }
      return NextResponse.json({ ok: true });
    }
    case "delete-block":
      await db.run("DELETE FROM blocks WHERE id = ?", b.id);
      return NextResponse.json({ ok: true });
  }
  return NextResponse.json({ error: "Unknown action." }, { status: 400 });
}
