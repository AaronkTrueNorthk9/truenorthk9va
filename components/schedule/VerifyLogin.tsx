"use client";
import { useState } from "react";
import { goldBtn } from "./ui";

export default function VerifyLogin({ token }: { token: string }) {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  return (
    <div className="mx-4 mt-10 max-w-sm rounded-3xl border border-navy-900/10 bg-cream-50 p-6 sm:mx-auto">
      <p className="font-serif italic text-gold-600">True North K9</p>
      <h1 className="mt-2 font-deco text-3xl text-navy-900">Schedule</h1>
      <p className="mt-4 text-sm text-navy-900/70">Tap below to finish signing in on this phone.</p>
      {error && <p className="mt-4 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">{error} <a className="underline" href="/admin">Back to sign in</a></p>}
      <button className={goldBtn + " mt-5 w-full"} disabled={busy || !token} onClick={async () => {
        setBusy(true); setError("");
        const r = await fetch("/api/admin/verify", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ token }) });
        if (r.ok) { window.location.href = "/admin"; return; }
        setError((await r.json().catch(() => ({}))).error ?? "Sign-in failed."); setBusy(false);
      }}>{busy ? "Signing in…" : "Sign in"}</button>
    </div>
  );
}
