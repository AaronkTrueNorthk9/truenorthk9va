// POST { action: "email-link" }  -> emails a one-time sign-in link to Aaron's address only
// POST { passcode }               -> hidden fallback, only if the ADMIN_PASSCODE secret is set
// POST { logout: true }           -> ends the session
import { NextResponse } from "next/server";
import { ADMIN_COOKIE, adminEmail, cookieOptions, createLoginToken, createSession, endSession, safeEqual, siteUrl } from "@/lib/schedule/auth";
import { getDb } from "@/lib/schedule/db";
import { logEmail } from "@/lib/schedule/core";
import { sendEmail } from "@/lib/email";

export async function POST(req: Request) {
  const b = await req.json().catch(() => ({}));
  if (b.logout) {
    await endSession();
    const r = NextResponse.json({ ok: true });
    r.cookies.delete(ADMIN_COOKIE);
    return r;
  }
  if (b.action === "email-link") {
    const token = await createLoginToken();
    if (!token) return NextResponse.json({ error: "Too many sign-in links requested. Please wait 15 minutes." }, { status: 429 });
    const link = siteUrl(req) + "/admin/verify?token=" + token;
    const subject = "Your True North K9 schedule sign-in link";
    const text = ["Tap this link to sign in to your True North K9 schedule:", "", link, "", "It works once and expires in 15 minutes.", "If you didn't ask for this, you can ignore this email."].join("\n");
    try {
      const res = await sendEmail({ to: adminEmail(), subject, text });
      await logEmail(await getDb(), "admin-login", adminEmail(), subject, text, res.dryRun);
    } catch (e) {
      console.error("Sign-in email failed", e);
      return NextResponse.json({ error: "The sign-in email couldn't be sent. Please try again later." }, { status: 502 });
    }
    return NextResponse.json({ ok: true });
  }
  if (typeof b.passcode === "string") {
    await new Promise((r) => setTimeout(r, 500)); // slow down guessing
    const secret = process.env.ADMIN_PASSCODE;
    if (!secret || secret.length < 6 || !safeEqual(b.passcode, secret)) return NextResponse.json({ error: "That didn't work." }, { status: 401 });
    const r = NextResponse.json({ ok: true });
    r.cookies.set(ADMIN_COOKIE, await createSession(), cookieOptions);
    return r;
  }
  return NextResponse.json({ error: "Unknown action." }, { status: 400 });
}
