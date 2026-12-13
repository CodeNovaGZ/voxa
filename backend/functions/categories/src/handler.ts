import { CreateCategorySchema, UpdateCategorySchema } from "@voxa/shared";
import { json, parseBody, pathId } from "../../../lib/src/http";
import { createRouter, USER_ID } from "../../../lib/src/router";
import { listCategories } from "../../../lib/src/categories";
import { createCategory, updateCategory } from "./categories";

export const handler = createRouter("CATEGORIES", {
  "GET /categories": async () => json(200, { items: await listCategories(USER_ID) }),

  "POST /categories": async (event) =>
    json(201, await createCategory(USER_ID, parseBody(event, CreateCategorySchema))),

  "PATCH /categories/{id}": async (event) =>
    json(200, await updateCategory(USER_ID, pathId(event), parseBody(event, UpdateCategorySchema))),
});
