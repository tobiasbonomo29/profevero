import { categoryById } from "@/lib/categories";

export function CapsuleThumb({
  category,
  title,
  url,
  className = "",
}: {
  category: string;
  title: string;
  url: string | null;
  className?: string;
}) {
  const cat = categoryById(category);
  if (url) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={url} alt="" className={`aspect-video w-full object-cover ${className}`} />;
  }
  return (
    <div
      className={`relative flex aspect-video w-full items-center justify-center overflow-hidden bg-linear-to-br ${cat?.gradient ?? "from-turquesa to-brand"} ${className}`}
      aria-label={title}
    >
      <span className="absolute -right-6 -top-6 size-28 rounded-full bg-white/15" aria-hidden />
      <span className="absolute -bottom-10 -left-4 size-32 rounded-full bg-white/10" aria-hidden />
      <span className="text-5xl drop-shadow-sm" aria-hidden>{cat?.icon ?? "✨"}</span>
    </div>
  );
}
