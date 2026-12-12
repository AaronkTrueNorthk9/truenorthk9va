"use client";
import Image from "next/image";
import type { ReactNode } from "react";

export const fieldClass =
  "mt-2 min-h-12 w-full rounded-xl border border-navy-900/15 bg-white px-4 py-3 text-base text-navy-900 outline-none placeholder:text-navy-900/35 focus:border-gold-600";
export const goldBtn = "min-h-12 rounded-full bg-gold-500 px-6 text-base font-medium text-navy-950 disabled:opacity-40";
export const ghostBtn = "min-h-12 rounded-full border border-navy-900/20 bg-white px-6 text-sm font-semibold text-navy-900";

export function Card({ subtitle, children }: { subtitle?: string; children: ReactNode }) {
  return (
    <div className="overflow-hidden rounded-3xl border border-navy-900/10 bg-cream-50 shadow-[0_24px_70px_rgba(10,14,26,0.08)]">
      <div className="flex items-center gap-3 bg-navy-900 px-5 py-4">
        <Image src="/truenorthk9logoflattenednotext.svg" alt="" width={44} height={44} className="size-11 rounded-full bg-cream-50 p-1" />
        <div>
          <p className="text-base font-semibold text-cream-50">True North K9</p>
          <p className="text-xs text-cream-50/70">{subtitle ?? "Fredericksburg, VA · We come to you"}</p>
        </div>
      </div>
      {children}
    </div>
  );
}

export function Steps({ labels, step, onSelect }: { labels: string[]; step: number; onSelect?: (i: number) => void }) {
  return (
    <ol className="flex border-b border-navy-900/10 bg-white text-center text-[11px] font-semibold" aria-label="Booking steps">
      {labels.map((label, i) => {
        const tone = i === step ? "border-gold-500 text-navy-900" : i < step ? "border-gold-500/40 text-navy-900/60" : "border-transparent text-navy-900/35";
        const inner = (<><span className="block text-[10px] font-normal">{i + 1}</span>{label}</>);
        return (
          <li key={label} className={"flex-1 border-b-[3px] " + tone} aria-current={i === step ? "step" : undefined}>
            {onSelect ? (
              <button type="button" onClick={() => onSelect(i)} aria-label={"Step " + (i + 1) + ": " + label}
                className="block min-h-12 w-full cursor-pointer px-1 py-3 transition-colors hover:bg-gold-400/15 hover:text-navy-900 active:bg-gold-400/30 focus-visible:bg-gold-400/15 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-gold-600">
                {inner}
              </button>
            ) : (
              <span className="block px-1 py-3">{inner}</span>
            )}
          </li>
        );
      })}
    </ol>
  );
}

export const fmtTime = (min: number) => {
  const h = Math.floor(min / 60), m = min % 60;
  return (h % 12 === 0 ? 12 : h % 12) + ":" + String(m).padStart(2, "0") + " " + (h < 12 ? "AM" : "PM");
};
const utc = (d: string) => new Date(d + "T12:00:00Z");
export const fmtDate = (d: string, o: Intl.DateTimeFormatOptions = { weekday: "long", month: "long", day: "numeric" }) => utc(d).toLocaleDateString("en-US", { ...o, timeZone: "UTC" });
export const addDays = (d: string, n: number) => new Date(utc(d).getTime() + n * 86400000).toISOString().slice(0, 10);
export const durationLabel = (m: number) => (m >= 60 ? m / 60 + " hr" : m + " min");
