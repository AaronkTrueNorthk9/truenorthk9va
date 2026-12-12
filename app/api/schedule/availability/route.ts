import { NextResponse } from "next/server";
import { getDb } from "@/lib/schedule/db";
import { availability, seriesByToken } from "@/lib/schedule/core";
import { serviceById } from "@/lib/schedule/services";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const u = new URL(req.url);
  const db = await getDb();
  const token = u.searchParams.get("token");
  let serviceId = u.searchParams.get("service") ?? "";
  let exclude = {};
  if (token) {
    const rows = await seriesByToken(db, token);
    if (!rows.length) return NextResponse.json({ error: "Not found" }, { status: 404 });
    serviceId = rows[0].service_id;
    exclude = { seriesId: rows[0].series_id };
  }
  const service = serviceById(serviceId);
  if (!service) return NextResponse.json({ error: "Unknown service" }, { status: 400 });
  // For reschedules of a course, offer slots for the remaining number of sessions.
  const days = await availability(db, service, exclude);
  return NextResponse.json({ service, days });
}
