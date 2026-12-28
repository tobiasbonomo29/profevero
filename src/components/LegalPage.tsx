export function LegalPage({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <article className="mx-auto max-w-3xl px-5 py-12">
      <p className="mb-4 rounded-2xl bg-manteca/30 p-3 text-sm font-bold">
        Borrador para revisar con un/a abogado/a antes del lanzamiento. Completá los datos entre corchetes.
      </p>
      <h1 className="text-3xl font-extrabold text-brand">{title}</h1>
      <div className="mt-6 flex flex-col gap-4 text-lg leading-relaxed text-tinta/85 [&_h2]:mt-4 [&_h2]:text-xl [&_h2]:font-extrabold [&_h2]:text-tinta">
        {children}
      </div>
    </article>
  );
}
