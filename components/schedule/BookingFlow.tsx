"use client";
// Client booking flow: service -> open times -> details -> confirmed. Times come from /api/schedule/availability,
// which already removes Aaron's blocked time, existing bookings (+ travel buffer), short notice and far-future dates.
import { useEffect, useRef, useState } from "react";
import { CGC_PUBLIC_PLACE_NOTE, CGC_PLACES } from "@/lib/schedule/services";
import { Card, Steps, fieldClass, goldBtn, ghostBtn, fmtDate, fmtTime, addDays, durationLabel } from "./ui";
import SlotPicker, { type Day } from "./SlotPicker";
import AddToCalendar from "./AddToCalendar";

type Service = { id: string; group: string; name: string; price: string; minutes: number; weeks: number; note?: string; publicPlace?: boolean };

export default function BookingFlow({ services, initialService = null, onPickMultiDay }: { services: Service[]; initialService?: string | null; onPickMultiDay?: () => void }) {
  const preselected = services.find((s) => s.id === initialService) ?? null;
  const [step, setStep] = useState(preselected ? 1 : 0);
  const [service, setService] = useState<Service | null>(preselected);
  const [days, setDays] = useState<Day[] | null>(null);
  const [slot, setSlot] = useState<{ date: string; start: number } | null>(null);
  const [form, setForm] = useState({ client_name: "", phone: "", email: "", dog_name: "", dog_age: "", breed: "", health_notes: "", address: "", notes: "" });
  // CGC Test only: where to meet (stored in the address field).
  const [place, setPlace] = useState("");
  const [placeDetail, setPlaceDetail] = useState("");
  const [otherPlace, setOtherPlace] = useState("");
  const isCgcTest = !!service?.publicPlace;
  function placeText(p = place, detail = placeDetail, other = otherPlace) {
    if (p === "other") return other.trim() ? "Other: " + other.trim() : "";
    if (!p) return "";
    return detail.trim() ? p + " (" + detail.trim() + ")" : p;
  }
  function choosePlace(p: string, detail = placeDetail, other = otherPlace) {
    setPlace(p); setPlaceDetail(detail); setOtherPlace(other);
    setForm((f) => ({ ...f, address: placeText(p, detail, other) }));
  }
  useEffect(() => { if (preselected) loadTimes(preselected); }, []); // eslint-disable-line react-hooks/exhaustive-deps -- load times for the preselected service
  const [status, setStatus] = useState<"idle" | "sending" | "done">("idle");
  const [cal, setCal] = useState<{ token: string; google: string | null }>({ token: "", google: null });
  const [error, setError] = useState("");

  async function loadTimes(s: Service) {
    setDays(null);
    const r = await fetch("/api/schedule/availability?service=" + s.id, { cache: "no-store" });
    setDays((await r.json()).days ?? []);
  }
  async function pick(s: Service) {
    // Switching between the CGC Test (public-place choice) and another service clears the location.
    if (!!s.publicPlace !== !!service?.publicPlace) { setForm((f) => ({ ...f, address: "" })); setPlace(""); setPlaceDetail(""); setOtherPlace(""); }
    setService(s); setSlot(null); goStep(1); await loadTimes(s);
  }

  async function confirm() {
    if (!service || !slot) { goStep(service ? 1 : 0, true); return; }
    if (detailsMissing()) { goStep(2, true); return; }
    setStatus("sending"); setError("");
    const r = await fetch("/api/schedule/book", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...form, service_id: service.id, date: slot.date, start_min: slot.start }) });
    const data = await r.json().catch(() => ({}));
    if (r.ok) { setCal({ token: data.token ?? "", google: data.google ?? null }); setStatus("done"); return; }
    setStatus("idle");
    const msg = data.error ?? "Something went wrong. Please try again.";
    // Slot taken: go back to Time but keep the message so the client sees why.
    if (r.status === 409) { setSlot(null); goStep(1, false, msg); await loadTimes(service); return; }
    setError(msg);
    setErrorCount((n) => n + 1);
  }
  const set = (k: keyof typeof form) => (e: { target: { value: string } }) => setForm({ ...form, [k]: e.target.value });
  // Required-field hints: Continue stays tappable; tapping it with something missing highlights the fields instead of moving on.
  const [tried, setTried] = useState(false);
  // After moving to another step: "top" scrolls to the top of the booking form, "error" scrolls to the first missing field.
  const scrollAfter = useRef<null | "top" | "error">(null);
  const [navCount, setNavCount] = useState(0);
  const errs: Record<string, string> = {};
  if (step === 1 && !slot) errs.slot = "Please pick a time";
  if (step === 2) {
    if (!form.client_name.trim()) errs.client_name = "Please enter your name";
    const digits = form.phone.replace(/\D/g, "").length;
    if (!form.phone.trim()) errs.phone = "Please enter your phone number";
    else if (digits < 10 || digits > 15) errs.phone = "Please enter a valid phone number";
    if (!form.email.trim()) errs.email = "Please enter your email";
    else if (!/^\S+@\S+\.\S+$/.test(form.email.trim())) errs.email = "Please enter a valid email address";
    if (isCgcTest) {
      if (!place) errs.place = "Please choose a place";
      else if (place === "other" && !otherPlace.trim()) errs.other = "Please enter the dog-friendly place";
    } else if (!form.address.trim()) errs.address = "Please enter your address or meeting spot";
  }
  const order = ["slot", "client_name", "phone", "email", "address", "place", "other"];
  const missing = order.filter((k) => errs[k]);
  const shown = (k: string) => tried && !!errs[k];
  const hasErrors = tried && missing.length > 0;
  function goToField(k: string) {
    const box = document.querySelector<HTMLElement>(`[data-field="${k}"]`);
    if (!box) return;
    box.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "center" });
    const target = (box.matches("input, textarea, select, button") ? box : box.querySelector<HTMLElement>("input, textarea, select, button"));
    target?.focus({ preventScroll: true });
  }
  function scrollFormTop() {
    const el = document.getElementById("booking");
    if (!el) return;
    const header = document.querySelector("header");
    const offset = (header ? header.getBoundingClientRect().height : 0) + 12;
    const top = el.getBoundingClientRect().top + window.scrollY - offset;
    window.scrollTo({ top: Math.max(0, top), behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  }
  // Move to a step; optionally show that step's missing-field highlights.
  function goStep(target: number, showErrors = false, keepError = "") {
    scrollAfter.current = showErrors ? "error" : "top";
    setError(keepError);
    setTried(showErrors);
    setStep(target);
    setNavCount((n) => n + 1);
  }
  useEffect(() => {
    const mode = scrollAfter.current;
    if (!mode) return;
    scrollAfter.current = null;
    // Wait for the new step to render.
    requestAnimationFrame(() => requestAnimationFrame(() => {
      if (mode === "top") { scrollFormTop(); return; }
      const first = document.querySelector<HTMLElement>("#booking [aria-invalid=true]")?.closest<HTMLElement>("[data-field]")?.getAttribute("data-field");
      if (first) goToField(first);
      else scrollFormTop();
    }));
  }, [navCount]);
  // Success screen: scroll so the top of the booking card sits below the sticky header, and focus the heading.
  useEffect(() => {
    if (status !== "done") return;
    requestAnimationFrame(() => requestAnimationFrame(() => {
      scrollFormTop();
      document.getElementById("booked-heading")?.focus({ preventScroll: true });
    }));
  }, [status]);
  // Booking error shown on the Confirm step: scroll to the top so the message is visible.
  const [errorCount, setErrorCount] = useState(0);
  useEffect(() => {
    if (!errorCount) return;
    requestAnimationFrame(() => requestAnimationFrame(() => {
      scrollFormTop();
      document.querySelector<HTMLElement>("#booking [role=alert]")?.focus({ preventScroll: true });
    }));
  }, [errorCount]);
  // Details problems regardless of which step is showing (used when jumping with the step bar).
  function detailsMissing(): boolean {
    const digits = form.phone.replace(/\D/g, "").length;
    if (!form.client_name.trim() || !form.phone.trim() || digits < 10 || digits > 15) return true;
    if (!form.email.trim() || !/^\S+@\S+\.\S+$/.test(form.email.trim())) return true;
    if (isCgcTest) return !place || (place === "other" && !otherPlace.trim());
    return !form.address.trim();
  }
  // First step that still needs something: 0 service, 1 time, 2 details, 3 = everything done.
  function firstIncomplete(): number {
    if (!service) return 0;
    if (!slot) return 1;
    if (detailsMissing()) return 2;
    return 3;
  }
  function jumpTo(target: number) {
    if (target === step) { scrollFormTop(); return; }
    if (target < step) { goStep(target); return; } // going back is always allowed and keeps entered data
    const limit = firstIncomplete();
    if (target <= limit) { goStep(target); return; }
    goStep(limit, true); // can't go further yet: land on the first incomplete step and highlight what's missing
  }
  function next() {
    if (missing.length) {
      setTried(true);
      const first = missing[0];
      requestAnimationFrame(() => goToField(first));
      return;
    }
    goStep(step + 1);
  }
  function back() { goStep(step - 1); }
  const bad = (k: string) => (shown(k) ? " !border-red-600 ring-2 ring-red-500/30" : "");

  if (status === "done" && service && slot) {
    return (
      <Card>
        <div role="status" className="p-6 text-center">
          <span className="mx-auto flex size-14 items-center justify-center rounded-full bg-gold-400/25 text-2xl text-gold-600" aria-hidden="true">✓</span>
          <h3 id="booked-heading" tabIndex={-1} className="mt-5 text-2xl font-semibold text-navy-900 outline-none">You&apos;re booked!</h3>
          <p className="mt-3 text-base font-semibold text-navy-900">{service.name}</p>
          <p className="mt-1 text-sm text-navy-900/75">{service.weeks > 1 ? "Every " + fmtDate(slot.date, { weekday: "long" }) + " at " + fmtTime(slot.start) + " for " + service.weeks + " weeks, starting " + fmtDate(slot.date, { month: "long", day: "numeric" }) : fmtDate(slot.date) + " at " + fmtTime(slot.start)}</p>
          <p className="mt-1 text-sm text-navy-900/75">{form.address}</p>
          <p className="mt-4 text-sm leading-relaxed text-navy-900/70">A confirmation is on its way to {form.email}, with a link to cancel or reschedule. You&apos;ll also get a reminder the day before.</p>
          <AddToCalendar token={cal.token} google={cal.google} />
          <p className="mt-3 text-sm text-navy-900/70">No payment online. You&apos;ll pay Aaron ({service.price}) in person.</p>
        </div>
      </Card>
    );
  }

  return (
    <Card>
      <Steps labels={["Service", "Time", "Your details", "Confirm"]} step={step} onSelect={jumpTo} />
      <div className="p-5">
        {error && <p tabIndex={-1} className="mb-4 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700 outline-none" role="alert">{error}</p>}
        {step === 0 && (
          <div>
            <h3 className="text-xl font-semibold text-navy-900">Choose a service</h3>
            {["Dog Training", "Dog Sitting"].map((g) => (
              <div key={g} className="mt-5">
                <p className="text-xs font-semibold uppercase tracking-widest text-gold-600">{g}</p>
                <div className="mt-3 space-y-3">
                  {services.filter((s) => s.group === g).map((s) => (
                    <button key={s.id} type="button" onClick={() => pick(s)} className="flex min-h-14 w-full items-start justify-between gap-4 rounded-2xl border border-navy-900/12 bg-white p-4 text-left hover:border-gold-500">
                      <span>
                        <span className="block text-[15px] font-semibold leading-snug text-navy-900">{s.name}</span>
                        <span className="mt-1 block text-xs text-navy-900/60">{s.weeks > 1 ? s.weeks + " weekly sessions · " + durationLabel(s.minutes) + " each" : durationLabel(s.minutes)}</span>
                        {s.note && <span className="mt-2 block text-xs leading-relaxed text-navy-900/60">{s.note}</span>}
                        {s.publicPlace && <span className="mt-2 block text-xs leading-relaxed text-navy-900/75">{CGC_PUBLIC_PLACE_NOTE}</span>}
                      </span>
                      <span className="shrink-0 text-base font-semibold text-navy-900">{s.price}</span>
                    </button>
                  ))}
                  {g === "Dog Sitting" && onPickMultiDay && (
                    <button type="button" onClick={onPickMultiDay} className="flex min-h-14 w-full items-start justify-between gap-4 rounded-2xl border border-navy-900/12 bg-white p-4 text-left hover:border-gold-500">
                      <span>
                        <span className="block text-[15px] font-semibold leading-snug text-navy-900">Multi-Day Dog Sitting</span>
                        <span className="mt-1 block text-xs text-navy-900/60">Several days in a row, one or more visits a day</span>
                        <span className="mt-2 block text-xs leading-relaxed text-navy-900/60">Pick your days and visits once. Book 3 or more days for the multi-day rate.</span>
                      </span>
                      <span className="shrink-0 text-right text-base font-semibold text-navy-900">$20 / $40<span className="block text-[11px] font-normal text-navy-900/60">per visit, 3+ days</span></span>
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
        {step === 1 && service && (
          <div>
            <div className="flex items-center justify-between gap-3 rounded-xl bg-gold-400/15 px-4 py-3 text-sm text-navy-900"><span><span className="font-semibold">{service.name}</span> · {durationLabel(service.minutes)}{service.weeks > 1 ? " × " + service.weeks + " weeks" : ""} · {service.price}</span><button type="button" onClick={() => { setSlot(null); goStep(0); }} className="min-h-10 shrink-0 rounded-full border border-navy-900/20 bg-white px-4 text-xs font-semibold text-navy-900">Change service</button></div>
            <h3 className="mt-5 text-xl font-semibold text-navy-900">Pick a time <Req /></h3>
            <RequiredHint />
            <p className="mt-1 text-sm text-navy-900/60">{service.weeks > 1 ? "Only times open every week for all " + service.weeks + " weeks are shown." : "Only times Aaron is actually free are shown."}</p>
            {service.publicPlace && <p className="mt-3 rounded-xl border border-gold-600/40 bg-gold-400/10 px-4 py-3 text-sm leading-relaxed text-navy-900/85">{CGC_PUBLIC_PLACE_NOTE}</p>}
            <div data-field="slot" tabIndex={-1} aria-invalid={shown("slot") || undefined} className={"mt-1 rounded-2xl outline-none" + (shown("slot") ? " ring-2 ring-red-600 ring-offset-4 ring-offset-cream-50" : "")}>
              {days === null ? <p className="mt-6 text-sm text-navy-900/60">Loading open times…</p> : <SlotPicker days={days} weeks={service.weeks} value={slot} onChange={setSlot} />}
            </div>
            <FieldError show={shown("slot")} msg={errs.slot} />
          </div>
        )}
        {step === 2 && service && slot && (
          <div>
            <h3 className="text-xl font-semibold text-navy-900">Your details</h3>
            <RequiredHint />
            <p className="mt-1 text-sm text-navy-900/65">{service.name} · {fmtDate(slot.date, { weekday: "short", month: "short", day: "numeric" })} · {fmtTime(slot.start)}</p>
            {service.publicPlace && <p className="mt-3 rounded-xl border border-gold-600/40 bg-gold-400/10 px-4 py-3 text-sm leading-relaxed text-navy-900/85">{CGC_PUBLIC_PLACE_NOTE}</p>}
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
            {isCgcTest ? (
              <fieldset className="mt-4" data-field="place">
                <legend className="text-sm font-semibold text-navy-900">CGC evaluations are best done in public. Which place do you prefer? <Req /></legend>
                <div className={"mt-2 grid gap-2 rounded-2xl" + (shown("place") ? " ring-2 ring-red-600 ring-offset-4 ring-offset-cream-50" : "")} aria-invalid={shown("place") || undefined}>
                  {[...CGC_PLACES, "other"].map((p) => (
                    <label key={p} className={"flex min-h-12 cursor-pointer items-center gap-3 rounded-xl border bg-white px-4 py-3 text-sm text-navy-900 " + (place === p ? "border-gold-500 bg-gold-400/10" : "border-navy-900/12")}>
                      <input type="radio" name="cgcPlace" value={p} checked={place === p} onChange={() => choosePlace(p)} className="size-5 accent-[var(--color-gold-500)]" />
                      <span>{p === "other" ? "Other dog-friendly place" : p}</span>
                    </label>
                  ))}
                </div>
                <FieldError show={shown("place")} msg={errs.place} />
                {place && place !== "other" && (
                  <label className="mt-3 block text-sm font-semibold text-navy-900">Which location? (optional)<input className={fieldClass} placeholder="e.g. Route 3" value={placeDetail} onChange={(e) => choosePlace(place, e.target.value)} /></label>
                )}
                {place === "other" && (
                  <div data-field="other"><label className="mt-3 block text-sm font-semibold text-navy-900">Which dog-friendly place? <Req /><input className={fieldClass + bad("other")} aria-required="true" aria-invalid={shown("other") || undefined} placeholder="e.g. Old Town dog park" value={otherPlace} onChange={(e) => choosePlace("other", placeDetail, e.target.value)} /></label><FieldError show={shown("other")} msg={errs.other} /></div>
                )}
              </fieldset>
            ) : (
              <div data-field="address"><label className="mt-4 block text-sm font-semibold text-navy-900">Address or meeting spot <Req /><input className={fieldClass + bad("address")} autoComplete="street-address" aria-required="true" aria-invalid={shown("address") || undefined} placeholder="Your home address, or a park or store" value={form.address} onChange={set("address")} /></label><FieldError show={shown("address")} msg={errs.address} /></div>
            )}
            <label className="mt-4 block text-sm font-semibold text-navy-900">Notes for Aaron (optional)<textarea className={fieldClass} rows={3} placeholder="What you'd like help with, gate codes…" value={form.notes} onChange={set("notes")} /></label>
          </div>
        )}
        {step === 3 && service && slot && (
          <div>
            <h3 className="text-xl font-semibold text-navy-900">Review and confirm</h3>
            <dl className="mt-4 divide-y divide-navy-900/10 rounded-2xl border border-navy-900/10 bg-white text-sm">
              {[["Service", service.name],
                ["When", service.weeks > 1 ? fmtDate(slot.date, { weekday: "long" }) + "s at " + fmtTime(slot.start) : fmtDate(slot.date) + " at " + fmtTime(slot.start)],
                ...(service.weeks > 1 ? [["Dates", Array.from({ length: service.weeks }, (_, i) => fmtDate(addDays(slot.date, 7 * i), { month: "short", day: "numeric" })).join(", ")]] : []),
                ["Where", form.address], ["Name", form.client_name], ["Phone", form.phone], ["Email", form.email], ["Dog", form.dog_name || "-"], ...(form.dog_age ? [["Dog's age", form.dog_age]] : []), ...(form.breed ? [["Breed / mix", form.breed]] : []), ...(form.health_notes ? [["Health / allergies", form.health_notes]] : []), ["Notes", form.notes || "None"]].map(([k, v]) => (
                <div key={k} className="flex justify-between gap-4 px-4 py-3"><dt className="shrink-0 text-navy-900/55">{k}</dt><dd className="text-right font-semibold text-navy-900">{v}</dd></div>
              ))}
              <div className="flex justify-between gap-4 bg-gold-400/10 px-4 py-3"><dt className="font-semibold text-navy-900">Price</dt><dd className="font-semibold text-navy-900">{service.price}</dd></div>
            </dl>
            <p className="mt-4 text-sm leading-relaxed text-navy-900/65">No payment is taken online. You&apos;ll pay Aaron in person.</p>
          </div>
        )}
      </div>
      {step > 0 && (
        <div className="border-t border-navy-900/10 bg-white p-4">
          {hasErrors && step < 3 && <p role="alert" className="mb-3 text-center text-sm font-semibold text-red-600">Please fill in the highlighted fields.</p>}
          <div className="flex gap-3">
          <button type="button" onClick={back} className={ghostBtn}>Back</button>
          {step < 3
            ? <button type="button" className={goldBtn + " flex-1"} onClick={next}>Continue</button>
            : <button type="button" className={goldBtn + " flex-1"} disabled={status === "sending"} onClick={confirm}>{status === "sending" ? "Booking…" : "Confirm Booking"}</button>}
          </div>
        </div>
      )}
    </Card>
  );
}

function Req() {
  return <span className="text-red-600" aria-hidden="true">*</span>;
}
function RequiredHint() {
  return <p className="mt-1 text-xs text-navy-900/60"><span className="text-red-600">*</span> Required</p>;
}
function FieldError({ show, msg }: { show: boolean; msg?: string }) {
  if (!show || !msg) return null;
  return <p className="mt-1.5 text-sm font-medium text-red-600">{msg}</p>;
}
