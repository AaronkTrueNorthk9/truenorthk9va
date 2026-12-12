// Admin sign-in for Aaron.
// Normal path: /admin -> "Email me a sign-in link" -> one-time link (15 min, single use) -> 30-day session cookie.
// Hidden fallback for when email is down: ADMIN_PASSCODE secret (only works if that secret is set).
import { cookies } from "next/headers";
import { getDb } from "./db";
import { business } from "@/lib/content";

export const ADMIN_COOKIE = "tnk9_admin";
export const LINK_TTL_MS = 15 * 60 * 1000;
export const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000;
export const adminEmail = () => process.env.ADMIN_EMAIL ?? business.email; // aaron@truenorthk9va.com

export async function sha256(s: string) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
  return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, "0")).join("");
}
export function randomToken() {
  const b = crypto.getRandomValues(new Uint8Array(32));
  return Array.from(b).map((x) => x.toString(16).padStart(2, "0")).join("");
}
export function safeEqual(a: string, b: string) {
  if (a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}

/** Creates a one-time sign-in token. Returns null when too many were requested recently. */
export async function createLoginToken() {
  const db = await getDb();
  const now = Date.now();
  await db.run("DELETE FROM admin_login_tokens WHERE expires_at < ?", now - 24 * 3600 * 1000);
  const recent = (await db.first<{ n: number }>("SELECT COUNT(*) AS n FROM admin_login_tokens WHERE created_at > ?", now - LINK_TTL_MS))?.n ?? 0;
  if (recent >= 5) return null;
  const token = randomToken();
  await db.run("INSERT INTO admin_login_tokens (token_hash, expires_at, created_at) VALUES (?, ?, ?)", await sha256(token), now + LINK_TTL_MS, now);
  return token;
}

/** Uses a sign-in token (once). Returns a new session id, or null if the link is invalid, used or expired. */
export async function redeemLoginToken(token: string) {
  if (!/^[0-9a-f]{64}$/.test(token)) return null;
  const db = await getDb();
  const now = Date.now();
  const res = await db.run("UPDATE admin_login_tokens SET used_at = ? WHERE token_hash = ? AND used_at IS NULL AND expires_at > ?", now, await sha256(token), now);
  if (res.changes !== 1) return null;
  return createSession();
}

export async function createSession() {
  const db = await getDb();
  const now = Date.now();
  await db.run("DELETE FROM admin_sessions WHERE expires_at < ?", now);
  const session = randomToken();
  await db.run("INSERT INTO admin_sessions (session_hash, expires_at, created_at) VALUES (?, ?, ?)", await sha256(session), now + SESSION_TTL_MS, now);
  return session;
}

export async function endSession() {
  const c = (await cookies()).get(ADMIN_COOKIE)?.value;
  if (c) await (await getDb()).run("DELETE FROM admin_sessions WHERE session_hash = ?", await sha256(c));
}

export async function isAdmin() {
  const c = (await cookies()).get(ADMIN_COOKIE)?.value;
  if (!c || !/^[0-9a-f]{64}$/.test(c)) return false;
  const row = await (await getDb()).first("SELECT 1 AS ok FROM admin_sessions WHERE session_hash = ? AND expires_at > ?", await sha256(c), Date.now());
  return !!row;
}

export const cookieOptions = { httpOnly: true, sameSite: "lax" as const, secure: process.env.NODE_ENV === "production", path: "/", maxAge: SESSION_TTL_MS / 1000 };

/** iPhone calendar feed key. Live it must be set as the ICS_FEED_KEY secret. */
export function icsKey() {
  return process.env.ICS_FEED_KEY ?? (process.env.NODE_ENV !== "production" ? "local-dev-feed-key" : null);
}
export function siteUrl(req: Request) {
  return process.env.SITE_URL ?? new URL(req.url).origin;
}
