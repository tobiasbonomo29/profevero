import { addDays, monthKey, previousMonthKey, todayAR, weekStart } from "./dates";
import type { UsageReport } from "./types";

/** Arma el reporte de uso a partir de las pausas registradas. */
export function buildUsageReport(
  events: { capsuleId: string; viewedAt: string }[],
  titles: Map<string, string>,
  now: Date = new Date(),
): UsageReport {
  const thisKey = monthKey(now);
  const lastKey = previousMonthKey(thisKey);
  const currentWeek = weekStart(todayAR(now));
  const weeks = Array.from({ length: 8 }, (_, i) => addDays(currentWeek, -7 * (7 - i)));
  const weekly = new Map(weeks.map((w) => [w, 0]));
  const byCapsule = new Map<string, number>();
  let thisMonth = 0;
  let lastMonth = 0;

  for (const e of events) {
    const day = todayAR(new Date(e.viewedAt));
    const key = day.slice(0, 7);
    if (key === thisKey) thisMonth++;
    else if (key === lastKey) lastMonth++;
    const w = weekStart(day);
    if (weekly.has(w)) weekly.set(w, weekly.get(w)! + 1);
    if (key === thisKey) byCapsule.set(e.capsuleId, (byCapsule.get(e.capsuleId) ?? 0) + 1);
  }

  return {
    thisMonth,
    lastMonth,
    total: events.length,
    weekly: weeks.map((w) => ({ weekStart: w, count: weekly.get(w)! })),
    topCapsules: [...byCapsule.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([capsuleId, count]) => ({ capsuleId, title: titles.get(capsuleId) ?? "Cápsula borrada", count })),
  };
}
