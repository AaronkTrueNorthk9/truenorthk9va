// Redeems a one-time sign-in link (POST only, so email link scanners can't use it up).
import { NextResponse } from "next/server";
import { ADMIN_COOKIE, cookieOptions, redeemLoginToken } from "@/lib/schedule/auth";

export async function POST(req: Request) {
  const b = await req.json().catch(() => ({}));
  const session = await redeemLoginToken(String(b.token ?? ""));
  if (!session) return NextResponse.json({ error: "This sign-in link has expired or was already used. Please request a new one." }, { status: 401 });
  const r = NextResponse.json({ ok: true });
  r.cookies.set(ADMIN_COOKIE, session, cookieOptions);
  return r;
}
