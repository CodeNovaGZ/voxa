import { Category, CreateCategory, UpdateCategory } from "@voxa/shared";
import { putCategory } from "../../../lib/src/db";
import { listCategories } from "../../../lib/src/categories";
import { HttpError } from "../../../lib/src/http";

// "Mascotas y más" -> "MASCOTAS_Y_MAS"
function toId(name: string): string {
  return name
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, "_")
    .replace(/^_|_$/g, "")
    .slice(0, 40);
}

export async function createCategory(userId: string, data: CreateCategory): Promise<Category> {
  const id = toId(data.name);
  if (!id) throw new HttpError(400, "El nombre debe tener letras o números");

  const existing = await listCategories(userId);
  if (existing.some((c) => c.id === id || c.name.toLowerCase() === data.name.trim().toLowerCase())) {
    throw new HttpError(409, "Ya existe una categoría con ese nombre");
  }

  const category: Category = {
    id,
    userId,
    name: data.name.trim(),
    color: data.color,
    icon: data.icon ?? null,
    createdAt: new Date().toISOString(),
  };
  try {
    await putCategory(userId, category, true);
  } catch (err) {
    if ((err as Error).name === "ConditionalCheckFailedException") {
      throw new HttpError(409, "Ya existe una categoría con ese nombre");
    }
    throw err;
  }
  return { ...category, isDefault: false };
}

export async function updateCategory(userId: string, id: string, changes: UpdateCategory): Promise<Category> {
  const current = (await listCategories(userId)).find((c) => c.id === id);
  if (!current) throw new HttpError(404, "Categoría no encontrada");

  const { isDefault, ...base } = current;
  const updated: Category = {
    ...base,
    ...Object.fromEntries(Object.entries(changes).filter(([, v]) => v !== undefined)),
    createdAt: base.createdAt || new Date().toISOString(),
  };
  await putCategory(userId, updated);
  return { ...updated, isDefault };
}
