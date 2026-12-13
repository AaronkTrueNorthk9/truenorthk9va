// Public "Add to Calendar" file for one booking (or a whole multi-day group / course), found by the booking's own token.
import { getDb } from "@/lib/schedule/db";
import { buildIcs, calendarRows } from "@/lib/schedule/ics";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const token = new URL(req.url).searchParams.get("token") ?? "";
  const rows = await calendarRows(await getDb(), token);
  if (!rows.length) return new Response("Not found", { status: 404, headers: { "Cache-Control": "no-store" } });
  return new Response(buildIcs(rows), {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": 'inline; filename="true-north-k9.ics"',
      "Cache-Control": "no-store",
      "X-Robots-Tag": "noindex, nofollow",
    },
  });
}
