import Link from "next/link";
import { categoryById } from "@/lib/categories";
import { isNew } from "@/lib/dates";
import type { AssignedCapsule } from "@/lib/types";
import { CapsuleThumb } from "./CapsuleThumb";

export function CapsuleCard({
  capsule,
  thumbUrl,
  viewed,
}: {
  capsule: AssignedCapsule;
  thumbUrl: string | null;
  viewed: boolean;
}) {
  return (
    <Link
      href={`/capsula/${capsule.id}`}
      className="card group w-full overflow-hidden transition hover:-translate-y-0.5 focus-visible:outline-3 focus-visible:outline-turquesa"
    >
      <div className="relative">
        <CapsuleThumb category={capsule.category} title={capsule.title} url={thumbUrl} />
        <span className="absolute bottom-3 right-3 rounded-full bg-black/55 px-3 py-1 text-sm font-bold text-white">
          {capsule.durationMinutes} min
        </span>
        <div className="absolute left-3 top-3 flex gap-2">
          {isNew(capsule.assignedAt) && (
            <span className="rounded-full bg-manteca px-3 py-1 text-xs font-extrabold uppercase tracking-wide text-tinta">
              Nueva
            </span>
          )}
          {viewed && (
            <span className="rounded-full bg-white/90 px-3 py-1 text-xs font-extrabold text-brand">✓ Vista</span>
          )}
        </div>
      </div>
      <div className="p-5">
        <p className="text-sm font-bold text-turquesa">{categoryById(capsule.category)?.label}</p>
        <h3 className="mt-1 text-lg font-extrabold leading-snug text-tinta group-hover:text-brand">{capsule.title}</h3>
      </div>
    </Link>
  );
}
