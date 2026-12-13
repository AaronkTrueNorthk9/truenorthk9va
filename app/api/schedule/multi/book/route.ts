// Customer multi-day dog sitting: books every visit at once (auto-confirmed) or none. One combined email each to the client and Aaron.
import { NextResponse } from "next/server";
import { getDb } from "@/lib/schedule/db";
import { createMulti, notifyGroup } from "@/lib/schedule/core";
import { siteUrl } from "@/lib/schedule/auth";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const b = await req.json().catch(() => ({}));
  const str = (k: string, max = 300) => String(b[k] ?? "").trim().slice(0, max);
  const client = {
    client_name: str("client_name", 100), phone: str("phone", 40), email: str("email", 200),
    dog_name: str("dog_name", 100), dog_age: str("dog_age", 60), breed: str("breed", 100), health_notes: str("health_notes", 1000), address: str("address"), notes: str("notes", 1500),
  };
  if (!client.client_name || !client.phone || !/^\S+@\S+\.\S+$/.test(client.email)) {
    return NextResponse.json({ error: "Please fill in your name, phone and a valid email." }, { status: 400 });
  }
  const db = await getDb();
  const res = await createMulti(db, b.items, client);
  if ("error" in res) {
    const { error, ...rest } = res as { error: string } & Record<string, unknown>;
    return NextResponse.json({ error, ...rest }, { status: "conflict" in res ? 409 : 400 });
  }
  await notifyGroup(db, res.bookings, siteUrl(req)).catch((e) => console.error("notify failed", e));
  return NextResponse.json({ ok: true, token: res.bookings[0]?.token, count: res.bookings.length, total: res.bookings.reduce((n, x) => n + (x.price ?? 0), 0) });
}
