// SAMPLE DATA for the local preview only. Every row is flagged is_sample = 1 and names end in "(Sample)".
import type { Db, Stmt } from "./db";
import { addDays, nowLocal, weekday } from "./time";
import { serviceById } from "./services";

export async function seedSample(db: Db) {
  const today = nowLocal().date;
  const nextWd = (wd: number, after = 1) => { let d = addDays(today, after); while (weekday(d) !== wd) d = addDays(d, 1); return d; };
  const people = [
    ["Megan Carter (Sample)", "540-555-0142", "megan.sample@example.com", "Biscuit", "Lee's Hill, Fredericksburg"],
    ["Jordan Ellis (Sample)", "540-555-0178", "jordan.sample@example.com", "Ranger", "Aquia Harbour, Stafford"],
    ["Priya Shah (Sample)", "540-555-0113", "priya.sample@example.com", "Luna", "Old Mill Park, Fredericksburg"],
    ["Tom Becker (Sample)", "540-555-0190", "tom.sample@example.com", "Duke", "Spotsylvania Courthouse"],
    ["Alicia Gomez (Sample)", "540-555-0127", "alicia.sample@example.com", "Pepper", "Falmouth"],
    ["Chris Nolan (Sample)", "540-555-0166", "chris.sample@example.com", "Moose", "Tractor Supply, Rt 3"],
  ];
  const rows: [string, string, number, number][] = [ // service, date, start, person index
    ["private", addDays(today, 1), 9 * 60, 0],
    ["visit-30", addDays(today, 1), 12 * 60, 4],
    ["consult", addDays(today, 1), 15 * 60, 3],
    ["visit-60", addDays(today, 2), 8 * 60, 4],
    ["cgc-test", addDays(today, 3), 14 * 60, 5],
    ["private", addDays(today, 4), 16 * 60, 2],
    ["consult", addDays(today, 6), 13 * 60, 1],
  ];
  const stmts: Stmt[] = [];
  let n = 0;
  const add = (svc: string, date: string, start: number, p: number, idx = 1, count = 1, series = "sample-" + ++n) => {
    const s = serviceById(svc)!;
    const [name, phone, email, dog, addr] = people[p];
    stmts.push({ sql: "INSERT INTO bookings (series_id, series_index, series_count, service_id, date, start_min, end_min, client_name, phone, email, dog_name, address, notes, token, source, is_sample) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,1)",
      params: [series, idx, count, svc, date, start, start + s.minutes, name, phone, email, dog, addr, "Sample booking for the preview.", "sampletoken" + series, idx === 1 && p === 1 ? "manual" : "online"] });
  };
  for (const [svc, date, start, p] of rows) add(svc, date, start, p);
  // An 8-week course: every Tuesday 10 AM
  const tue = nextWd(2);
  for (let i = 0; i < 8; i++) add("foundation", addDays(tue, 7 * i), 600, 1, i + 1, 8, "sample-course");
  // CGC prep: every Thursday 5 PM
  const thu = nextWd(4);
  for (let i = 0; i < 3; i++) add("cgc-prep", addDays(thu, 7 * i), 17 * 60, 3, i + 1, 3, "sample-cgc");
  stmts.push({ sql: "INSERT INTO blocks (date, all_day, start_min, end_min, note, is_sample) VALUES (?,?,?,?,?,1)", params: [addDays(today, 7), 1, 0, 1440, "Sample: day off"] });
  stmts.push({ sql: "INSERT INTO blocks (date, all_day, start_min, end_min, note, is_sample) VALUES (?,?,?,?,?,1)", params: [addDays(today, 2), 0, 12 * 60, 14 * 60, "Sample: vet appointment"] });
  await db.batch(stmts);
}
