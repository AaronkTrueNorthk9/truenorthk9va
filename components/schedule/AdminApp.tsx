"use client";
// Aaron's admin screen (preview). Passcode login, day/week/list views, hours, time off, manual bookings.
import { useCallback, useEffect, useState } from "react";
import { visitPrice, normalPrice, multidayApplies, MULTIDAY_RATE_TEXT } from "@/lib/schedule/pricing";
import { fieldClass, goldBtn, ghostBtn, fmtDate, fmtTime, addDays, durationLabel } from "./ui";

type Service = { id: string; name: string; price: string; minutes: number; weeks: number };
type Booking = { id: number; series_id: string; series_index: number; series_count: number; service_id: string; date: string; start_min: number; end_min: number; client_name: string; phone: string; email: string | null; dog_name: string | null; dog_age: string | null; breed: string | null; health_notes: string | null; address: string | null; notes: string | null; source: string; is_sample: number; group_id?: string | null; price?: number | null };
type Block = { id: number; date: string; all_day: number; start_min: number; end_min: number; note: string | null; is_sample: number };
type Hours = { weekday: number; enabled: number; start_min: number; end_min: number };
type Data = { today: string; bookings: Booking[]; blocks: Block[]; hours: Hours[]; settings: Record<string, number>; icsUrl: string | null };

const tabs = ["Day", "Week", "Month", "List", "Hours", "Time off", "+ Add"] as const;
type Tab = (typeof tabs)[number];
const timeOpts = Array.from({ length: 33 }, (_, i) => 300 + i * 30); // 5:00 AM .. 9:00 PM
const wdNames = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const digits = (p: string) => p.replace(/[^\d+]/g, "");
const wdOf = (d: string) => new Date(d + "T12:00:00Z").getUTCDay();
/** The calendar weeks (Sunday to Saturday) covering the month that contains d. */
function monthGrid(d: string) {
  const first = d.slice(0, 8) + "01";
  const start = addDays(first, -wdOf(first));
  const [y, m] = d.split("-").map(Number);
  const last = new Date(Date.UTC(y, m, 0)).toISOString().slice(0, 10);
  const end = addDays(last, 6 - wdOf(last));
  const out: string[] = [];
  for (let x = start; x <= end; x = addDays(x, 1)) out.push(x);
  return out;
}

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
  const [mData, setMData] = useState<{ key: string; bookings: Booking[]; blocks: Block[] } | null>(null);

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
  // Month view loads only the weeks shown for that month (one small request), including past time off.
  const mKey = tab === "Month" && day ? monthGrid(day)[0] + "|" + monthGrid(day).at(-1) : "";
  const loadMonth = useCallback(async () => {
    if (!mKey) return;
    const [from, to] = mKey.split("|");
    const r = await fetch("/api/admin/data?blocks=range&from=" + from + "&to=" + to, { cache: "no-store" });
    if (r.status === 401) { setAuthed(false); return; }
    if (!r.ok) return;
    const d: Data = await r.json();
    setMData({ key: mKey, bookings: d.bookings, blocks: d.blocks });
  }, [mKey]);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- month data fetch
  useEffect(() => { loadMonth(); }, [loadMonth, data]);

  async function api(body: object) {
    const r = await fetch("/api/admin/data", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    return { ok: r.ok, d: await r.json().catch(() => ({})) };
  }
  async function saved(text: string, date: string) {
    await load(); setMsg("✓ " + text); setDay(date); setTab("Week");
    window.scrollTo({ top: 0 });
  }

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
  const groupInfo = (b: Booking) => {
    if (!b.group_id) return undefined;
    const mates = data.bookings.filter((x) => x.group_id === b.group_id).sort((x, y) => x.date.localeCompare(y.date));
    return mates.length > 1 ? { first: mates[0].date, last: mates[mates.length - 1].date, count: mates.length } : undefined;
  };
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

  const monthView = () => {
    const grid = monthGrid(day);
    const ready = mData && mData.key === mKey;
    const bs = ready ? mData.bookings : [];
    const bl = ready ? mData.blocks : [];
    const on = (d: string) => bs.filter((b) => b.date === d).sort((a, b) => a.start_min - b.start_min);
    const blocksOf = (d: string) => bl.filter((b) => b.date === d);
    const month = day.slice(0, 7);
    const shift = (n: number) => { const [y, m] = day.split("-").map(Number); const t = new Date(Date.UTC(y, m - 1 + n, 1)); setDay(t.toISOString().slice(0, 10)); };
    const short = (b: Booking) => (svc(b.service_id)?.name ?? b.service_id).replace("Dog Sitting - ", "").replace(" Visit", "").replace(/ \(.*\)/, "");
    const first = (b: Booking) => b.client_name.replace(" (Sample)", "").split(" ")[0];
    const shown = 3;
    return (
      <div data-testid="month-view">
        <div className="flex items-center justify-between">
          <button className={ghostBtn + " px-4"} onClick={() => shift(-1)} aria-label="Previous month">‹</button>
          <p className="font-semibold text-navy-900">{fmtDate(day, { month: "long", year: "numeric" })}</p>
          <button className={ghostBtn + " px-4"} onClick={() => shift(1)} aria-label="Next month">›</button>
        </div>
        {month !== data.today.slice(0, 7) && <button className="mt-2 w-full text-center text-xs font-semibold text-gold-600 underline" onClick={() => setDay(data.today)}>Back to this month</button>}
        <div className="mt-4 overflow-hidden rounded-2xl border border-navy-900/10 bg-white">
          <div className="grid grid-cols-7 border-b border-navy-900/10 bg-cream-50 text-center text-[11px] font-semibold uppercase tracking-wide text-navy-900/60">
            {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((w) => <div key={w} className="py-2"><span className="sm:hidden">{w[0]}</span><span className="hidden sm:inline">{w}</span></div>)}
          </div>
          <div className={"grid grid-cols-7 " + (ready ? "" : "opacity-60")} aria-busy={!ready}>
            {grid.map((d) => {
              const list = on(d), offs = blocksOf(d);
              const h = hoursOn(d);
              const closed = !h || !h.enabled;
              const allDayOff = offs.some((b) => b.all_day);
              const inMonth = d.slice(0, 7) === month;
              const isToday = d === data.today;
              const parts: string[] = [fmtDate(d)];
              if (list.length) parts.push(list.length + (list.length === 1 ? " booking" : " bookings"));
              if (offs.length) parts.push("time off");
              if (closed) parts.push("closed");
              return (
                <button key={d} type="button" onClick={() => { setDay(d); setTab("Day"); }} aria-label={parts.join(", ")} data-date={d}
                  className={"relative flex min-h-[4.6rem] min-w-0 flex-col items-stretch border-b border-r border-navy-900/8 p-1 text-left sm:min-h-[7.5rem] sm:p-1.5 [&:nth-child(7n)]:border-r-0 " + (allDayOff || closed ? "bg-[repeating-linear-gradient(45deg,#f1ebdd,#f1ebdd_5px,#f8f3e8_5px,#f8f3e8_10px)] " : "") + (inMonth ? "" : "opacity-45")}>
                  <span className="flex items-center justify-between gap-1">
                    <span className={"flex size-6 items-center justify-center rounded-full text-xs font-semibold sm:size-7 sm:text-sm " + (isToday ? "bg-navy-900 text-cream-50" : "text-navy-900")}>{Number(d.slice(8))}</span>
                    {list.length > 0 && <span className="rounded-full bg-gold-500 px-1.5 text-[10px] font-bold leading-4 text-navy-950 sm:hidden">{list.length}</span>}
                  </span>
                  {/* phone: first time + dots */}
                  <span className="mt-1 flex flex-col items-center gap-0.5 sm:hidden">
                    {list.length > 0 && <span className="text-[10px] font-semibold leading-tight text-navy-900">{fmtTime(list[0].start_min).replace(":00", "").replace(" ", "")}</span>}
                    {list.length > 0 && (
                      <span className="flex gap-0.5">
                        {list.slice(0, 3).map((b) => <span key={b.id} className={"size-1.5 rounded-full " + (b.group_id ? "bg-navy-900" : "bg-gold-500")} />)}
                        {list.length > 3 && <span className="text-[9px] leading-[6px] text-navy-900/60">+</span>}
                      </span>
                    )}
                    {offs.length > 0 && <span className="text-[9px] font-semibold leading-tight text-navy-900/55">{allDayOff ? "Off" : "Off part"}</span>}
                    {closed && !offs.length && <span className="text-[9px] leading-tight text-navy-900/45">Closed</span>}
                  </span>
                  {/* wider screens: short entries */}
                  <span className="mt-1 hidden flex-col gap-0.5 sm:flex">
                    {offs.length > 0 && <span className="truncate rounded bg-navy-900/8 px-1 text-[10px] font-semibold text-navy-900/60">{allDayOff ? "Time off" : "Time off " + fmtTime(offs[0].start_min).replace(":00", "")}</span>}
                    {closed && !offs.length && <span className="px-1 text-[10px] text-navy-900/45">Closed</span>}
                    {list.slice(0, shown).map((b) => (
                      <span key={b.id} className={"truncate rounded border-l-2 px-1 text-[11px] leading-4 text-navy-900 " + (b.group_id ? "border-navy-900 bg-navy-900/8" : "border-gold-500 bg-gold-400/25")}>
                        <span className="font-semibold">{fmtTime(b.start_min).replace(":00", "").replace(" ", "")}</span> {first(b)}<span className="text-navy-900/55"> · {short(b)}</span>
                      </span>
                    ))}
                    {list.length > shown && <span className="px-1 text-[10px] font-semibold text-gold-600">+{list.length - shown} more</span>}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
        <p className="mt-3 text-xs text-navy-900/55">Tap a day to open it. <span className="hidden sm:inline">Dark entries are part of a multi-day booking. </span><span className="sm:hidden">Numbers show how many bookings. Dark dots are multi-day visits. </span>Striped days are time off or closed.</p>
      </div>
    );
  };

  const listView = () => {
    const upcoming = data.bookings.filter((b) => b.date >= data.today);
    const dates = [...new Set(upcoming.map((b) => b.date))].slice(0, 30);
    return <div className="space-y-5">{dates.map((d) => <div key={d}><p className="text-xs font-semibold uppercase tracking-widest text-gold-600">{fmtDate(d, { weekday: "short", month: "short", day: "numeric" })}</p><div className="mt-2 space-y-2">{byDate(d).map((b) => bookingCard(b))}</div></div>)}</div>;
  };

  return (
    <div className={"mx-auto pb-16 " + (tab === "Month" ? "max-w-4xl" : "max-w-xl")}>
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
        {tab === "Month" && monthView()}
        {tab === "List" && listView()}
        {tab === "Hours" && <HoursTab data={data} act={act} />}
        {tab === "Time off" && <BlockTab data={data} act={act} />}
        {tab === "+ Add" && <AddTab services={services} today={data.today} act={act} api={api} saved={saved} done={(d) => { setDay(d); setTab("Day"); }} />}
      </div>
      {detail && <Detail b={detail} svc={svc(detail.service_id)} group={groupInfo(detail)} close={() => setDetail(null)} act={act} services={services} refresh={async (text: string) => { await load(); setMsg("✓ " + text); }} />}
    </div>
  );
}

type Act = (body: object, ok?: string) => Promise<boolean>;

type Upcoming = { id: number; date: string; start_min: number; end_min: number; service_id: string; series_index: number; series_count: number; client_name: string };

function Detail({ b, svc, group, close, act, services, refresh }: { b: Booking; svc?: Service; group?: { first: string; last: string; count: number }; close: () => void; act: Act; services: Service[]; refresh: (text: string) => Promise<void> }) {
  const [moving, setMoving] = useState(false);
  const [upcoming, setUpcoming] = useState<Upcoming[]>([]);
  const [confirmAll, setConfirmAll] = useState(false);
  const [emailAll, setEmailAll] = useState(true);
  const [allBusy, setAllBusy] = useState(false);
  const [allErr, setAllErr] = useState("");
  useEffect(() => {
    let live = true;
    fetch("/api/admin/data", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "client-upcoming", id: b.id }) })
      .then((r) => (r.ok ? r.json() : { bookings: [] }))
      .then((d) => { if (live) setUpcoming(d.bookings ?? []); })
      .catch(() => {});
    return () => { live = false; };
  }, [b.id]);
  const svcName = (id: string) => services.find((s) => s.id === id)?.name ?? id;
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
          {row("Service", (svc?.name ?? b.service_id) + (b.price != null ? " · $" + b.price + (svc && b.price !== normalPrice(b.service_id) ? " (multi-day rate, normally " + svc.price + ")" : "") : svc ? " · " + svc.price : ""))}
          {row("When", fmtDate(b.date, { weekday: "short", month: "short", day: "numeric" }) + ", " + fmtTime(b.start_min) + "–" + fmtTime(b.end_min))}
          {b.series_count > 1 && row("Course", "Week " + b.series_index + " of " + b.series_count)}
          {group && row("Multi-day booking", group.count + " visits, " + fmtDate(group.first, { month: "short", day: "numeric" }) + " to " + fmtDate(group.last, { month: "short", day: "numeric" }))}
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
            <p className="font-semibold text-navy-900">Move this {b.series_count > 1 ? "session" : group ? "visit" : "booking"}</p>
            <label className="mt-3 block text-sm font-semibold text-navy-900">Date<input type="date" className={fieldClass} value={date} onChange={(e) => setDate(e.target.value)} /></label>
            <div className="mt-3"><TimeSelect label="Start time" value={start} onChange={setStart} /></div>
            <label className="mt-3 flex items-center gap-2 text-sm"><input type="checkbox" checked={notify} onChange={(e) => setNotify(e.target.checked)} className="size-5" />Email the client about the change</label>
            <label className="mt-2 flex items-center gap-2 text-sm"><input type="checkbox" checked={override} onChange={(e) => setOverride(e.target.checked)} className="size-5" />Allow even if it overlaps</label>
            <div className="mt-4 flex gap-3"><button className={ghostBtn} onClick={() => setMoving(false)}>Back</button><button className={goldBtn + " flex-1"} onClick={async () => { if (await act({ action: "move-booking", id: b.id, date, start_min: start, notifyClient: notify, override }, "Booking moved.")) close(); }}>Save new time</button></div>
          </div>
        ) : confirmAll ? (
          <div className="mt-4 rounded-2xl border border-red-200 bg-white p-4" data-testid="cancel-all-confirm">
            <p className="font-semibold text-navy-900">Cancel {upcoming.length} upcoming booking{upcoming.length === 1 ? "" : "s"} for {b.client_name}?</p>
            <ul className="mt-3 max-h-64 divide-y divide-navy-900/10 overflow-y-auto rounded-xl border border-navy-900/10 text-sm">
              {upcoming.map((u) => (
                <li key={u.id} className="px-3 py-2"><p className="font-semibold text-navy-900">{fmtDate(u.date, { weekday: "short", month: "short", day: "numeric" })}, {fmtTime(u.start_min)}–{fmtTime(u.end_min)}</p><p className="text-navy-900/75">{svcName(u.service_id)}{u.series_count > 1 ? " · wk " + u.series_index + "/" + u.series_count : ""}</p></li>
              ))}
            </ul>
            <p className="mt-2 text-xs text-navy-900/60">Past bookings are not affected.</p>
            <label className="mt-3 flex items-center gap-2 text-sm"><input type="checkbox" className="size-5" checked={emailAll} onChange={(e) => setEmailAll(e.target.checked)} />Email the client about the cancellation</label>
            {allErr && <p className="mt-2 text-sm text-red-700" role="alert">{allErr}</p>}
            <div className="mt-4 flex gap-3">
              <button className={ghostBtn} onClick={() => { setConfirmAll(false); setAllErr(""); }}>Keep</button>
              <button className={ghostBtn + " flex-1 !border-red-300 font-semibold text-red-700"} disabled={allBusy} onClick={async () => {
                setAllBusy(true); setAllErr("");
                const r = await fetch("/api/admin/data", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "cancel-client-upcoming", id: b.id, ids: upcoming.map((u) => u.id), notifyClient: emailAll }) });
                const d = await r.json().catch(() => ({}));
                setAllBusy(false);
                if (!r.ok) { setAllErr(d.error ?? "Something went wrong."); return; }
                await refresh(d.count + " bookings cancelled.");
                close();
              }}>{allBusy ? "Cancelling…" : "Cancel " + upcoming.length + " bookings"}</button>
            </div>
          </div>
        ) : (
          <div className="mt-4">
            <div className="flex gap-3">
              <button className={goldBtn + " flex-1"} onClick={() => setMoving(true)}>Move</button>
              <button className={ghostBtn + " flex-1 text-red-700"} onClick={async () => { if (confirm("Cancel this booking? The client will get an email.") && (await act({ action: "cancel-booking", id: b.id, notifyClient: true }, "Booking cancelled."))) close(); }}>Cancel booking</button>
            </div>
            {upcoming.length >= 2 && <button className={ghostBtn + " mt-3 w-full !border-red-300 text-red-700"} data-testid="cancel-all" onClick={() => { setEmailAll(true); setConfirmAll(true); }}>Cancel all for {b.client_name}</button>}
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

type Visit = { service_id: string; start_min: number };
type Conflict = { date: string | null; start_min: number | null; service: string; reason: string; hard: boolean };
type Review = { count: number; days: number; perDay: number; conflicts: Conflict[] };
const MAX_VISITS_PER_DAY = 6;
const dateMid = (d: string) => fmtDate(d, { weekday: "short", month: "short", day: "numeric" });
const dayCount = (a: string, b: string) => Math.round((new Date(b + "T12:00:00Z").getTime() - new Date(a + "T12:00:00Z").getTime()) / 86400000) + 1;

function AddTab({ services, today, act, api, saved, done }: { services: Service[]; today: string; act: Act; api: (body: object) => Promise<{ ok: boolean; d: Record<string, unknown> }>; saved: (text: string, date: string) => Promise<void>; done: (d: string) => void }) {
  const [f, setF] = useState({ service_id: services[1]?.id ?? services[0].id, date: addDays(today, 1), start_min: 600, client_name: "", phone: "", email: "", dog_name: "", address: "", notes: "" });
  const [notify, setNotify] = useState(false);
  const [override, setOverride] = useState(false);
  const [repeat, setRepeat] = useState(false);
  const oneOffServices = services.filter((x) => x.weeks === 1);
  const [lastDay, setLastDay] = useState(addDays(today, 7));
  const [visits, setVisits] = useState<Visit[]>([{ service_id: oneOffServices.find((x) => x.id === "visit-30")?.id ?? oneOffServices[0].id, start_min: 480 }]);
  const [review, setReview] = useState<Review | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const s = services.find((x) => x.id === f.service_id)!;
  const set = (k: string) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value });
  const svcOf = (id: string) => services.find((x) => x.id === id)!;
  const endBeforeStart = lastDay < f.date;
  const days = endBeforeStart ? 0 : dayCount(f.date, lastDay);
  const total = days * visits.length;
  const money = days * visits.reduce((n, v) => n + visitPrice(v.service_id, days), 0);
  const discounted = !endBeforeStart && multidayApplies(visits.map((v) => v.service_id), days);
  const summary = endBeforeStart ? "The last day needs to be on or after the first day." : "This will create " + total + " visit" + (total === 1 ? "" : "s") + " (" + visits.length + " per day for " + days + " day" + (days === 1 ? "" : "s") + ")" + (total ? " · $" + money + " total" : "") + ".";
  const repeatBody = () => ({ start_date: f.date, end_date: lastDay, visits, client_name: f.client_name, phone: f.phone, email: f.email, dog_name: f.dog_name, address: f.address, notes: f.notes });
  const setVisit = (i: number, patch: Partial<Visit>) => setVisits(visits.map((v, j) => (j === i ? { ...v, ...patch } : v)));
  const addVisit = () => {
    const last = visits[visits.length - 1];
    setVisits([...visits, { service_id: last.service_id, start_min: Math.min(1260, last.start_min + 240) }]);
  };
  const top = () => window.scrollTo({ top: 0 });

  async function doReview() {
    setErr(""); setBusy(true);
    const { ok, d } = await api({ action: "check-repeat", repeat: repeatBody() });
    setBusy(false);
    if (!ok) { setErr(String(d.error ?? "Something went wrong.")); return; }
    setReview(d as unknown as Review); setOverride(false); top();
  }
  async function doCreate() {
    setErr(""); setBusy(true);
    const { ok, d } = await api({ action: "add-repeat", repeat: repeatBody(), notifyClient: notify, override });
    setBusy(false);
    if (!ok) {
      if (Array.isArray(d.conflicts)) setReview((r) => (r ? { ...r, conflicts: d.conflicts as Conflict[] } : r));
      setErr(String(d.error ?? "Something went wrong.")); return;
    }
    setReview(null);
    await saved(total + " visits added.", f.date);
  }

  if (repeat && review) {
    const hard = review.conflicts.filter((c) => c.hard);
    const soft = review.conflicts.filter((c) => !c.hard);
    const perDayList = [...visits].sort((a, b) => a.start_min - b.start_min);
    return (
      <div>
        <h2 className="text-xl font-semibold text-navy-900">Check and confirm</h2>
        <p className="mt-1 text-sm text-navy-900/60">Nothing is saved until you tap the gold button.</p>
        <div className="mt-4 space-y-3 rounded-2xl border border-navy-900/10 bg-white p-4">
          <p className="rounded-xl bg-gold-400/20 px-3 py-2 text-base font-semibold text-navy-900" data-testid="review-summary">This will create {review.count} visits ({review.perDay} per day for {review.days} day{review.days === 1 ? "" : "s"}).</p>
          <div className="text-sm text-navy-900">
            <p className="font-semibold">{f.client_name}{f.dog_name ? " · " + f.dog_name : ""}</p>
            <p className="text-navy-900/70">{dateMid(f.date)} to {dateMid(lastDay)}</p>
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-gold-600">Every day</p>
            <ul className="mt-1 space-y-1 text-sm text-navy-900">
              {perDayList.map((v, i) => { const sv = svcOf(v.service_id); const pr = visitPrice(v.service_id, review.days); return <li key={i}>{fmtTime(v.start_min)}–{fmtTime(v.start_min + sv.minutes)} · {sv.name} · ${pr}{pr !== normalPrice(v.service_id) ? <span className="text-navy-900/55"> (normally {sv.price})</span> : null}</li>; })}
              {multidayApplies(visits.map((v) => v.service_id), review.days) && <p className="mt-2 rounded-lg bg-gold-400/20 px-2 py-1 text-sm font-semibold text-navy-900" data-testid="review-rate">{MULTIDAY_RATE_TEXT}</p>}
            </ul>
          </div>
          <p className="text-sm text-navy-900/70">Total for all visits: <span className="font-semibold text-navy-900">${money}</span> (paid to you in person).</p>
          {!review.conflicts.length && <p className="rounded-xl bg-green-50 px-3 py-2 text-sm text-green-800" role="status">✓ No overlaps. Every visit fits on the calendar.</p>}
          {review.conflicts.length > 0 && (
            <div className="rounded-xl bg-amber-50 p-3 text-sm text-navy-900" role="alert">
              <p className="font-semibold">⚠️ {review.conflicts.length} visit{review.conflicts.length === 1 ? "" : "s"} overlap something already on your calendar:</p>
              <ul className="mt-2 max-h-56 space-y-1 overflow-y-auto">
                {review.conflicts.map((c, i) => <li key={i}>• {c.date ? dateMid(c.date) : "Every day"}{c.start_min != null ? ", " + fmtTime(c.start_min) : ""}: {c.reason}</li>)}
              </ul>
              {hard.length > 0 && <p className="mt-2 font-semibold text-red-700">Visits that start at exactly the same time as another booking can&apos;t be added. Go back and change the dates or times.</p>}
              {!hard.length && soft.length > 0 && (
                <label className="mt-3 flex items-start gap-2 font-semibold"><input type="checkbox" className="mt-0.5 size-5" checked={override} onChange={(e) => setOverride(e.target.checked)} />Add them anyway, even though they overlap</label>
              )}
            </div>
          )}
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="size-5" checked={notify} onChange={(e) => setNotify(e.target.checked)} />Send one confirmation email for all {review.count} visits{f.email ? "" : " (just to you, since there's no client email)"}</label>
          {err && <p className="text-sm text-red-700" role="alert">{err}</p>}
          <div className="flex gap-3">
            <button className={ghostBtn} onClick={() => { setReview(null); setErr(""); top(); }}>Back</button>
            <button className={goldBtn + " flex-1"} disabled={busy || hard.length > 0 || (soft.length > 0 && !override)} onClick={doCreate}>{busy ? "Adding…" : "Add " + review.count + " visits"}</button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div>
      <h2 className="text-xl font-semibold text-navy-900">Add a booking</h2>
      <p className="mt-1 text-sm text-navy-900/60">For clients who call or text you.</p>
      <div className="mt-4 space-y-3 rounded-2xl border border-navy-900/10 bg-white p-4">
        <label className="flex items-start gap-3 rounded-xl bg-gold-400/15 p-3 text-sm font-semibold text-navy-900"><input type="checkbox" className="mt-0.5 size-5" checked={repeat} onChange={(e) => { setRepeat(e.target.checked); setErr(""); }} /><span>Repeat over several days<span className="block text-xs font-normal text-navy-900/65">For dog sitting or anything that happens every day. Enter it once.</span></span></label>
        {!repeat && (<>
          <label className="block text-sm font-semibold text-navy-900">Service<select className={fieldClass} value={f.service_id} onChange={set("service_id")}>{services.map((x) => <option key={x.id} value={x.id}>{x.name} · {x.price}</option>)}</select></label>
          {s.weeks > 1 && <p className="text-xs text-navy-900/60">Books {s.weeks} weekly sessions at the same time.</p>}
          <div className="grid grid-cols-2 gap-2"><label className="block text-sm font-semibold text-navy-900">Date<input type="date" className={fieldClass} value={f.date} onChange={set("date")} /></label><TimeSelect label="Time" value={f.start_min} onChange={(v) => setF({ ...f, start_min: v })} /></div>
          <p className="text-xs text-navy-900/55">{durationLabel(s.minutes)} · ends {fmtTime(f.start_min + s.minutes)}</p>
        </>)}
        {repeat && (<>
          <div className="grid grid-cols-2 gap-2">
            <label className="block text-sm font-semibold text-navy-900">First day<input type="date" className={fieldClass} value={f.date} onChange={(e) => { const v = e.target.value; setF({ ...f, date: v }); if (v && lastDay < v) setLastDay(v); }} /></label>
            <label className="block text-sm font-semibold text-navy-900">Last day<input type="date" className={fieldClass} value={lastDay} min={f.date} onChange={(e) => setLastDay(e.target.value)} /></label>
          </div>
          <p className="text-xs text-navy-900/55">The last day is included.</p>
          <p className="pt-1 text-sm font-semibold text-navy-900">Visits each day</p>
          {visits.map((v, i) => {
            const sv = svcOf(v.service_id);
            return (
              <div key={i} className="rounded-xl border border-navy-900/10 bg-cream-50 p-3" data-testid="visit-row">
                <div className="flex items-center justify-between"><p className="text-xs font-semibold uppercase tracking-widest text-gold-600">Visit {i + 1}</p>{visits.length > 1 && <button type="button" className="min-h-10 px-2 text-sm font-semibold text-red-700 underline" onClick={() => setVisits(visits.filter((_, j) => j !== i))}>Remove</button>}</div>
                <label className="block text-sm font-semibold text-navy-900">Service<select className={fieldClass} value={v.service_id} onChange={(e) => setVisit(i, { service_id: e.target.value })}>{oneOffServices.map((x) => <option key={x.id} value={x.id}>{x.name.replace("Dog Sitting - ", "Sitting: ")} · {x.price}</option>)}</select></label>
                <div className="mt-2"><TimeSelect label="Start time" value={v.start_min} onChange={(t) => setVisit(i, { start_min: t })} /></div>
                <p className="mt-1 text-xs text-navy-900/55">{durationLabel(sv.minutes)} · ends {fmtTime(v.start_min + sv.minutes)}</p>
              </div>
            );
          })}
          <button type="button" className={ghostBtn + " w-full"} disabled={visits.length >= MAX_VISITS_PER_DAY} onClick={addVisit}>+ Add another visit</button>
          <p className={"rounded-xl px-3 py-2 text-sm font-semibold " + (endBeforeStart ? "bg-red-50 text-red-700" : "bg-gold-400/20 text-navy-900")} data-testid="live-summary" role="status">{summary}{discounted && <span className="mt-1 block text-xs font-normal" data-testid="live-rate">{MULTIDAY_RATE_TEXT}</span>}</p>
        </>)}
        <label className="block text-sm font-semibold text-navy-900">Client name<input className={fieldClass} value={f.client_name} onChange={set("client_name")} /></label>
        <label className="block text-sm font-semibold text-navy-900">Phone<input type="tel" className={fieldClass} value={f.phone} onChange={set("phone")} /></label>
        <label className="block text-sm font-semibold text-navy-900">Email (optional)<input type="email" className={fieldClass} value={f.email} onChange={set("email")} /></label>
        <label className="block text-sm font-semibold text-navy-900">Dog&apos;s name<input className={fieldClass} value={f.dog_name} onChange={set("dog_name")} /></label>
        <label className="block text-sm font-semibold text-navy-900">Address or meeting spot<input className={fieldClass} value={f.address} onChange={set("address")} /></label>
        <label className="block text-sm font-semibold text-navy-900">Notes<textarea rows={2} className={fieldClass} value={f.notes} onChange={set("notes")} /></label>
        {!repeat && (<>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="size-5" checked={notify} onChange={(e) => setNotify(e.target.checked)} />Email the client a confirmation</label>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="size-5" checked={override} onChange={(e) => setOverride(e.target.checked)} />Allow even if it overlaps</label>
        </>)}
        {err && <p className="text-sm text-red-700" role="alert">{err}</p>}
        {repeat
          ? <button className={goldBtn + " w-full"} disabled={busy || endBeforeStart || !f.client_name.trim() || !f.phone.trim()} onClick={doReview}>{busy ? "Checking…" : "Review " + total + " visits"}</button>
          : <button className={goldBtn + " w-full"} disabled={!f.client_name.trim() || !f.phone.trim()} onClick={async () => { if (await act({ action: "add-booking", booking: f, notifyClient: notify, override }, "Booking added.")) done(f.date); }}>Add booking</button>}
      </div>
    </div>
  );
}
