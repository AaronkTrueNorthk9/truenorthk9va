"use client";

import { type ReactNode, useState } from "react";

export default function Accordion({
  items,
  tone = "light",
}: {
  items: { title: string; description: ReactNode; bullets?: string[] }[];
  tone?: "light" | "dark";
}) {
  const [openIndex, setOpenIndex] = useState(-1);

  return (
    <div
      className={`divide-y ${
        tone === "dark" ? "divide-cream-50/15" : "divide-navy-900/10"
      }`}
    >
      {items.map((item, i) => {
        const open = i === openIndex;
        return (
          <div key={item.title}>
            <button
              type="button"
              onClick={() => setOpenIndex(open ? -1 : i)}
              aria-expanded={open}
              className={`flex w-full items-center justify-between gap-4 py-4 text-left font-serif text-lg transition-colors ${
                tone === "dark"
                  ? "text-cream-50 hover:text-gold-400"
                  : "text-navy-900 hover:text-gold-600"
              }`}
            >
              <span>{item.title}</span>
              <span
                className={`text-xl font-normal ${
                  tone === "dark" ? "text-gold-400" : "text-gold-600"
                }`}
              >
                {open ? "−" : "+"}
              </span>
            </button>
            <div
              inert={!open}
              className="grid overflow-hidden transition-all duration-200"
              style={{ gridTemplateRows: open ? "1fr" : "0fr" }}
            >
              <div className="min-h-0">
                <p
                  className={`text-sm leading-relaxed ${
                    tone === "dark" ? "text-cream-100/75" : "text-navy-900/70"
                  } ${item.bullets ? "pb-3" : "pb-5"}`}
                >
                  {item.description}
                </p>
                {item.bullets && (
                  <ul
                    className={`grid gap-1.5 pb-5 text-sm leading-relaxed sm:grid-cols-2 ${
                      tone === "dark" ? "text-cream-100/75" : "text-navy-900/70"
                    }`}
                  >
                    {item.bullets.map((bullet) => (
                      <li key={bullet} className="flex gap-2">
                        <span
                          className={
                            tone === "dark" ? "text-gold-400" : "text-gold-600"
                          }
                        >
                          &middot;
                        </span>
                        {bullet}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
