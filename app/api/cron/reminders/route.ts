// Sends 24-hour reminders. Called every hour by the Worker's scheduled() handler (custom-worker.ts,
// cron "0 * * * *" in wrangler.jsonc). Protected by the CRON_SECRET secret.
import { NextResponse } from "next/server";
import { getDb } from "@/lib/schedule/db";
import { sendDueReminders } from "@/lib/schedule/core";
import { safeEqual, siteUrl } from "@/lib/schedule/auth";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret) return NextResponse.json({ error: "CRON_SECRET is not set." }, { status: 503 });
  if (!safeEqual(req.headers.get("authorization") ?? "", "Bearer " + secret)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const sent = await sendDueReminders(await getDb(), siteUrl(req));
  return NextResponse.json({ ok: true, sent });
}
