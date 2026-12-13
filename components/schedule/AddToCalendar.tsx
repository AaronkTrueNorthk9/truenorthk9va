"use client";
// "Add to Calendar" for the You're booked screens: opens the booking's .ics (iPhone shows Add to Calendar), plus a smaller Google Calendar link.
import { goldBtn } from "./ui";

export default function AddToCalendar({ token, google }: { token: string; google?: string | null }) {
  if (!token) return null;
  const ics = "/api/schedule/ics?token=" + encodeURIComponent(token);
  return (
    <div className="mt-5" data-testid="add-to-calendar">
      <a href={ics} className={goldBtn + " inline-flex w-full items-center justify-center no-underline"} data-testid="add-to-calendar-btn">📅&nbsp; Add to Calendar</a>
      <p className="mt-3 text-sm">
        <a href={google || ics} target={google ? "_blank" : undefined} rel={google ? "noopener noreferrer" : undefined} className="font-semibold text-gold-600 underline" data-testid="google-calendar-link">Google Calendar</a>
      </p>
    </div>
  );
}
