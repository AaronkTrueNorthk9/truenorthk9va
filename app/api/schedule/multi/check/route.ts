// Customer multi-day dog sitting: checks every visit and suggests the nearest open time for any that clash. Saves nothing.
import { NextResponse } from "next/server";
import { getDb } from "@/lib/schedule/db";
import { checkMulti } from "@/lib/schedule/core";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const b = await req.json().catch(() => ({}));
  const res = await checkMulti(await getDb(), b.items);
  if ("error" in res) return NextResponse.json({ error: res.error }, { status: 400 });
  return NextResponse.json(res);
}
