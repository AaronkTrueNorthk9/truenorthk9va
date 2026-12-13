"use client";
// Customer multi-day dog sitting: pick days and the visits for each day, fix any times that clash (with the nearest open time suggested),
// then confirm. Nothing is booked until every visit is resolved and the customer confirms; the server re-checks everything and books all or none.
import { useEffect, useRef, useState } from "react";
import { CUSTOMER_MULTI, MULTIDAY_MIN_DAYS, MULTIDAY_RATE_TEXT, MULTIDAY_RATES, normalPrice, visitPrice } from "@/lib/schedule/pricing";
import { Card, Steps, fieldClass, goldBtn, ghostBtn, fmtDate, fmtTime, addDays } from "./ui";
import AddToCalendar from "./AddToCalendar";

type Visit = { service_id: string; start_min: number };
type Item = { date: string; service_id: string; start_min: number };
type Conflict = { index: number; date: string; service_id: string; start_min: number; kind: "booked" | "unavailable" | "soon" | "far" | "yours"; suggestion: number | null; open: number[] };
type Check = { count: number; days: number; prices: number[]; total: number; noticeHours: number; conflicts: Conflict[] };

const LEN: Record<string, number> = { "visit-30": 30, "visit-60": 60 };
const NAME: Record<string, string> = { "visit-30": "30-minute visit", "visit-60": "1-hour visit" };
const SERVICE_OPTIONS = CUSTOMER_MULTI.serviceIds.map((id) => ({ id, label: NAME[id].replace(/^./, (c) => c.toUpperCase()) + " · $" + normalPrice(id) }));
const FIRST_START = 420, LAST_END = 1140, STEP = 30; // 7:00 AM to 7:00 PM, 30-minute steps (the server uses Aaron's real hours)
const timesFor = (serviceId: string) => { const out: number[] = []; for (let s = FIRST_START; s + LEN[serviceId] <= LAST_END; s += STEP) out.push(s); return out; };
const todayNY = () => new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York" }).format(new Date());
const dayShort = (d: string) => fmtDate(d, { weekday: "short", month: "short", day: "numeric" });
const dayDiff = (a: string, b: string) => Math.round((Date.parse(b + "T12:00:00Z") - Date.parse(a + "T12:00:00Z")) / 86400000);
const money = (n: number) => "$" + n;

function conflictText(c: Conflict, noticeHours: number) {
  const t = fmtTime(c.start_min), d = dayShort(c.date);
  switch (c.kind) {
    case "booked": return t + " is booked on " + d + ".";
    case "unavailable": return t + " isn't available on " + d + ".";
    case "soon": return t + " on " + d + " is too soon to book online. Aaron needs at least " + noticeHours + " hours' notice.";
    case "far": return d + " is too far ahead to book online.";
    default: return t + " on " + d + " overlaps another visit you picked that day.";
  }
}

export default function MultiDayFlow({ onExit }: { onExit: () => void }) {
  const [step, setStep] = useState(0);
  const [first, setFirst] = useState("");
  const [last, setLast] = useState("");
  const [off, setOff] = useState<string[]>([]);
  const [visits, setVisits] = useState<Visit[]>([{ service_id: "visit-30", start_min: 480 }]);
  const [items, setItems] = useState<Item[] | null>(null); // the plan being checked; null while still editing days and visits
  const [check, setCheck] = useState<Check | null>(null);
  const [checking, setChecking] = useState(false);
  const [openPick, setOpenPick] = useState<number | null>(null);
  const [form, setForm] = useState({ client_name: "", phone: "", email: "", dog_name: "", dog_age: "", breed: "", health_notes: "", address: "", notes: "" });
  const [tried, setTried] = useState(false);
  const [status, setStatus] = useState<"idle" | "sending" | "done">("idle");
  const [error, setError] = useState("");
  const [errorCount, setErrorCount] = useState(0);
  const [bookedTotal, setBookedTotal] = useState(0);
  const [bookedToken, setBookedToken] = useState("");
  const scrollAfter = useRef<null | "top" | "error">(null);
  const [navCount, setNavCount] = useState(0);
  const today = todayNY();
  const maxDate = addDays(today, 60);

  // ----- days -----
  const rangeOk = !!first && !!last && last >= first;
  const rangeDays = rangeOk && dayDiff(first, last) < 62 ? Array.from({ length: dayDiff(first, last) + 1 }, (_, i) => addDays(first, i)) : [];
  const tooLong = rangeOk && rangeDays.length > CUSTOMER_MULTI.maxDays;
  const chosenDays = tooLong ? [] : rangeDays.filter((d) => !off.includes(d));
  const perDay = visits.length;
  const liveTotal = chosenDays.reduce((n) => n + visits.reduce((m, v) => m + visitPrice(v.service_id, chosenDays.length), 0), 0);
  const discounted = chosenDays.length >= MULTIDAY_MIN_DAYS;

  function edited() { setItems(null); setCheck(null); setOpenPick(null); setError(""); }
  const setVisit = (i: number, patch: Partial<Visit>) => {
    edited();
    setVisits(visits.map((v, j) => {
      if (j !== i) return v;
      const n = { ...v, ...patch };
      if (patch.service_id && !timesFor(n.service_id).includes(n.start_min)) n.start_min = timesFor(n.service_id).at(-1)!;
      return n;
    }));
  };
  function addVisit() {
    edited();
    const lastV = visits[visits.length - 1];
    const next = Math.min(lastV.start_min + 240, timesFor(lastV.service_id).at(-1)!);
    setVisits([...visits, { service_id: lastV.service_id, start_min: next }]);
  }

  // ----- checking with the server -----
  async function verify(list: Item[], advance: boolean, red = false) {
    setChecking(true); setError("");
    try {
      const r = await fetch("/api/schedule/multi/check", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ items: list }) });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) { setError(d.error ?? "Something went wrong. Please try again."); setErrorCount((n) => n + 1); return; }
      setItems(list); setCheck(d as Check); setOpenPick(null);
      if (advance && (d as Check).conflicts.length === 0) goStep(1);
      else if ((d as Check).conflicts.length) { setTried(red); scrollAfter.current = red ? "error" : "top"; setNavCount((n) => n + 1); } // red outlines only after they tap Continue with something unresolved
      else { scrollAfter.current = "top"; setNavCount((n) => n + 1); }
    } finally { setChecking(false); }
  }
  const applyTime = (c: Conflict, start: number) => items && verify(items.map((it, i) => (i === c.index ? { ...it, start_min: start } : it)), false);
  function skipDay(c: Conflict) {
    if (!items) return;
    const rest = items.filter((it) => it.date !== c.date);
    if (!rest.length) { edited(); setOff([...off, c.date]); return; }
    verify(rest, false);
  }

  // ----- validation -----
  const errs: Record<string, string> = {};
  if (step === 0 && !items) {
    if (!first) errs.first = "Please pick the first day";
    else if (first < today) errs.first = "Please pick today or a later day";
    else if (first > maxDate) errs.first = "Please pick a day within the next 60 days";
    if (!last) errs.last = "Please pick the last day";
    else if (first && last < first) errs.last = "The last day can't be before the first day";
    else if (last > maxDate) errs.last = "Please pick a day within the next 60 days";
    else if (tooLong) errs.last = "Please book " + CUSTOMER_MULTI.maxDays + " days or fewer at a time";
    if (!errs.first && !errs.last && !chosenDays.length) errs.days = "Please leave at least one day turned on";
  }
  if (step === 0 && items && check?.conflicts.length) check.conflicts.forEach((c) => { errs["conf-" + c.index] = "fix"; });
  if (step === 1) {
    if (!form.client_name.trim()) errs.client_name = "Please enter your name";
    const digits = form.phone.replace(/\D/g, "").length;
    if (!form.phone.trim()) errs.phone = "Please enter your phone number";
    else if (digits < 10 || digits > 15) errs.phone = "Please enter a valid phone number";
    if (!form.email.trim()) errs.email = "Please enter your email";
    else if (!/^\S+@\S+\.\S+$/.test(form.email.trim())) errs.email = "Please enter a valid email address";
    if (!form.address.trim()) errs.address = "Please enter your address or meeting spot";
  }
  const order = ["first", "last", "days", "client_name", "phone", "email", "address"];
  const missing = [...order.filter((k) => errs[k]), ...Object.keys(errs).filter((k) => k.startsWith("conf-"))];
  const shown = (k: string) => tried && !!errs[k];
  const bad = (k: string) => (shown(k) ? " !border-red-600 ring-2 ring-red-500/30" : "");
  function detailsMissing(): boolean {
    const digits = form.phone.replace(/\D/g, "").length;
    return !form.client_name.trim() || !form.phone.trim() || digits < 10 || digits > 15 || !form.email.trim() || !/^\S+@\S+\.\S+$/.test(form.email.trim()) || !form.address.trim();
  }
  const planReady = !!items && !!check && check.conflicts.length === 0;

  // ----- navigation (same conventions as the single booking flow) -----
  const reduced = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  function goToField(k: string) {
    const box = document.querySelector<HTMLElement>('[data-field="' + k + '"]');
    if (!box) return;
    box.scrollIntoView({ behavior: reduced() ? "auto" : "smooth", block: "center" });
    const target = box.matches("input, textarea, select, button") ? box : box.querySelector<HTMLElement>("input, textarea, select, button");
    target?.focus({ preventScroll: true });
  }
  function scrollFormTop() {
    const el = document.getElementById("booking");
    if (!el) return;
    const header = document.querySelector("header");
    const offset = (header ? header.getBoundingClientRect().height : 0) + 12;
    window.scrollTo({ top: Math.max(0, el.getBoundingClientRect().top + window.scrollY - offset), behavior: reduced() ? "auto" : "smooth" });
  }
  function goStep(target: number, showErrors = false, keepError = "") {
    scrollAfter.current = showErrors ? "error" : "top";
    setError(keepError); setTried(showErrors); setStep(target); setNavCount((n) => n + 1);
  }
  useEffect(() => {
    const mode = scrollAfter.current;
    if (!mode) return;
    scrollAfter.current = null;
    requestAnimationFrame(() => requestAnimationFrame(() => {
      if (mode === "top") { scrollFormTop(); return; }
      const first = document.querySelector<HTMLElement>("#booking [aria-invalid=true]")?.closest<HTMLElement>("[data-field]")?.getAttribute("data-field");
      if (first) goToField(first); else scrollFormTop();
    }));
  }, [navCount]); // eslint-disable-line react-hooks/exhaustive-deps -- helpers are stable enough; runs only on navigation
  useEffect(() => {
    if (status !== "done") return;
    requestAnimationFrame(() => requestAnimationFrame(() => { scrollFormTop(); document.getElementById("booked-heading")?.focus({ preventScroll: true }); }));
  }, [status]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!errorCount) return;
    requestAnimationFrame(() => requestAnimationFrame(() => { scrollFormTop(); document.querySelector<HTMLElement>("#booking [role=alert]")?.focus({ preventScroll: true }); }));
  }, [errorCount]); // eslint-disable-line react-hooks/exhaustive-deps

  function buildItems(): Item[] {
    const sorted = [...visits].sort((a, b) => a.start_min - b.start_min);
    return chosenDays.flatMap((date) => sorted.map((v) => ({ date, service_id: v.service_id, start_min: v.start_min })));
  }
  function next() {
    if (checking) return;
    if (step === 0) {
      if (!items) {
        if (missing.length) { setTried(true); requestAnimationFrame(() => goToField(missing[0])); return; }
        verify(buildItems(), true);
        return;
      }
      verify(items, true, true); // re-check the plan; moves on when every visit is open, otherwise outlines what's left in red
      return;
    }
    if (missing.length) { setTried(true); requestAnimationFrame(() => goToField(missing[0])); return; }
    goStep(step + 1);
  }
  function firstIncomplete() { return !planReady ? 0 : detailsMissing() ? 1 : 2; }
  function jumpTo(target: number) {
    if (target === step) { scrollFormTop(); return; }
    if (target < step) { goStep(target); return; }
    const limit = firstIncomplete();
    if (target <= limit) { goStep(target); return; }
    if (limit === 0) { next(); return; }
    goStep(limit, true);
  }

  async function confirm() {
    if (!items) { goStep(0); return; }
    if (!planReady) { goStep(0, true); return; }
    if (detailsMissing()) { goStep(1, true); return; }
    setStatus("sending"); setError("");
    const r = await fetch("/api/schedule/multi/book", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...form, items }) });
    const d = await r.json().catch(() => ({}));
    if (r.ok) { setBookedTotal(d.total ?? check?.total ?? 0); setBookedToken(d.token ?? ""); setStatus("done"); return; }
    setStatus("idle");
    if (r.status === 409) {
      // Something was taken while they were filling this in: nothing was booked. Show the fresh problems with new suggestions.
      await verify(items, false);
      goStep(0, true, "Some of those times were just taken, so nothing was booked yet. Please choose new times below.");
      return;
    }
    setError(d.error ?? "Something went wrong. Please try again.");
    setErrorCount((n) => n + 1);
  }
  const set = (k: keyof typeof form) => (e: { target: { value: string } }) => setForm({ ...form, [k]: e.target.value });

  // ----- grouped list of the plan (used on the plan, review and booked screens) -----
  const byDay = (list: Item[]) => {
    const m = new Map<string, { it: Item; i: number }[]>();
    list.forEach((it, i) => m.set(it.date, [...(m.get(it.date) ?? []), { it, i }]));
    return [...m.entries()].sort(([a], [b]) => a.localeCompare(b));
  };
  const dayCount = items ? new Set(items.map((i) => i.date)).size : 0;
  const discountApplies = !!items && dayCount >= MULTIDAY_MIN_DAYS;
  const planTotal = items ? items.reduce((n, it) => n + visitPrice(it.service_id, dayCount), 0) : 0;
  const priceLine = (it: Item) => {
    const p = visitPrice(it.service_id, dayCount);
    return <>{money(p)}{p !== normalPrice(it.service_id) && <span className="text-navy-900/55"> (normally {money(normalPrice(it.service_id))})</span>}</>;
  };
  const rateLine = (
    <p className="rounded-xl bg-gold-400/20 px-3 py-2 text-sm font-semibold text-navy-900" data-testid="rate-line">{MULTIDAY_RATE_TEXT}</p>
  );

  if (status === "done" && items) {
    return (
      <Card>
        <div role="status" className="p-6 text-center">
          <span className="mx-auto flex size-14 items-center justify-center rounded-full bg-gold-400/25 text-2xl text-gold-600" aria-hidden="true">✓</span>
          <h3 id="booked-heading" tabIndex={-1} className="mt-5 text-2xl font-semibold text-navy-900 outline-none">You&apos;re booked!</h3>
          <p className="mt-3 text-base font-semibold text-navy-900">Multi-Day Dog Sitting</p>
          <p className="mt-1 text-sm text-navy-900/75">{items.length} visits over {dayCount} day{dayCount === 1 ? "" : "s"}</p>
          <div className="mt-4 divide-y divide-navy-900/10 rounded-2xl border border-navy-900/10 bg-white text-left text-sm" data-testid="booked-list">
            {byDay(items).map(([date, rows]) => (
              <div key={date} className="flex justify-between gap-4 px-4 py-2.5"><span className="font-semibold text-navy-900">{dayShort(date)}</span><span className="text-right text-navy-900/80">{rows.map(({ it }) => fmtTime(it.start_min)).join(", ")}</span></div>
            ))}
          </div>
          <p className="mt-3 text-sm font-semibold text-navy-900">Total: {money(bookedTotal)}</p>
          {discountApplies && <p className="mt-1 text-xs text-navy-900/65">{MULTIDAY_RATE_TEXT}</p>}
          <p className="mt-1 text-sm text-navy-900/75">{form.address}</p>
          <p className="mt-4 text-sm leading-relaxed text-navy-900/70">One confirmation email with all your visits is on its way to {form.email}. You&apos;ll also get a reminder the day before each day of visits. To change or cancel a visit, call or text Aaron at 540-847-5327.</p>
          <AddToCalendar token={bookedToken} />
          <p className="mt-3 text-sm text-navy-900/70">No payment online. You&apos;ll pay Aaron in person.</p>
        </div>
      </Card>
    );
  }

  const conflicts = check?.conflicts ?? [];
  return (
    <Card>
      <Steps labels={["Days & visits", "Your details", "Confirm"]} step={step} onSelect={jumpTo} />
      <div className="p-5">
        {error && <p tabIndex={-1} className="mb-4 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700 outline-none" role="alert">{error}</p>}

        {step === 0 && (
          <div>
            <div className="flex items-center justify-between gap-3 rounded-xl bg-gold-400/15 px-4 py-3 text-sm text-navy-900"><span><span className="font-semibold">Multi-Day Dog Sitting</span> · 30-min or 1-hour visits</span><button type="button" onClick={onExit} className="min-h-10 shrink-0 rounded-full border border-navy-900/20 bg-white px-4 text-xs font-semibold text-navy-900">Change service</button></div>

            {!items && (
              <div>
                <h3 className="mt-5 text-xl font-semibold text-navy-900">Pick your days and visits</h3>
                <p className="mt-1 text-xs text-navy-900/60"><span className="text-red-600">*</span> Required</p>
                <p className="mt-1 text-sm text-navy-900/65">Choose the first and last day, then the visits you want each day. Up to {CUSTOMER_MULTI.maxDays} days and {CUSTOMER_MULTI.maxPerDay} visits a day.</p>
                <div className="mt-4 grid grid-cols-2 gap-3">
                  <div data-field="first"><label className="block text-sm font-semibold text-navy-900">First day <Req /><input type="date" className={fieldClass + bad("first")} min={today} max={maxDate} aria-required="true" aria-invalid={shown("first") || undefined} value={first} onChange={(e) => { edited(); setFirst(e.target.value); setOff([]); if (last && e.target.value > last) setLast(e.target.value); }} /></label><FieldError show={shown("first")} msg={errs.first} /></div>
                  <div data-field="last"><label className="block text-sm font-semibold text-navy-900">Last day <Req /><input type="date" className={fieldClass + bad("last")} min={first || today} max={maxDate} aria-required="true" aria-invalid={shown("last") || undefined} value={last} onChange={(e) => { edited(); setLast(e.target.value); setOff([]); }} /></label><FieldError show={shown("last")} msg={errs.last} /></div>
                </div>
                {rangeDays.length > 0 && !tooLong && (
                  <div data-field="days" tabIndex={-1} aria-invalid={shown("days") || undefined} className={"mt-4 rounded-2xl outline-none" + (shown("days") ? " ring-2 ring-red-600 ring-offset-4 ring-offset-cream-50" : "")}>
                    <p className="text-sm font-semibold text-navy-900">Days you want visits <span className="font-normal text-navy-900/60">· tap a day to turn it off</span></p>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {rangeDays.map((d) => {
                        const on = !off.includes(d);
                        return (
                          <button key={d} type="button" aria-pressed={on} onClick={() => { edited(); setOff(on ? [...off, d] : off.filter((x) => x !== d)); }}
                            className={"min-h-14 w-[3.6rem] rounded-2xl border text-center " + (on ? "border-gold-500 bg-gold-500 text-navy-950" : "border-navy-900/15 bg-white text-navy-900/45 line-through")}>
                            <span className="block text-[11px] uppercase">{fmtDate(d, { weekday: "short" })}</span>
                            <span className="block text-lg font-semibold leading-tight">{Number(d.slice(8))}</span>
                            <span className="block text-[10px]">{fmtDate(d, { month: "short" })}</span>
                          </button>
                        );
                      })}
                    </div>
                    <FieldError show={shown("days")} msg={errs.days} />
                  </div>
                )}
                <p className="mt-5 text-sm font-semibold text-navy-900">Visits each day</p>
                <div className="mt-2 space-y-3">
                  {visits.map((v, i) => (
                    <div key={i} className="rounded-xl border border-navy-900/10 bg-white p-3" data-testid="visit-row">
                      <div className="flex items-center justify-between"><p className="text-xs font-semibold uppercase tracking-widest text-gold-600">Visit {i + 1}</p>{visits.length > 1 && <button type="button" className="min-h-10 px-2 text-sm font-semibold text-red-700 underline" onClick={() => { edited(); setVisits(visits.filter((_, j) => j !== i)); }}>Remove</button>}</div>
                      <label className="block text-sm font-semibold text-navy-900">Visit length<select className={fieldClass} value={v.service_id} onChange={(e) => setVisit(i, { service_id: e.target.value })}>{SERVICE_OPTIONS.map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}</select></label>
                      <label className="mt-2 block text-sm font-semibold text-navy-900">Start time<select className={fieldClass} value={v.start_min} onChange={(e) => setVisit(i, { start_min: Number(e.target.value) })}>{timesFor(v.service_id).map((t) => <option key={t} value={t}>{fmtTime(t)}</option>)}</select></label>
                      <p className="mt-1 text-xs text-navy-900/55">Ends {fmtTime(v.start_min + LEN[v.service_id])}</p>
                    </div>
                  ))}
                </div>
                <button type="button" className={ghostBtn + " mt-3 w-full"} disabled={visits.length >= CUSTOMER_MULTI.maxPerDay} onClick={addVisit}>+ Add another visit</button>
                {visits.length >= CUSTOMER_MULTI.maxPerDay && <p className="mt-1 text-xs text-navy-900/55">That&apos;s the most visits we can book online in one day. Call or text Aaron for more.</p>}
                <div className="mt-4 rounded-xl bg-white p-3 text-sm text-navy-900" data-testid="live-summary" role="status">
                  {chosenDays.length > 0 ? (
                    <>
                      <p className="font-semibold">{chosenDays.length * perDay} visit{chosenDays.length * perDay === 1 ? "" : "s"} ({perDay} per day for {chosenDays.length} day{chosenDays.length === 1 ? "" : "s"}) · {money(liveTotal)} total</p>
                      {discounted ? <p className="mt-1 text-xs text-navy-900/70">{MULTIDAY_RATE_TEXT}</p> : <p className="mt-1 text-xs text-navy-900/70">Book {MULTIDAY_MIN_DAYS} or more days for the multi-day rate: {money(MULTIDAY_RATES["visit-30"])} per 30-min visit and {money(MULTIDAY_RATES["visit-60"])} per 1-hour visit.</p>}
                    </>
                  ) : <p className="text-navy-900/70">Pick your first and last day to see the total. We&apos;ll check every time before anything is booked.</p>}
                </div>
              </div>
            )}

            {items && check && (
              <div data-testid="plan">
                {conflicts.length > 0 ? (
                  <>
                    <h3 className="mt-5 text-xl font-semibold text-navy-900">{conflicts.length === 1 ? "One time needs changing" : conflicts.length + " times need changing"}</h3>
                    <p className="mt-1 text-sm text-navy-900/65">Nothing is booked yet. Fix each one below, then tap Continue.</p>
                    <div className="mt-4 space-y-3">
                      {conflicts.map((c) => (
                        <div key={c.index} data-field={"conf-" + c.index} tabIndex={-1} aria-invalid={shown("conf-" + c.index) || undefined} data-testid="conflict"
                          className={"rounded-2xl border bg-amber-50 p-4 outline-none " + (shown("conf-" + c.index) ? "border-red-600 ring-2 ring-red-500/30" : "border-amber-300")}>
                          <p className="text-[15px] font-semibold leading-snug text-navy-900">{conflictText(c, check.noticeHours)}{c.suggestion !== null && <span className="font-normal"> Would {fmtTime(c.suggestion)} work?</span>}</p>
                          {c.suggestion === null && <p className="mt-1 text-sm text-navy-900/75">There&apos;s no open time that day for a {NAME[c.service_id]}. You can skip that day.</p>}
                          <div className="mt-3 flex flex-wrap gap-2">
                            {c.suggestion !== null && <button type="button" className={goldBtn + " !min-h-11 !px-5 !text-sm"} onClick={() => applyTime(c, c.suggestion!)}>Yes, use {fmtTime(c.suggestion)}</button>}
                            {c.open.length > 0 && <button type="button" className={ghostBtn + " !min-h-11"} aria-expanded={openPick === c.index} onClick={() => setOpenPick(openPick === c.index ? null : c.index)}>Pick another time</button>}
                            <button type="button" className={ghostBtn + " !min-h-11"} onClick={() => skipDay(c)}>Skip {fmtDate(c.date, { weekday: "short", month: "short", day: "numeric" })}</button>
                          </div>
                          {openPick === c.index && (
                            <div className="mt-3">
                              <p className="text-xs font-semibold uppercase tracking-widest text-gold-600">Open times on {dayShort(c.date)}</p>
                              <div className="mt-2 grid grid-cols-3 gap-2">{c.open.map((s) => <button key={s} type="button" onClick={() => applyTime(c, s)} className="min-h-12 rounded-xl border border-navy-900/15 bg-white text-sm font-semibold text-navy-900">{fmtTime(s)}</button>)}</div>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </>
                ) : (
                  <>
                    <h3 className="mt-5 text-xl font-semibold text-navy-900">All your times are open</h3>
                    <p className="mt-1 text-sm text-navy-900/65">Tap Continue to add your details. Nothing is booked yet.</p>
                  </>
                )}
                <p className="mt-5 text-xs font-semibold uppercase tracking-widest text-gold-600">Your visits</p>
                <div className="mt-2 divide-y divide-navy-900/10 rounded-2xl border border-navy-900/10 bg-white text-sm">
                  {byDay(items).map(([date, rows]) => (
                    <div key={date} className="flex justify-between gap-4 px-4 py-2.5">
                      <span className="font-semibold text-navy-900">{dayShort(date)}</span>
                      <span className="text-right text-navy-900/80">{rows.map(({ it, i }) => { const bad = conflicts.some((c) => c.index === i); return <span key={i} className={bad ? "font-semibold text-red-700" : ""}>{i > 0 && rows[0].i !== i ? ", " : ""}{fmtTime(it.start_min)}{bad ? " ⚠" : ""}</span>; })}</span>
                    </div>
                  ))}
                </div>
                <p className="mt-3 text-sm text-navy-900/70">{items.length} visits over {dayCount} day{dayCount === 1 ? "" : "s"} · <span className="font-semibold text-navy-900">{money(planTotal)}</span></p>
                {discountApplies && <p className="mt-2 text-xs text-navy-900/65">{MULTIDAY_RATE_TEXT}</p>}
                <button type="button" onClick={() => edited()} className="mt-4 min-h-11 text-sm font-semibold text-navy-900 underline">Change days or visits</button>
              </div>
            )}
          </div>
        )}

        {step === 1 && items && (
          <div>
            <h3 className="text-xl font-semibold text-navy-900">Your details</h3>
            <p className="mt-1 text-xs text-navy-900/60"><span className="text-red-600">*</span> Required</p>
            <p className="mt-1 text-sm text-navy-900/65">Multi-Day Dog Sitting · {items.length} visits over {dayCount} day{dayCount === 1 ? "" : "s"}</p>
            <div data-field="client_name"><label className="mt-4 block text-sm font-semibold text-navy-900">Full name <Req /><input className={fieldClass + bad("client_name")} autoComplete="name" aria-required="true" aria-invalid={shown("client_name") || undefined} value={form.client_name} onChange={set("client_name")} /></label><FieldError show={shown("client_name")} msg={errs.client_name} /></div>
            <div data-field="phone"><label className="mt-4 block text-sm font-semibold text-navy-900">Mobile phone <Req /><input className={fieldClass + bad("phone")} type="tel" inputMode="tel" autoComplete="tel" aria-required="true" aria-invalid={shown("phone") || undefined} value={form.phone} onChange={set("phone")} /></label><FieldError show={shown("phone")} msg={errs.phone} /></div>
            <div data-field="email"><label className="mt-4 block text-sm font-semibold text-navy-900">Email <Req /><input className={fieldClass + bad("email")} type="email" autoComplete="email" aria-required="true" aria-invalid={shown("email") || undefined} value={form.email} onChange={set("email")} /></label><FieldError show={shown("email")} msg={errs.email} /></div>
            <label className="mt-4 block text-sm font-semibold text-navy-900">Dog&apos;s name (optional)<input className={fieldClass} value={form.dog_name} onChange={set("dog_name")} /></label>
            <div className="mt-4 grid grid-cols-2 gap-x-3 gap-y-2">
              <label className="self-end text-sm font-semibold text-navy-900">Dog&apos;s age (optional)</label>
              <label className="self-end text-sm font-semibold text-navy-900">Breed / mix (optional)</label>
              <input aria-label="Dog's age (optional)" className={fieldClass.replace("mt-2 ", "")} placeholder="e.g. 2 years" value={form.dog_age} onChange={set("dog_age")} />
              <input aria-label="Breed / mix (optional)" className={fieldClass.replace("mt-2 ", "")} value={form.breed} onChange={set("breed")} />
            </div>
            <label className="mt-4 block text-sm font-semibold text-navy-900">Health issues or food allergies (optional)<textarea className={fieldClass} rows={2} value={form.health_notes} onChange={set("health_notes")} /></label>
            <div data-field="address"><label className="mt-4 block text-sm font-semibold text-navy-900">Address or meeting spot <Req /><input className={fieldClass + bad("address")} autoComplete="street-address" aria-required="true" aria-invalid={shown("address") || undefined} placeholder="Your home address, or a park or store" value={form.address} onChange={set("address")} /></label><FieldError show={shown("address")} msg={errs.address} /></div>
            <label className="mt-4 block text-sm font-semibold text-navy-900">Notes for Aaron (optional)<textarea className={fieldClass} rows={3} placeholder="Feeding routine, gate codes, where the key is…" value={form.notes} onChange={set("notes")} /></label>
          </div>
        )}

        {step === 2 && items && (
          <div>
            <h3 className="text-xl font-semibold text-navy-900">Review and confirm</h3>
            <div className="mt-4 rounded-2xl border border-navy-900/10 bg-white text-sm" data-testid="review">
              <p className="rounded-t-2xl bg-gold-400/10 px-4 py-3 font-semibold text-navy-900" data-testid="review-summary">{items.length} visits over {dayCount} day{dayCount === 1 ? "" : "s"}</p>
              <div className="divide-y divide-navy-900/10">
                {byDay(items).map(([date, rows]) => (
                  <div key={date} className="px-4 py-2.5">
                    <p className="font-semibold text-navy-900">{dayShort(date)}</p>
                    {rows.map(({ it, i }) => <p key={i} className="mt-0.5 flex justify-between gap-3 text-navy-900/80"><span>{fmtTime(it.start_min)}–{fmtTime(it.start_min + LEN[it.service_id])} · {NAME[it.service_id]}</span><span className="shrink-0 text-right">{priceLine(it)}</span></p>)}
                  </div>
                ))}
              </div>
              <div className="flex justify-between gap-4 rounded-b-2xl bg-gold-400/10 px-4 py-3"><span className="font-semibold text-navy-900">Total</span><span className="font-semibold text-navy-900" data-testid="review-total">{money(planTotal)}</span></div>
            </div>
            {discountApplies && <div className="mt-3">{rateLine}</div>}
            <dl className="mt-4 divide-y divide-navy-900/10 rounded-2xl border border-navy-900/10 bg-white text-sm">
              {[["Where", form.address], ["Name", form.client_name], ["Phone", form.phone], ["Email", form.email], ["Dog", form.dog_name || "-"], ...(form.dog_age ? [["Dog's age", form.dog_age]] : []), ...(form.breed ? [["Breed / mix", form.breed]] : []), ...(form.health_notes ? [["Health / allergies", form.health_notes]] : []), ["Notes", form.notes || "None"]].map(([k, v]) => (
                <div key={k} className="flex justify-between gap-4 px-4 py-3"><dt className="shrink-0 text-navy-900/55">{k}</dt><dd className="text-right font-semibold text-navy-900">{v}</dd></div>
              ))}
            </dl>
            <p className="mt-4 text-sm leading-relaxed text-navy-900/65">All {items.length} visits are booked together and confirmed right away. No payment is taken online. You&apos;ll pay Aaron in person.</p>
          </div>
        )}
      </div>
      <div className="border-t border-navy-900/10 bg-white p-4">
        {tried && missing.length > 0 && step < 2 && <p role="alert" className="mb-3 text-center text-sm font-semibold text-red-600">{step === 0 && items ? "Please fix the times marked above." : "Please fill in the highlighted fields."}</p>}
        <div className="flex gap-3">
          <button type="button" onClick={step === 0 ? onExit : () => goStep(step - 1)} className={ghostBtn}>Back</button>
          {step < 2
            ? <button type="button" className={goldBtn + " flex-1"} onClick={next} disabled={checking}>{checking ? "Checking times…" : step === 0 && !items ? "Check times" : "Continue"}</button>
            : <button type="button" className={goldBtn + " flex-1"} disabled={status === "sending"} onClick={confirm}>{status === "sending" ? "Booking…" : "Confirm Booking"}</button>}
        </div>
      </div>
    </Card>
  );
}

function Req() {
  return <span className="text-red-600" aria-hidden="true">*</span>;
}
function FieldError({ show, msg }: { show: boolean; msg?: string }) {
  if (!show || !msg) return null;
  return <p className="mt-1.5 text-sm font-medium text-red-600">{msg}</p>;
}
