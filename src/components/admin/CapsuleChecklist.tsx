"use client";
import { useState } from "react";

export function Checklist({
  name,
  items,
  initial,
  emptyText,
}: {
  name: string;
  items: { id: string; label: string; hint?: string }[];
  initial: string[];
  emptyText: string;
}) {
  const [checked, setChecked] = useState(new Set(initial));
  const all = items.length > 0 && checked.size === items.length;
  const toggle = (id: string) =>
    setChecked((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  if (items.length === 0) return <p className="text-tinta/70">{emptyText}</p>;
  return (
    <div className="flex flex-col gap-2">
      <button
        type="button"
        onClick={() => setChecked(all ? new Set() : new Set(items.map((i) => i.id)))}
        className="btn-soft w-fit"
      >
        {all ? "Quitar todas" : "Elegir todas"}
      </button>
      <ul className="grid gap-2 sm:grid-cols-2">
        {items.map((i) => (
          <li key={i.id}>
            <label
              className={`flex cursor-pointer items-start gap-3 rounded-2xl border-2 p-3 text-lg transition ${
                checked.has(i.id) ? "border-brand bg-brand/5" : "border-brand/10 bg-white"
              }`}
            >
              <input
                type="checkbox"
                name={name}
                value={i.id}
                checked={checked.has(i.id)}
                onChange={() => toggle(i.id)}
                className="mt-1 size-5 accent-brand"
              />
              <span className="leading-snug">
                <span className="font-bold">{i.label}</span>
                {i.hint && <span className="block text-sm text-tinta/60">{i.hint}</span>}
              </span>
            </label>
          </li>
        ))}
      </ul>
    </div>
  );
}
