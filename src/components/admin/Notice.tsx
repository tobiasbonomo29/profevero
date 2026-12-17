export function Notice({ state }: { state: { error?: string; message?: string } | null }) {
  if (state?.error)
    return <p role="alert" className="rounded-2xl bg-durazno/30 px-4 py-3 text-lg font-bold text-[#8a3a22]">{state.error}</p>;
  if (state?.message)
    return <p role="status" className="rounded-2xl bg-brand/10 px-4 py-3 text-lg font-bold text-brand">{state.message}</p>;
  return null;
}
