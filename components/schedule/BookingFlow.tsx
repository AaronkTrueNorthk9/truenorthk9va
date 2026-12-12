"use client";
// Client booking flow: service -> open times -> details -> confirmed. Times come from /api/schedule/availability,
// which already removes Aaron's blocked time, existing bookings (+ travel buffer), short notice and far-future dates.
import { useEffect, useState } from "react";
import { CGC_PUBLIC_PLACE_NOTE, CGC_PLACES } from "@/lib/schedule/services";
import { Card, Steps, fieldClass, goldBtn, ghostBtn, fmtDate, fmtTime, addDays, durationLabel } from "./ui";
import SlotPicker, { type Day } from "./SlotPicker";

type Service = { id: string; group: string; name: string; price: string; minutes: number; weeks: number; note?: string; publicPlace?: boolean };

export default function BookingFlow({ services, initialService = null }: { services: Service[]; initialService?: string | null }) {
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
  const [error, setError] = useState("");

  async function loadTimes(s: Service) {
    setDays(null);
    const r = await fetch("/api/schedule/availability?service=" + s.id, { cache: "no-store" });
    setDays((await r.json()).days ?? []);
  }
  async function pick(s: Service) {
    // Switching between the CGC Test (public-place choice) and another service clears the location.
    if (!!s.publicPlace !== !!service?.publicPlace) { setForm((f) => ({ ...f, address: "" })); setPlace(""); setPlaceDetail(""); setOtherPlace(""); }
    setService(s); setSlot(null); setStep(1); setError(""); await loadTimes(s);
  }

  async function confirm() {
    if (!service || !slot) return;
    setStatus("sending"); setError("");
    const r = await fetch("/api/schedule/book", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...form, service_id: service.id, date: slot.date, start_min: slot.start }) });
    const data = await r.json().catch(() => ({}));
    if (r.ok) { setStatus("done"); return; }
    setStatus("idle");
    setError(data.error ?? "Something went wrong. Please try again.");
    if (r.status === 409) { setSlot(null); setStep(1); await loadTimes(service); }
  }
  const set = (k: keyof typeof form) => (e: { target: { value: string } }) => setForm({ ...form, [k]: e.target.value });
  const detailsOk = form.client_name.trim() && form.phone.trim() && /^\S+@\S+\.\S+$/.test(form.email) && form.address.trim() && (!isCgcTest || (place && (place !== "other" || otherPlace.trim())));

  if (status === "done" && service && slot) {
    return (
      <Card>
        <div role="status" className="p-6 text-center">
          <span className="mx-auto flex size-14 items-center justify-center rounded-full bg-gold-400/25 text-2xl text-gold-600" aria-hidden="true">✓</span>
          <h3 className="mt-5 text-2xl font-semibold text-navy-900">You&apos;re booked!</h3>
          <p className="mt-3 text-base font-semibold text-navy-900">{service.name}</p>
          <p className="mt-1 text-sm text-navy-900/75">{service.weeks > 1 ? "Every " + fmtDate(slot.date, { weekday: "long" }) + " at " + fmtTime(slot.start) + " for " + service.weeks + " weeks, starting " + fmtDate(slot.date, { month: "long", day: "numeric" }) : fmtDate(slot.date) + " at " + fmtTime(slot.start)}</p>
          <p className="mt-1 text-sm text-navy-900/75">{form.address}</p>
          <p className="mt-4 text-sm leading-relaxed text-navy-900/70">A confirmation is on its way to {form.email}, with a link to cancel or reschedule. You&apos;ll also get a reminder the day before.</p>
          <p className="mt-3 text-sm text-navy-900/70">No payment online. You&apos;ll pay Aaron ({service.price}) in person.</p>
        </div>
      </Card>
    );
  }

  return (
    <Card>
      <Steps labels={["Service", "Time", "Your details", "Confirm"]} step={step} />
      <div className="p-5">
        {error && <p className="mb-4 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">{error}</p>}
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
                </div>
              </div>
            ))}
          </div>
        )}
        {step === 1 && service && (
          <div>
            <div className="flex items-center justify-between gap-3 rounded-xl bg-gold-400/15 px-4 py-3 text-sm text-navy-900"><span><span className="font-semibold">{service.name}</span> · {durationLabel(service.minutes)}{service.weeks > 1 ? " × " + service.weeks + " weeks" : ""} · {service.price}</span><button type="button" onClick={() => { setError(""); setSlot(null); setStep(0); }} className="min-h-10 shrink-0 rounded-full border border-navy-900/20 bg-white px-4 text-xs font-semibold text-navy-900">Change service</button></div>
            <h3 className="mt-5 text-xl font-semibold text-navy-900">Pick a time</h3>
            <p className="mt-1 text-sm text-navy-900/60">{service.weeks > 1 ? "Only times open every week for all " + service.weeks + " weeks are shown." : "Only times Aaron is actually free are shown."}</p>
            {service.publicPlace && <p className="mt-3 rounded-xl border border-gold-600/40 bg-gold-400/10 px-4 py-3 text-sm leading-relaxed text-navy-900/85">{CGC_PUBLIC_PLACE_NOTE}</p>}
            {days === null ? <p className="mt-6 text-sm text-navy-900/60">Loading open times…</p> : <SlotPicker days={days} weeks={service.weeks} value={slot} onChange={setSlot} />}
          </div>
        )}
        {step === 2 && service && slot && (
          <div>
            <h3 className="text-xl font-semibold text-navy-900">Your details</h3>
            <p className="mt-1 text-sm text-navy-900/65">{service.name} · {fmtDate(slot.date, { weekday: "short", month: "short", day: "numeric" })} · {fmtTime(slot.start)}</p>
            {service.publicPlace && <p className="mt-3 rounded-xl border border-gold-600/40 bg-gold-400/10 px-4 py-3 text-sm leading-relaxed text-navy-900/85">{CGC_PUBLIC_PLACE_NOTE}</p>}
            <label className="mt-4 block text-sm font-semibold text-navy-900">Full name<input className={fieldClass} autoComplete="name" value={form.client_name} onChange={set("client_name")} /></label>
            <label className="mt-4 block text-sm font-semibold text-navy-900">Mobile phone<input className={fieldClass} type="tel" inputMode="tel" autoComplete="tel" value={form.phone} onChange={set("phone")} /></label>
            <label className="mt-4 block text-sm font-semibold text-navy-900">Email<input className={fieldClass} type="email" autoComplete="email" value={form.email} onChange={set("email")} /></label>
            <label className="mt-4 block text-sm font-semibold text-navy-900">Dog&apos;s name (optional)<input className={fieldClass} value={form.dog_name} onChange={set("dog_name")} /></label>
            <div className="mt-4 grid grid-cols-2 gap-x-3 gap-y-2">
              <label className="self-end text-sm font-semibold text-navy-900">Dog&apos;s age (optional)</label>
              <label className="self-end text-sm font-semibold text-navy-900">Breed / mix (optional)</label>
              <input aria-label="Dog's age (optional)" className={fieldClass.replace("mt-2 ", "")} placeholder="e.g. 2 years" value={form.dog_age} onChange={set("dog_age")} />
              <input aria-label="Breed / mix (optional)" className={fieldClass.replace("mt-2 ", "")} value={form.breed} onChange={set("breed")} />
            </div>
            <label className="mt-4 block text-sm font-semibold text-navy-900">Health issues or food allergies (optional)<textarea className={fieldClass} rows={2} value={form.health_notes} onChange={set("health_notes")} /></label>
            {isCgcTest ? (
              <fieldset className="mt-4">
                <legend className="text-sm font-semibold text-navy-900">CGC evaluations are best done in public. Which place do you prefer?</legend>
                <div className="mt-2 grid gap-2">
                  {[...CGC_PLACES, "other"].map((p) => (
                    <label key={p} className={"flex min-h-12 cursor-pointer items-center gap-3 rounded-xl border bg-white px-4 py-3 text-sm text-navy-900 " + (place === p ? "border-gold-500 bg-gold-400/10" : "border-navy-900/12")}>
                      <input type="radio" name="cgcPlace" value={p} checked={place === p} onChange={() => choosePlace(p)} className="size-5 accent-[var(--color-gold-500)]" />
                      <span>{p === "other" ? "Other dog-friendly place" : p}</span>
                    </label>
                  ))}
                </div>
                {place && place !== "other" && (
                  <label className="mt-3 block text-sm font-semibold text-navy-900">Which location? (optional)<input className={fieldClass} placeholder="e.g. Route 3" value={placeDetail} onChange={(e) => choosePlace(place, e.target.value)} /></label>
                )}
                {place === "other" && (
                  <label className="mt-3 block text-sm font-semibold text-navy-900">Which dog-friendly place?<input className={fieldClass} placeholder="e.g. Old Town dog park" value={otherPlace} onChange={(e) => choosePlace("other", placeDetail, e.target.value)} /></label>
                )}
              </fieldset>
            ) : (
              <label className="mt-4 block text-sm font-semibold text-navy-900">Address or meeting spot<input className={fieldClass} autoComplete="street-address" placeholder="Your home address, or a park or store" value={form.address} onChange={set("address")} /></label>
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
        <div className="flex gap-3 border-t border-navy-900/10 bg-white p-4">
          <button type="button" onClick={() => { setError(""); setStep(step - 1); }} className={ghostBtn}>Back</button>
          {step < 3
            ? <button type="button" className={goldBtn + " flex-1"} disabled={(step === 1 && !slot) || (step === 2 && !detailsOk)} onClick={() => setStep(step + 1)}>Continue</button>
            : <button type="button" className={goldBtn + " flex-1"} disabled={status === "sending"} onClick={confirm}>{status === "sending" ? "Booking…" : "Confirm Booking"}</button>}
        </div>
      )}
    </Card>
  );
}
