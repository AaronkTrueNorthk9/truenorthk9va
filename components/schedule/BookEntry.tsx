"use client";
// /book entry: the normal booking flow, with Multi-Day Dog Sitting as one more choice under Dog Sitting.
import { useState } from "react";
import BookingFlow from "./BookingFlow";
import MultiDayFlow from "./MultiDayFlow";

type Service = Parameters<typeof BookingFlow>[0]["services"][number];

export default function BookEntry({ services, initialService, startMultiDay }: { services: Service[]; initialService: string | null; startMultiDay: boolean }) {
  const [multi, setMulti] = useState(startMultiDay);
  if (multi) return <MultiDayFlow onExit={() => setMulti(false)} />;
  return <BookingFlow key={initialService ?? "all"} services={services} initialService={initialService} onPickMultiDay={() => setMulti(true)} />;
}
