"use client";
import { useState } from "react";
import { addDays, fmtDate, fmtTime } from "./ui";

export type Day = { date: string; slots: number[] };

export default function SlotPicker({ days, weeks, value, onChange }: { days: Day[]; weeks: number; value: { date: string; start: number } | null; onChange: (v: { date: string; start: number }) => void }) {
  const [dayIdx, setDayIdx] = useState(() => Math.max(0, value ? days.findIndex((d) => d.date === value.date) : 0));
  if (!days.length) return <p className="mt-4 rounded-xl bg-white p-4 text-sm text-navy-900/70">No open times in the next 60 days. Please call or text Aaron at 540-847-5327.</p>;
  const day = days[dayIdx] ?? days[0];
  const ampm = [["Morning", (m: number) => m < 720], ["Afternoon", (m: number) => m >= 720 && m < 1020], ["Evening", (m: number) => m >= 1020]] as const;
  return (
    <div>
      <div className="-mx-1 mt-4 flex gap-2 overflow-x-auto px-1 pb-2" role="listbox" aria-label="Days with open times">
        {days.map((d, i) => (
          <button key={d.date} type="button" role="option" aria-selected={i === dayIdx} onClick={() => setDayIdx(i)}
            className={"min-h-16 w-16 shrink-0 rounded-2xl border text-center " + (i === dayIdx ? "border-gold-500 bg-gold-500 text-navy-950" : "border-navy-900/12 bg-white text-navy-900")}>
            <span className="block text-[11px] uppercase">{fmtDate(d.date, { weekday: "short" })}</span>
            <span className="block text-xl font-semibold leading-tight">{Number(d.date.slice(8))}</span>
            <span className="block text-[10px]">{fmtDate(d.date, { month: "short" })}</span>
          </button>
        ))}
      </div>
      <p className="mt-3 text-sm font-semibold text-navy-900">{fmtDate(day.date)} · {day.slots.length} open {day.slots.length === 1 ? "time" : "times"}</p>
      {ampm.map(([label, test]) => {
        const slots = day.slots.filter(test);
        if (!slots.length) return null;
        return (
          <div key={label} className="mt-3">
            <p className="text-xs font-semibold uppercase tracking-widest text-gold-600">{label}</p>
            <div className="mt-2 grid grid-cols-3 gap-2">
              {slots.map((s) => {
                const on = value?.date === day.date && value.start === s;
                return <button key={s} type="button" onClick={() => onChange({ date: day.date, start: s })} className={"min-h-12 rounded-xl border text-sm font-semibold " + (on ? "border-gold-500 bg-gold-500 text-navy-950" : "border-navy-900/15 bg-white text-navy-900")}>{fmtTime(s)}</button>;
              })}
            </div>
          </div>
        );
      })}
      {weeks > 1 && value && (
        <div className="mt-4 rounded-xl bg-gold-400/15 p-4 text-sm text-navy-900">
          <p className="font-semibold">Your {weeks} weekly sessions, all at {fmtTime(value.start)}:</p>
          <p className="mt-1 leading-relaxed text-navy-900/75">{Array.from({ length: weeks }, (_, i) => fmtDate(addDays(value.date, 7 * i), { month: "short", day: "numeric" })).join(" · ")}</p>
        </div>
      )}
    </div>
  );
}
