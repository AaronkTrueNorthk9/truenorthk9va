"use client";
// Aaron's admin screen (preview). Passcode login, day/week/list views, hours, time off, manual bookings.
import { useCallback, useEffect, useState } from "react";
import { fieldClass, goldBtn, ghostBtn, fmtDate, fmtTime, addDays, durationLabel } from "./ui";

type Service = { id: string; name: string; price: string; minutes: number; weeks: number };
type Booking = { id: number; series_id: string; series_index: number; series_count: number; service_id: string; date: string; start_min: number; end_min: number; client_name: string; phone: string; email: string | null; dog_name: string | null; dog_age: string | null; breed: string | null; health_notes: string | null; address: string | null; notes: string | null; source: string; is_sample: number };
type Block = { id: number; date: string; all_day: number; start_min: number; end_min: number; note: string | null; is_sample: number };
type Hours = { weekday: number; enabled: number; start_min: number; end_min: number };
type Data = { today: string; bookings: Booking[]; blocks: Block[]; hours: Hours[]; settings: Record<string, number>; icsUrl: string | null };

const tabs = ["Day", "Week", "List", "Hours", "Time off", "+ Add"] as const;
type Tab = (typeof tabs)[number];
const timeOpts = Array.from({ length: 33 }, (_, i) => 300 + i * 30); // 5:00 AM .. 9:00 PM
const wdNames = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const digits = (p: string) => p.replace(/[^\d+]/g, "");

function TimeSelect({ value, onChange, label }: { value: number; onChange: (v: number) => void; label: string }) {
  return <label className="block text-sm font-semibold text-navy-900">{label}<select className={fieldClass} value={value} onChange={(e) => onChange(Number(e.target.value))}>{timeOpts.map((t) => <option key={t} value={t}>{fmtTime(t)}</option>)}</select></label>;
}

export default function AdminApp({ services, initialTab = "Day", initialDate, openBooking, showPasscode = false }: { services: Service[]; initialTab?: Tab; initialDate?: string; openBooking?: number; showPasscode?: boolean }) {
  const svc = (id: string) => services.find((s) => s.id === id);
  const [authed, setAuthed] = useState<boolean | null>(null);
  const [pass, setPass] = useState("");
  const [loginErr, setLoginErr] = useState("");
  const [linkSent, setLinkSent] = useState(false);
  const [sending, setSending] = useState(false);
  const [data, setData] = useState<Data | null>(null);
  const [tab, setTab] = useState<Tab>(initialTab);
  const [day, setDay] = useState<string>(initialDate ?? "");
  const [detail, setDetail] = useState<Booking | null>(null);
  const [msg, setMsg] = useState("");

  const load = useCallback(async () => {
    const t = new Date().toISOString().slice(0, 10);
    const r = await fetch("/api/admin/data?from=" + addDays(t, -14) + "&to=" + addDays(t, 120), { cache: "no-store" });
    if (r.status === 401) { setAuthed(false); return; }
    const d: Data = await r.json();
    setData(d); setAuthed(true);
    setDay((cur) => cur || d.today);
    if (openBooking) setDetail((cur) => cur ?? d.bookings.find((b) => b.id === openBooking) ?? null);
  }, [openBooking]);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- initial data fetch
  useEffect(() => { load(); }, [load]);

  async function act(body: object, ok?: string) {
    setMsg("");
    const r = await fetch("/api/admin/data", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) { setMsg("⚠️ " + (d.error ?? "Something went wrong.")); return false; }
    if (ok) setMsg("✓ " + ok);
    await load(); return true;
  }

  if (authed === null) return <p className="p-6 text-sm">Loading…</p>;
  if (!authed) return (
    <div className="mx-4 mt-10 max-w-sm rounded-3xl border border-navy-900/10 bg-cream-50 p-6 sm:mx-auto">
      <p className="font-serif italic text-gold-600">True North K9</p>
      <h1 className="mt-2 font-deco text-3xl text-navy-900">Schedule</h1>
      {linkSent ? (
        <div role="status" className="mt-5 rounded-2xl bg-gold-400/15 p-4 text-sm leading-relaxed text-navy-900">
          <p className="font-semibold">Check your email.</p>
          <p className="mt-1">We sent a sign-in link to your True North K9 email. Open it on this phone and tap Sign in. The link works once and expires in 15 minutes.</p>
          <button className="mt-3 text-sm font-semibold text-gold-600 underline" onClick={() => setLinkSent(false)}>Send another link</button>
        </div>
      ) : (
        <>
          <p className="mt-4 text-sm leading-relaxed text-navy-900/70">We&apos;ll email a one-time sign-in link to your True North K9 email address. You&apos;ll stay signed in on this phone for 30 days.</p>
          <button className={goldBtn + " mt-5 w-full"} disabled={sending} onClick={async () => {
            setSending(true); setLoginErr("");
            const r = await fetch("/api/admin/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "email-link" }) });
            setSending(false);
            if (r.ok) setLinkSent(true); else setLoginErr((await r.json().catch(() => ({}))).error ?? "Something went wrong.");
          }}>{sending ? "Sending…" : "Email me a sign-in link"}</button>
        </>
      )}
      {loginErr && <p className="mt-3 text-sm text-red-700" role="alert">{loginErr}</p>}
      {showPasscode && (
        <form className="mt-6 border-t border-navy-900/10 pt-4" onSubmit={async (e) => {
          e.preventDefault(); setLoginErr("");
          const r = await fetch("/api/admin/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ passcode: pass }) });
          if (r.ok) load(); else setLoginErr("That passcode didn't work.");
        }}>
          <label className="block text-sm font-semibold text-navy-900">Backup passcode<input className={fieldClass} type="password" autoComplete="current-password" value={pass} onChange={(e) => setPass(e.target.value)} /></label>
          <button className={ghostBtn + " mt-3 w-full"}>Sign in with passcode</button>
        </form>
      )}
    </div>
  );
  if (!data) return null;

  const byDate = (d: string) => data.bookings.filter((b) => b.date === d).sort((a, b) => a.start_min - b.start_min);
  const blocksOn = (d: string) => data.blocks.filter((b) => b.date === d);
  const hoursOn = (d: string) => data.hours.find((h) => h.weekday === new Date(d + "T12:00:00Z").getUTCDay());
  const label = (b: Booking) => (svc(b.service_id)?.name ?? b.service_id) + (b.series_count > 1 ? " · wk " + b.series_index + "/" + b.series_count : "");

  const bookingCard = (b: Booking, compact?: boolean) => (
    <button key={b.id} type="button" onClick={() => setDetail(b)} className={"block w-full rounded-xl border-l-4 border-gold-500 bg-white p-3 text-left shadow-sm " + (compact ? "py-2" : "")}>
      <span className="flex justify-between gap-2 text-sm font-semibold text-navy-900"><span>{fmtTime(b.start_min)}–{fmtTime(b.end_min)}</span>{b.is_sample ? <span className="rounded bg-navy-900/10 px-1.5 text-[10px] font-bold text-navy-900/60">SAMPLE</span> : null}</span>
      <span className="block text-sm text-navy-900">{b.client_name}{b.dog_name ? " · " + b.dog_name : ""}</span>
      <span className="block text-xs text-navy-900/60">{label(b)}{!compact && b.address ? " · " + b.address : ""}</span>
    </button>
  );

  const dayView = () => {
    const h = hoursOn(day); const top = 420, bottom = 1140, px = 1.1;
    return (
      <div>
        <div className="flex items-center justify-between">
          <button className={ghostBtn + " px-4"} onClick={() => setDay(addDays(day, -1))} aria-label="Previous day">‹</button>
          <div className="text-center"><p className="font-semibold text-navy-900">{fmtDate(day)}</p><p className="text-xs text-navy-900/60">{h?.enabled ? "Open " + fmtTime(h.start_min) + "–" + fmtTime(h.end_min) : "Closed"} · {byDate(day).length} bookings</p></div>
          <button className={ghostBtn + " px-4"} onClick={() => setDay(addDays(day, 1))} aria-label="Next day">›</button>
        </div>
        {day !== data.today && <button className="mt-2 w-full text-center text-xs font-semibold text-gold-600 underline" onClick={() => setDay(data.today)}>Jump to today</button>}
        <div className="relative mt-4 rounded-2xl border border-navy-900/10 bg-white" style={{ height: (bottom - top) * px + 16 }}>
          {Array.from({ length: 13 }, (_, i) => top + i * 60).map((m) => (
            <div key={m} className="absolute left-0 right-0 border-t border-navy-900/8" style={{ top: (m - top) * px + 8 }}><span className="absolute -top-2 left-2 bg-white px-1 text-[10px] text-navy-900/45">{fmtTime(m).replace(":00", "")}</span></div>
          ))}
          {blocksOn(day).map((bl) => {
            const s = bl.all_day ? top : Math.max(top, bl.start_min), e = bl.all_day ? bottom : Math.min(bottom, bl.end_min);
            return <div key={"bl" + bl.id} className="absolute left-14 right-2 rounded-lg bg-[repeating-linear-gradient(45deg,#e8e2d2,#e8e2d2_6px,#f2ecdd_6px,#f2ecdd_12px)] p-2 text-xs font-semibold text-navy-900/70" style={{ top: (s - top) * px + 8, height: (e - s) * px }}>Blocked{bl.note ? ": " + bl.note : ""}</div>;
          })}
          {byDate(day).map((b) => (
            <button key={b.id} onClick={() => setDetail(b)} className="absolute left-14 right-2 overflow-hidden rounded-lg border-l-4 border-gold-500 bg-gold-400/25 px-2 py-1 text-left" style={{ top: (b.start_min - top) * px + 8, height: Math.max(30, (b.end_min - b.start_min) * px - 2) }}>
              <span className="block truncate text-xs font-semibold text-navy-900">{fmtTime(b.start_min)} {b.client_name}</span>
              <span className="block truncate text-[11px] text-navy-900/70">{label(b)}</span>
            </button>
          ))}
        </div>
      </div>
    );
  };

  const weekView = () => {
    const start = addDays(day, -new Date(day + "T12:00:00Z").getUTCDay());
    return (
      <div>
        <div className="flex items-center justify-between">
          <button className={ghostBtn + " px-4"} onClick={() => setDay(addDays(day, -7))} aria-label="Previous week">‹</button>
          <p className="font-semibold text-navy-900">Week of {fmtDate(start, { month: "short", day: "numeric" })}</p>
          <button className={ghostBtn + " px-4"} onClick={() => setDay(addDays(day, 7))} aria-label="Next week">›</button>
        </div>
        <div className="mt-4 space-y-3">
          {Array.from({ length: 7 }, (_, i) => addDays(start, i)).map((d) => (
            <div key={d} className={"rounded-2xl border p-3 " + (d === data.today ? "border-gold-500 bg-gold-400/10" : "border-navy-900/10 bg-cream-50")}>
              <button className="flex w-full justify-between text-left" onClick={() => { setDay(d); setTab("Day"); }}>
                <span className="font-semibold text-navy-900">{fmtDate(d, { weekday: "short", month: "short", day: "numeric" })}{d === data.today ? " · Today" : ""}</span>
                <span className="text-xs text-navy-900/55">{byDate(d).length ? byDate(d).length + " booked" : "Free"}</span>
              </button>
              {blocksOn(d).map((bl) => <p key={bl.id} className="mt-2 rounded-lg bg-navy-900/8 px-3 py-1.5 text-xs text-navy-900/70">⛔ {bl.all_day ? "All day" : fmtTime(bl.start_min) + "–" + fmtTime(bl.end_min)}{bl.note ? " · " + bl.note : ""}</p>)}
              <div className="mt-2 space-y-2">{byDate(d).map((b) => bookingCard(b, true))}</div>
            </div>
          ))}
        </div>
      </div>
    );
  };

  const listView = () => {
    const upcoming = data.bookings.filter((b) => b.date >= data.today);
    const dates = [...new Set(upcoming.map((b) => b.date))].slice(0, 30);
    return <div className="space-y-5">{dates.map((d) => <div key={d}><p className="text-xs font-semibold uppercase tracking-widest text-gold-600">{fmtDate(d, { weekday: "short", month: "short", day: "numeric" })}</p><div className="mt-2 space-y-2">{byDate(d).map((b) => bookingCard(b))}</div></div>)}</div>;
  };

  return (
    <div className="mx-auto max-w-xl pb-16">
      <div className="sticky top-0 z-20 bg-navy-900 px-4 pb-3 pt-4 text-cream-50">
        <div className="flex items-center justify-between"><p className="font-deco text-xl">Schedule</p><button className="text-xs text-cream-50/70 underline" onClick={async () => { await fetch("/api/admin/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: '{"logout":true}' }); setAuthed(false); }}>Log out</button></div>
        <div className="-mx-1 mt-3 flex gap-1 overflow-x-auto px-1">
          {tabs.map((t) => <button key={t} onClick={() => { setTab(t); setMsg(""); }} className={"min-h-10 shrink-0 rounded-full px-4 text-sm font-semibold " + (t === tab ? "bg-gold-500 text-navy-950" : "bg-white/10 text-cream-50")}>{t}</button>)}
        </div>
      </div>
      <div className="px-4 pt-4">
        {data.bookings.some((b) => b.is_sample) && <p className="mb-4 rounded-xl bg-navy-900/8 px-3 py-2 text-xs text-navy-900/70">Preview: bookings marked SAMPLE are fake sample data.</p>}
        {msg && <p className="mb-4 rounded-xl bg-white px-3 py-2 text-sm text-navy-900" role="status">{msg}</p>}
        {tab === "Day" && dayView()}
        {tab === "Week" && weekView()}
        {tab === "List" && listView()}
        {tab === "Hours" && <HoursTab data={data} act={act} />}
        {tab === "Time off" && <BlockTab data={data} act={act} />}
        {tab === "+ Add" && <AddTab services={services} today={data.today} act={act} done={(d) => { setDay(d); setTab("Day"); }} />}
      </div>
      {detail && <Detail b={detail} svc={svc(detail.service_id)} close={() => setDetail(null)} act={act} />}
    </div>
  );
}

type Act = (body: object, ok?: string) => Promise<boolean>;

function Detail({ b, svc, close, act }: { b: Booking; svc?: Service; close: () => void; act: Act }) {
  const [moving, setMoving] = useState(false);
  const [date, setDate] = useState(b.date);
  const [start, setStart] = useState(b.start_min);
  const [notify, setNotify] = useState(true);
  const [override, setOverride] = useState(false);
  const row = (k: string, v: React.ReactNode) => <div className="flex justify-between gap-4 px-4 py-3 text-sm"><span className="shrink-0 text-navy-900/55">{k}</span><span className="text-right font-semibold text-navy-900">{v}</span></div>;
  return (
    <div className="fixed inset-0 z-50 flex items-end bg-navy-950/50" onClick={close}>
      <div className="max-h-[92vh] w-full overflow-y-auto rounded-t-3xl bg-cream-50 p-5" onClick={(e) => e.stopPropagation()} role="dialog" aria-label="Booking details">
        <div className="flex items-start justify-between gap-3">
          <div><p className="text-xs font-semibold uppercase tracking-widest text-gold-600">{b.is_sample ? "Sample booking" : b.source === "manual" ? "Added by you" : "Booked online"}</p><h2 className="mt-1 text-xl font-semibold text-navy-900">{b.client_name}</h2></div>
          <button onClick={close} className="min-h-10 rounded-full bg-white px-4 text-sm font-semibold">Close</button>
        </div>
        <div className="mt-4 grid grid-cols-3 gap-2">
          <a href={"tel:" + digits(b.phone)} className="flex min-h-14 flex-col items-center justify-center rounded-2xl bg-navy-900 text-xs font-semibold text-cream-50 no-underline"><span className="text-lg">📞</span>Call</a>
          <a href={"sms:" + digits(b.phone)} className="flex min-h-14 flex-col items-center justify-center rounded-2xl bg-navy-900 text-xs font-semibold text-cream-50 no-underline"><span className="text-lg">💬</span>Text</a>
          <a href={b.address ? "https://maps.apple.com/?q=" + encodeURIComponent(b.address) : "#"} className="flex min-h-14 flex-col items-center justify-center rounded-2xl bg-navy-900 text-xs font-semibold text-cream-50 no-underline"><span className="text-lg">📍</span>Map</a>
        </div>
        <div className="mt-4 divide-y divide-navy-900/10 rounded-2xl border border-navy-900/10 bg-white">
          {row("Service", (svc?.name ?? b.service_id) + (svc ? " · " + svc.price : ""))}
          {row("When", fmtDate(b.date, { weekday: "short", month: "short", day: "numeric" }) + ", " + fmtTime(b.start_min) + "–" + fmtTime(b.end_min))}
          {b.series_count > 1 && row("Course", "Week " + b.series_index + " of " + b.series_count)}
          {row("Dog", b.dog_name || "-")}
          {row("Dog's age", b.dog_age || "-")}
          {row("Breed / mix", b.breed || "-")}
          {row("Health / allergies", b.health_notes || "-")}
          {row("Where", b.address || "-")}
          {row("Phone", b.phone)}
          {row("Email", b.email ? <a href={"mailto:" + b.email}>{b.email}</a> : "-")}
          {row("Notes", b.notes || "-")}
        </div>
        {moving ? (
          <div className="mt-4 rounded-2xl border border-navy-900/10 bg-white p-4">
            <p className="font-semibold text-navy-900">Move this {b.series_count > 1 ? "session" : "booking"}</p>
            <label className="mt-3 block text-sm font-semibold text-navy-900">Date<input type="date" className={fieldClass} value={date} onChange={(e) => setDate(e.target.value)} /></label>
            <div className="mt-3"><TimeSelect label="Start time" value={start} onChange={setStart} /></div>
            <label className="mt-3 flex items-center gap-2 text-sm"><input type="checkbox" checked={notify} onChange={(e) => setNotify(e.target.checked)} className="size-5" />Email the client about the change</label>
            <label className="mt-2 flex items-center gap-2 text-sm"><input type="checkbox" checked={override} onChange={(e) => setOverride(e.target.checked)} className="size-5" />Allow even if it overlaps</label>
            <div className="mt-4 flex gap-3"><button className={ghostBtn} onClick={() => setMoving(false)}>Back</button><button className={goldBtn + " flex-1"} onClick={async () => { if (await act({ action: "move-booking", id: b.id, date, start_min: start, notifyClient: notify, override }, "Booking moved.")) close(); }}>Save new time</button></div>
          </div>
        ) : (
          <div className="mt-4 flex gap-3">
            <button className={goldBtn + " flex-1"} onClick={() => setMoving(true)}>Move</button>
            <button className={ghostBtn + " flex-1 text-red-700"} onClick={async () => { if (confirm("Cancel this booking? The client will get an email.") && (await act({ action: "cancel-booking", id: b.id, notifyClient: true }, "Booking cancelled."))) close(); }}>Cancel booking</button>
          </div>
        )}
      </div>
    </div>
  );
}

function HoursTab({ data, act }: { data: Data; act: Act }) {
  const [hours, setHours] = useState(data.hours.map((h) => ({ ...h, enabled: !!h.enabled })));
  const [s, setS] = useState({ buffer_min: data.settings.buffer_min, min_notice_hours: data.settings.min_notice_hours, max_days_ahead: data.settings.max_days_ahead });
  const upd = (i: number, k: string, v: unknown) => setHours(hours.map((h, j) => (j === i ? { ...h, [k]: v } : h)));
  return (
    <div>
      <h2 className="text-xl font-semibold text-navy-900">Weekly hours</h2>
      <p className="mt-1 text-sm text-navy-900/60">Clients can only book inside these hours.</p>
      <div className="mt-4 space-y-2">
        {hours.map((h, i) => (
          <div key={h.weekday} className="rounded-2xl border border-navy-900/10 bg-white p-3">
            <label className="flex items-center justify-between text-sm font-semibold text-navy-900">{wdNames[h.weekday]}<span className="flex items-center gap-2 text-xs font-normal">{h.enabled ? "Open" : "Closed"}<input type="checkbox" className="size-5 accent-[var(--color-gold-500)]" checked={h.enabled} onChange={(e) => upd(i, "enabled", e.target.checked)} /></span></label>
            {h.enabled && <div className="mt-1 grid grid-cols-2 gap-2"><TimeSelect label="From" value={h.start_min} onChange={(v) => upd(i, "start_min", v)} /><TimeSelect label="To" value={h.end_min} onChange={(v) => upd(i, "end_min", v)} /></div>}
          </div>
        ))}
      </div>
      <h2 className="mt-8 text-xl font-semibold text-navy-900">Booking rules</h2>
      <div className="mt-3 grid grid-cols-1 gap-3">
        <label className="text-sm font-semibold text-navy-900">Travel time between appointments (minutes)<input type="number" min={0} step={5} className={fieldClass} value={s.buffer_min} onChange={(e) => setS({ ...s, buffer_min: Number(e.target.value) })} /></label>
        <label className="text-sm font-semibold text-navy-900">Minimum notice (hours)<input type="number" min={0} className={fieldClass} value={s.min_notice_hours} onChange={(e) => setS({ ...s, min_notice_hours: Number(e.target.value) })} /></label>
        <label className="text-sm font-semibold text-navy-900">Book up to (days ahead)<input type="number" min={1} className={fieldClass} value={s.max_days_ahead} onChange={(e) => setS({ ...s, max_days_ahead: Number(e.target.value) })} /></label>
      </div>
      <button className={goldBtn + " mt-5 w-full"} onClick={() => act({ action: "save-hours", hours, settings: s }, "Hours and rules saved.")}>Save</button>
      <div className="mt-8 rounded-2xl border border-navy-900/10 bg-white p-4">
        <p className="font-semibold text-navy-900">See bookings in your iPhone Calendar</p>
        <p className="mt-1 text-sm text-navy-900/65">Tap below on your iPhone and choose Subscribe. New bookings show up automatically.</p>
        {data.icsUrl ? <a className={goldBtn + " mt-3 flex items-center justify-center no-underline"} href={data.icsUrl.replace(/^https?:/, "webcal:")}>Add to iPhone Calendar</a> : <p className="mt-3 text-sm text-navy-900/60">Calendar feed isn&apos;t set up yet.</p>}
      </div>
    </div>
  );
}

function BlockTab({ data, act }: { data: Data; act: Act }) {
  const [b, setB] = useState({ date: addDays(data.today, 1), all_day: true, start_min: 720, end_min: 840, days: 1, note: "" });
  return (
    <div>
      <h2 className="text-xl font-semibold text-navy-900">Block time off</h2>
      <p className="mt-1 text-sm text-navy-900/60">Clients won&apos;t see any times you block.</p>
      <div className="mt-4 space-y-3 rounded-2xl border border-navy-900/10 bg-white p-4">
        <label className="block text-sm font-semibold text-navy-900">Date<input type="date" className={fieldClass} value={b.date} onChange={(e) => setB({ ...b, date: e.target.value })} /></label>
        <div className="flex gap-2">{[["All day", true], ["Part of the day", false]].map(([l, v]) => <button key={String(l)} onClick={() => setB({ ...b, all_day: v as boolean })} className={"min-h-11 flex-1 rounded-full border text-sm font-semibold " + (b.all_day === v ? "border-gold-500 bg-gold-500 text-navy-950" : "border-navy-900/15 bg-white")}>{l as string}</button>)}</div>
        {b.all_day
          ? <label className="block text-sm font-semibold text-navy-900">How many days?<input type="number" min={1} max={60} className={fieldClass} value={b.days} onChange={(e) => setB({ ...b, days: Number(e.target.value) })} /></label>
          : <div className="grid grid-cols-2 gap-2"><TimeSelect label="From" value={b.start_min} onChange={(v) => setB({ ...b, start_min: v })} /><TimeSelect label="To" value={b.end_min} onChange={(v) => setB({ ...b, end_min: v })} /></div>}
        <label className="block text-sm font-semibold text-navy-900">Note (only you see it)<input className={fieldClass} placeholder="Vet appointment, vacation…" value={b.note} onChange={(e) => setB({ ...b, note: e.target.value })} /></label>
        <button className={goldBtn + " w-full"} onClick={() => act({ action: "add-block", ...b }, "Time blocked.")}>Block this time</button>
      </div>
      <h3 className="mt-6 font-semibold text-navy-900">Upcoming blocked time</h3>
      <ul className="mt-2 space-y-2">
        {data.blocks.map((bl) => (
          <li key={bl.id} className="flex items-center justify-between gap-3 rounded-xl bg-white px-4 py-3 text-sm">
            <span><span className="font-semibold">{fmtDate(bl.date, { weekday: "short", month: "short", day: "numeric" })}</span> · {bl.all_day ? "All day" : fmtTime(bl.start_min) + "–" + fmtTime(bl.end_min)}{bl.note ? <span className="block text-xs text-navy-900/60">{bl.note}</span> : null}</span>
            <button className="min-h-10 rounded-full border border-navy-900/15 px-3 text-xs font-semibold" onClick={() => act({ action: "delete-block", id: bl.id }, "Block removed.")}>Remove</button>
          </li>
        ))}
        {!data.blocks.length && <li className="text-sm text-navy-900/60">Nothing blocked.</li>}
      </ul>
    </div>
  );
}

function AddTab({ services, today, act, done }: { services: Service[]; today: string; act: Act; done: (d: string) => void }) {
  const [f, setF] = useState({ service_id: services[1]?.id ?? services[0].id, date: addDays(today, 1), start_min: 600, client_name: "", phone: "", email: "", dog_name: "", address: "", notes: "" });
  const [notify, setNotify] = useState(false);
  const [override, setOverride] = useState(false);
  const s = services.find((x) => x.id === f.service_id)!;
  const set = (k: string) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value });
  return (
    <div>
      <h2 className="text-xl font-semibold text-navy-900">Add a booking</h2>
      <p className="mt-1 text-sm text-navy-900/60">For clients who call or text you.</p>
      <div className="mt-4 space-y-3 rounded-2xl border border-navy-900/10 bg-white p-4">
        <label className="block text-sm font-semibold text-navy-900">Service<select className={fieldClass} value={f.service_id} onChange={set("service_id")}>{services.map((x) => <option key={x.id} value={x.id}>{x.name} · {x.price}</option>)}</select></label>
        {s.weeks > 1 && <p className="text-xs text-navy-900/60">Books {s.weeks} weekly sessions at the same time.</p>}
        <div className="grid grid-cols-2 gap-2"><label className="block text-sm font-semibold text-navy-900">Date<input type="date" className={fieldClass} value={f.date} onChange={set("date")} /></label><TimeSelect label="Time" value={f.start_min} onChange={(v) => setF({ ...f, start_min: v })} /></div>
        <p className="text-xs text-navy-900/55">{durationLabel(s.minutes)} · ends {fmtTime(f.start_min + s.minutes)}</p>
        <label className="block text-sm font-semibold text-navy-900">Client name<input className={fieldClass} value={f.client_name} onChange={set("client_name")} /></label>
        <label className="block text-sm font-semibold text-navy-900">Phone<input type="tel" className={fieldClass} value={f.phone} onChange={set("phone")} /></label>
        <label className="block text-sm font-semibold text-navy-900">Email (optional)<input type="email" className={fieldClass} value={f.email} onChange={set("email")} /></label>
        <label className="block text-sm font-semibold text-navy-900">Dog&apos;s name<input className={fieldClass} value={f.dog_name} onChange={set("dog_name")} /></label>
        <label className="block text-sm font-semibold text-navy-900">Address or meeting spot<input className={fieldClass} value={f.address} onChange={set("address")} /></label>
        <label className="block text-sm font-semibold text-navy-900">Notes<textarea rows={2} className={fieldClass} value={f.notes} onChange={set("notes")} /></label>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="size-5" checked={notify} onChange={(e) => setNotify(e.target.checked)} />Email the client a confirmation</label>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="size-5" checked={override} onChange={(e) => setOverride(e.target.checked)} />Allow even if it overlaps</label>
        <button className={goldBtn + " w-full"} disabled={!f.client_name.trim() || !f.phone.trim()} onClick={async () => { if (await act({ action: "add-booking", booking: f, notifyClient: notify, override }, "Booking added.")) done(f.date); }}>Add booking</button>
      </div>
    </div>
  );
}
