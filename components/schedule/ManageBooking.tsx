"use client";
import { useEffect, useState } from "react";
import { Card, goldBtn, ghostBtn, fmtDate, fmtTime } from "./ui";
import SlotPicker, { type Day } from "./SlotPicker";

type Row = { id: number; service_id: string; date: string; start_min: number; status: string; series_count: number; client_name: string; address: string | null };

export default function ManageBooking({ token, serviceName }: { token: string; serviceName: string }) {
  const [rows, setRows] = useState<Row[] | null>(null);
  const [mode, setMode] = useState<"view" | "move" | "cancelled" | "moved">("view");
  const [days, setDays] = useState<Day[] | null>(null);
  const [slot, setSlot] = useState<{ date: string; start: number } | null>(null);
  const [error, setError] = useState("");
  const load = async () => { const r = await fetch("/api/schedule/manage?token=" + token, { cache: "no-store" }); setRows(r.ok ? (await r.json()).bookings : []); };
  // eslint-disable-next-line react-hooks/set-state-in-effect, react-hooks/exhaustive-deps -- initial fetch
  useEffect(() => { load(); }, []);

  const active = (rows ?? []).filter((r) => r.status === "confirmed");
  async function post(body: object) {
    setError("");
    const r = await fetch("/api/schedule/manage", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ token, ...body }) });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) { setError(d.error ?? "Something went wrong."); return false; }
    await load(); return true;
  }
  if (rows === null) return <Card><p className="p-6 text-sm">Loading…</p></Card>;
  if (!rows.length) return <Card><p className="p-6 text-sm">We couldn&apos;t find that booking. Please call or text Aaron at 540-847-5327.</p></Card>;
  const weeks = active.length;
  return (
    <Card subtitle="Manage your booking">
      <div className="p-5">
        {error && <p className="mb-4 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">{error}</p>}
        <h3 className="text-xl font-semibold text-navy-900">{serviceName}</h3>
        <p className="mt-1 text-sm text-navy-900/65">For {rows[0].client_name}{rows[0].address ? " · " + rows[0].address : ""}</p>
        {mode === "cancelled" || !active.length ? (
          <p className="mt-5 rounded-xl bg-white p-4 text-sm text-navy-900">This booking is cancelled. Aaron has been notified. Want a new time? <a className="underline" href="/book">Book again</a>.</p>
        ) : mode === "move" ? (
          <div>
            <p className="mt-5 font-semibold text-navy-900">Pick a new time</p>
            {weeks > 1 && <p className="mt-1 text-sm text-navy-900/60">All {weeks} remaining sessions will move to the new weekly day and time.</p>}
            {days === null ? <p className="mt-4 text-sm">Loading open times…</p> : <SlotPicker days={days} weeks={weeks} value={slot} onChange={setSlot} />}
            <div className="mt-5 flex gap-3">
              <button className={ghostBtn} onClick={() => setMode("view")}>Back</button>
              <button className={goldBtn + " flex-1"} disabled={!slot} onClick={async () => { if (slot && (await post({ action: "reschedule", date: slot.date, start_min: slot.start }))) setMode("moved"); }}>Move my booking</button>
            </div>
          </div>
        ) : (
          <div>
            {mode === "moved" && <p className="mt-4 rounded-xl bg-gold-400/15 p-3 text-sm font-semibold text-navy-900">Done! Your booking has been moved. A new confirmation is on its way.</p>}
            <ul className="mt-5 divide-y divide-navy-900/10 rounded-2xl border border-navy-900/10 bg-white text-sm">
              {active.map((r, i) => <li key={r.id} className="flex justify-between px-4 py-3"><span>{weeks > 1 ? "Week " + (i + 1) + " · " : ""}{fmtDate(r.date, { weekday: "short", month: "short", day: "numeric" })}</span><span className="font-semibold">{fmtTime(r.start_min)}</span></li>)}
            </ul>
            <div className="mt-5 flex flex-col gap-3">
              <button className={goldBtn} onClick={async () => { setMode("move"); setSlot(null); setDays(null); const r = await fetch("/api/schedule/availability?token=" + token, { cache: "no-store" }); setDays((await r.json()).days ?? []); }}>Reschedule</button>
              <button className={ghostBtn} onClick={async () => { if (confirm("Cancel this booking" + (weeks > 1 ? " (all remaining sessions)" : "") + "?") && (await post({ action: "cancel" }))) setMode("cancelled"); }}>Cancel booking</button>
            </div>
          </div>
        )}
      </div>
    </Card>
  );
}
