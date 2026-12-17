import type { CategoryId } from "./types";

export interface Category {
  id: CategoryId;
  label: string;
  /** Gradiente para la miniatura cuando la cápsula no tiene imagen. */
  gradient: string;
  icon: string;
}

export const CATEGORIES: Category[] = [
  { id: "cuello-hombros", label: "Cuello y hombros", gradient: "from-turquesa to-brand", icon: "🙆" },
  { id: "espalda", label: "Espalda", gradient: "from-durazno to-[#e9806a]", icon: "🧘" },
  { id: "piernas", label: "Piernas y retorno venoso", gradient: "from-[#5fb3a8] to-turquesa", icon: "🦵" },
  { id: "manos", label: "Manos y muñecas", gradient: "from-manteca to-durazno", icon: "✋" },
  { id: "mindfulness", label: "Mindfulness", gradient: "from-[#9b8fd6] to-turquesa", icon: "🌿" },
];

export function categoryById(id: string): Category | undefined {
  return CATEGORIES.find((c) => c.id === id);
}

export function isCategoryId(id: string): id is CategoryId {
  return CATEGORIES.some((c) => c.id === id);
}

export function capsuleChecklistItems(
  capsules: { id: string; title: string; category: string; durationMinutes: number }[],
) {
  return capsules.map((c) => ({
    id: c.id,
    label: c.title,
    hint: `${categoryById(c.category)?.label ?? ""} · ${c.durationMinutes} min`,
  }));
}
