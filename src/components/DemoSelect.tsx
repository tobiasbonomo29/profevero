"use client";

export function DemoSelect({
  id,
  options,
  defaultValue,
}: {
  id: string;
  options: { value: string; label: string }[];
  defaultValue: string;
}) {
  return (
    <select
      id={id}
      name="userId"
      defaultValue={defaultValue}
      onChange={(e) => e.currentTarget.form?.requestSubmit()}
      className="min-w-0 flex-1 rounded-lg bg-white/10 px-2 py-1.5 font-semibold text-white outline-none [&>option]:text-tinta"
    >
      {!defaultValue && <option value="">Elegí cómo ver la demo…</option>}
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          Ver como: {o.label}
        </option>
      ))}
    </select>
  );
}
