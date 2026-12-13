import { NextResponse } from "next/server";
import { getDb } from "@/lib/schedule/db";
import { createBooking, notify } from "@/lib/schedule/core";
import { isDate } from "@/lib/schedule/time";
import { siteUrl } from "@/lib/schedule/auth";
import { googleUrl } from "@/lib/schedule/ics";

export async function POST(req: Request) {
  const b = await req.json().catch(() => ({}));
  const str = (k: string, max = 300) => String(b[k] ?? "").trim().slice(0, max);
  const input = {
    service_id: str("service_id"), date: str("date"), start_min: Number(b.start_min),
    client_name: str("client_name", 100), phone: str("phone", 40), email: str("email", 200),
    dog_name: str("dog_name", 100), dog_age: str("dog_age", 60), breed: str("breed", 100), health_notes: str("health_notes", 1000), address: str("address"), notes: str("notes", 1500),
  };
  if (!isDate(input.date) || !Number.isInteger(input.start_min) || !input.client_name || !input.phone || !/^\S+@\S+\.\S+$/.test(input.email)) {
    return NextResponse.json({ error: "Please fill in your name, phone and a valid email." }, { status: 400 });
  }
  const db = await getDb();
  const res = await createBooking(db, input);
  if ("error" in res) return NextResponse.json({ error: res.error }, { status: res.conflict ? 409 : 400 });
  await notify(db, "booked", res.bookings, siteUrl(req)).catch((e) => console.error("notify failed", e));
  return NextResponse.json({ ok: true, token: res.token, google: res.bookings.length === 1 ? googleUrl(res.bookings[0]) : null, bookings: res.bookings.map((b) => ({ ...b, token: undefined })) });
}
