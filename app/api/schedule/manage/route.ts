import { NextResponse } from "next/server";
import { getDb } from "@/lib/schedule/db";
import { cancel, move, notify, seriesByToken } from "@/lib/schedule/core";
import { isDate } from "@/lib/schedule/time";
import { siteUrl } from "@/lib/schedule/auth";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const token = new URL(req.url).searchParams.get("token") ?? "";
  const rows = await seriesByToken(await getDb(), token);
  if (!rows.length) return NextResponse.json({ error: "Booking not found." }, { status: 404 });
  return NextResponse.json({ bookings: rows });
}

export async function POST(req: Request) {
  const b = await req.json().catch(() => ({}));
  const token = String(b.token ?? "");
  const db = await getDb();
  const rows = await seriesByToken(db, token);
  if (!rows.length) return NextResponse.json({ error: "Booking not found." }, { status: 404 });
  if (b.action === "cancel") {
    await cancel(db, { token });
    await notify(db, "cancelled", rows, siteUrl(req)).catch(() => {});
    return NextResponse.json({ ok: true });
  }
  if (b.action === "reschedule" && isDate(b.date) && Number.isInteger(b.start_min)) {
    const res = await move(db, { token }, b.date, b.start_min);
    if ("error" in res) return NextResponse.json({ error: res.error }, { status: res.conflict ? 409 : 400 });
    const updated = (await seriesByToken(db, token)).filter((r) => r.status === "confirmed");
    await notify(db, "moved", updated, siteUrl(req)).catch(() => {});
    return NextResponse.json({ ok: true, bookings: updated });
  }
  return NextResponse.json({ error: "Unknown action." }, { status: 400 });
}
