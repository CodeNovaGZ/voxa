import { CreateCategorySchema, UpdateCategorySchema } from "@voxa/shared";
import { json, parseBody, pathId } from "../../../lib/src/http";
import { createRouter } from "../../../lib/src/router";
import { listCategories } from "../../../lib/src/categories";
import { createCategory, updateCategory } from "./categories";

export const handler = createRouter("CATEGORIES", {
  "GET /categories": async (_event, userId) => json(200, { items: await listCategories(userId) }),

  "POST /categories": async (event, userId) =>
    json(201, await createCategory(userId, parseBody(event, CreateCategorySchema))),

  "PATCH /categories/{id}": async (event, userId) =>
    json(200, await updateCategory(userId, pathId(event), parseBody(event, UpdateCategorySchema))),
});
