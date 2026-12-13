import { Category } from "@voxa/shared";
import { listStoredCategories } from "./db";
import { HttpError } from "./http";

// Las 8 categorías que Bedrock conoce (ver el prompt de la Lambda chat).
// Vienen "de fábrica": el usuario puede cambiarles nombre, color o ícono.
const DEFAULT_CATEGORIES: Array<Pick<Category, "id" | "name" | "color" | "icon">> = [
  { id: "FOOD", name: "Alimentación", color: "#f97316", icon: "🍽️" },
  { id: "TRANSPORT", name: "Transporte", color: "#3b82f6", icon: "🚗" },
  { id: "ENTERTAINMENT", name: "Entretenimiento", color: "#a855f7", icon: "🎬" },
  { id: "HEALTH", name: "Salud", color: "#ef4444", icon: "💊" },
  { id: "EDUCATION", name: "Educación", color: "#14b8a6", icon: "📚" },
  { id: "SHOPPING", name: "Compras", color: "#ec4899", icon: "🛍️" },
  { id: "SERVICES", name: "Servicios", color: "#eab308", icon: "💡" },
  { id: "OTHER", name: "Otros", color: "#6b7280", icon: "📦" },
];

export const DEFAULT_IDS = new Set(DEFAULT_CATEGORIES.map((c) => c.id));

/** Predeterminadas (con los cambios del usuario) + las que el usuario creó. */
export async function listCategories(userId: string): Promise<Category[]> {
  const stored = await listStoredCategories(userId);
  const storedById = new Map(stored.map((c) => [c.id, c]));

  const defaults: Category[] = DEFAULT_CATEGORIES.map((c) => ({
    ...c,
    userId,
    createdAt: "",
    ...storedById.get(c.id),
    isDefault: true,
  }));
  const custom = stored
    .filter((c) => !DEFAULT_IDS.has(c.id))
    .map((c) => ({ ...c, isDefault: false }))
    .sort((a, b) => a.name.localeCompare(b.name, "es"));

  return [...defaults, ...custom];
}

export async function requireCategory(userId: string, categoryId: string): Promise<Category> {
  const category = (await listCategories(userId)).find((c) => c.id === categoryId);
  if (!category) throw new HttpError(400, `La categoría "${categoryId}" no existe`);
  return category;
}

