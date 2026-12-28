import type { Audience, CategoryId, Level } from "./types";

export interface Category {
  id: CategoryId;
  label: string;
  /** Gradiente para la miniatura cuando la cápsula no tiene imagen. */
  gradient: string;
  icon: string;
}

// Mindfulness y meditación quedan fuera del catálogo de videos: son presenciales.
export const CATEGORIES: Category[] = [
  { id: "cuello-hombros", label: "Cuello y hombros", gradient: "from-turquesa to-brand", icon: "🙆" },
  { id: "espalda", label: "Espalda", gradient: "from-durazno to-[#e9806a]", icon: "🧘" },
  { id: "piernas", label: "Piernas y retorno venoso", gradient: "from-[#5fb3a8] to-turquesa", icon: "🦵" },
  { id: "manos", label: "Manos y muñecas", gradient: "from-manteca to-durazno", icon: "✋" },
];

export function categoryById(id: string): Category | undefined {
  return CATEGORIES.find((c) => c.id === id);
}

export function isCategoryId(id: string): id is CategoryId {
  return CATEGORIES.some((c) => c.id === id);
}

export const LEVELS: { id: Level; label: string }[] = [
  { id: "inicial", label: "Inicial" },
  { id: "intermedio", label: "Intermedio" },
  { id: "avanzado", label: "Avanzado" },
];

export const LEVEL_RANK: Record<Level, number> = { inicial: 1, intermedio: 2, avanzado: 3 };

export function isLevel(v: string): v is Level {
  return v in LEVEL_RANK;
}

export function levelLabel(l: Level | null): string {
  return l ? LEVELS.find((x) => x.id === l)!.label : "Todos los niveles";
}

export const AUDIENCES: { id: Audience; label: string }[] = [
  { id: "todos", label: "Empresas y particulares" },
  { id: "empresas", label: "Solo empresas" },
  { id: "particulares", label: "Solo particulares" },
];

export function isAudience(v: string): v is Audience {
  return AUDIENCES.some((a) => a.id === v);
}

export const SERVICES = {
  mindfulness: {
    label: "Mindfulness y meditación",
    text: "Sesiones guiadas en persona para bajar el estrés del equipo. Solo presencial.",
    icon: "🌿",
  },
  "pausas-presenciales": {
    label: "Pausas activas en tu oficina",
    text: "La profe va a tu empresa y guía la pausa con todo el equipo.",
    icon: "🏢",
  },
} as const;

export const DAY_PACKS = [1, 2, 4, 8];
