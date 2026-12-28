import { formatDate } from "@/lib/dates";
import type { UsageReport } from "@/lib/types";

/** Pausas por semana (últimas 8). Barras simples, legibles en el celular. */
export function UsageChart({ report }: { report: UsageReport }) {
  const max = Math.max(1, ...report.weekly.map((w) => w.count));
  return (
    <figure>
      <div className="flex h-36 items-end gap-2" role="img" aria-label="Pausas por semana, últimas 8 semanas">
        {report.weekly.map((w, i) => (
          <div key={w.weekStart} className="flex h-full flex-1 flex-col items-center justify-end gap-1">
            <span className="text-xs font-bold text-tinta/70">{w.count || ""}</span>
            <div
              className={`w-full rounded-t-lg ${i === report.weekly.length - 1 ? "bg-brand" : "bg-turquesa/50"}`}
              style={{ height: `${Math.max(4, (w.count / max) * 100)}%` }}
              title={`Semana del ${formatDate(w.weekStart)}: ${w.count}`}
            />
          </div>
        ))}
      </div>
      <figcaption className="mt-2 flex justify-between text-xs text-tinta/60">
        <span>{formatDate(report.weekly[0].weekStart)}</span>
        <span>Esta semana</span>
      </figcaption>
    </figure>
  );
}

export function UsageSummary({ report, who }: { report: UsageReport; who: "empresa" | "particular" | "admin" }) {
  const verb = who === "particular" ? "hiciste" : "hicieron";
  const diff = report.thisMonth - report.lastMonth;
  return (
    <div className="flex flex-col gap-5">
      <div className="grid grid-cols-3 gap-3 text-center">
        <Stat label="Este mes" value={report.thisMonth} />
        <Stat label="Mes pasado" value={report.lastMonth} />
        <Stat label="En total" value={report.total} />
      </div>
      {report.lastMonth > 0 && (
        <p className="font-semibold text-tinta/80">
          {diff >= 0 ? `📈 Este mes ${verb} ${diff} pausas más que el anterior.` : `Este mes van ${-diff} pausas menos que el anterior. ¡A moverse!`}
        </p>
      )}
      <UsageChart report={report} />
      {report.topCapsules.length > 0 && (
        <div>
          <p className="font-extrabold">Las más hechas este mes</p>
          <ol className="mt-2 flex flex-col gap-1">
            {report.topCapsules.map((t, i) => (
              <li key={t.capsuleId} className="flex justify-between gap-3">
                <span>{i + 1}. {t.title}</span>
                <span className="font-bold text-brand">{t.count}</span>
              </li>
            ))}
          </ol>
        </div>
      )}
    </div>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-2xl bg-crema p-3">
      <p className="text-3xl font-extrabold text-brand">{value}</p>
      <p className="text-sm font-bold text-tinta/65">{label}</p>
    </div>
  );
}
