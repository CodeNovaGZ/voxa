import { z } from "zod";

// ─── Intenciones que Bedrock puede detectar ───────────────────────────────────

export const IntentSchema = z.enum([
  "ADD_EXPENSE",
  "GET_EXPENSES",
  "GET_BUDGET",
  "CREATE_BUDGET",
  "UPDATE_EXPENSE",
  "DELETE_EXPENSE",
  "DELETE_BUDGET",
  "UNKNOWN",
]);

export type Intent = z.infer<typeof IntentSchema>;

// ─── Respuesta estructurada que devuelve Bedrock ──────────────────────────────
// Todos los campos opcionales aceptan null porque Claude puede devolver null
// cuando un campo no aplica para la intención detectada.

// Un gasto tal como lo interpreta Bedrock (los campos pueden faltar si el usuario no los dijo)
export const ExpenseItemSchema = z.object({
  amount: z.number().positive().nullable().optional(),
  currency: z.string().nullable().optional(),
  category: z.string().nullable().optional(),
  description: z.string().nullable().optional(),
  date: z.string().nullable().optional(),
});

export type ExpenseItem = z.infer<typeof ExpenseItemSchema>;

export const BedrockResponseSchema = z.object({
  intent: IntentSchema,
  // ADD_EXPENSE: uno o varios gastos ("32.000 en gasolina y 18.000 en almuerzo")
  expenses: z.array(ExpenseItemSchema).nullable().optional(),
  // Resto de intenciones (presupuestos): un solo monto/categoría
  amount: z.number().positive().nullable().optional(),
  currency: z.string().nullable().optional().default("COP"),
  category: z.string().nullable().optional(),
  description: z.string().nullable().optional(),
  date: z.string().nullable().optional(),
  // GET_EXPENSES: rango de fechas ya resuelto por el modelo ("esta semana" -> lunes..hoy)
  date_from: z.string().nullable().optional(),
  date_to: z.string().nullable().optional(),
  // UPDATE_EXPENSE / DELETE_EXPENSE: palabras con las que el usuario identifica el gasto ("la gasolina"); null = el último
  target_description: z.string().nullable().optional(),
  // DELETE_EXPENSE con varios: los últimos N ("borra los últimos 3") o varios por nombre ("el café y el taxi")
  count: z.number().int().positive().nullable().optional(),
  target_descriptions: z.array(z.string()).nullable().optional(),
  // CREATE_BUDGET con varios presupuestos ("100 mil para transporte y 300 mil para comida")
  budgets: z
    .array(z.object({ category: z.string().nullable().optional(), amount: z.number().positive().nullable().optional() }))
    .nullable()
    .optional(),
  // DELETE_BUDGET con varias categorías ("el de servicios y el de alimentación")
  categories: z.array(z.string()).nullable().optional(),
  needs_confirmation: z.boolean().default(false),
  response_message: z.string(),
});

export type BedrockResponse = z.infer<typeof BedrockResponseSchema>;

// ─── Transacción ──────────────────────────────────────────────────────────────

export const TransactionTypeSchema = z.enum(["EXPENSE", "INCOME"]);

export const CreateTransactionSchema = z.object({
  amount: z.number().positive({ message: "El monto debe ser mayor a 0" }),
  currency: z.string().default("COP"),
  type: TransactionTypeSchema.default("EXPENSE"),
  categoryId: z.string().min(1, { message: "La categoría es requerida" }),
  description: z.string().nullable().optional(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, {
    message: "La fecha debe tener formato YYYY-MM-DD",
  }),
});

export type CreateTransaction = z.infer<typeof CreateTransactionSchema>;

export const TransactionSchema = CreateTransactionSchema.extend({
  id: z.string(),
  userId: z.string(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export type Transaction = z.infer<typeof TransactionSchema>;

// Editar un movimiento: todos los campos son opcionales, pero al menos uno es obligatorio
export const UpdateTransactionSchema = CreateTransactionSchema.partial().refine(
  (d) => Object.values(d).some((v) => v !== undefined),
  { message: "Envía al menos un campo para actualizar" }
);

export type UpdateTransaction = z.infer<typeof UpdateTransactionSchema>;

// ─── Categoría ────────────────────────────────────────────────────────────────

export const CreateCategorySchema = z.object({
  name: z.string().min(1, { message: "El nombre es requerido" }),
  color: z.string().default("#6366f1"),
  icon: z.string().nullable().optional(),
});

export type CreateCategory = z.infer<typeof CreateCategorySchema>;

export const CategorySchema = CreateCategorySchema.extend({
  id: z.string(),
  userId: z.string(),
  createdAt: z.string(),
});

export type Category = z.infer<typeof CategorySchema> & { isDefault?: boolean };

export const UpdateCategorySchema = z
  .object({
    name: z.string().min(1, { message: "El nombre no puede estar vacío" }).optional(),
    color: z.string().optional(),
    icon: z.string().nullable().optional(),
  })
  .refine((d) => Object.values(d).some((v) => v !== undefined), {
    message: "Envía al menos un campo para actualizar",
  });

export type UpdateCategory = z.infer<typeof UpdateCategorySchema>;

// ─── Presupuesto ──────────────────────────────────────────────────────────────

export const BudgetPeriodSchema = z.enum(["MONTHLY", "WEEKLY", "YEARLY"]);

export const CreateBudgetSchema = z.object({
  categoryId: z.string().min(1, { message: "La categoría es requerida" }),
  limit: z.number().positive({ message: "El límite debe ser mayor a 0" }),
  currency: z.string().default("COP"),
  period: BudgetPeriodSchema.default("MONTHLY"),
});

export type CreateBudget = z.infer<typeof CreateBudgetSchema>;

export const BudgetSchema = CreateBudgetSchema.extend({
  id: z.string(),
  userId: z.string(),
  spent: z.number().default(0),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export type Budget = z.infer<typeof BudgetSchema>;

export const UpdateBudgetSchema = z.object({
  limit: z.number().positive({ message: "El límite debe ser mayor a 0" }),
});

export type UpdateBudget = z.infer<typeof UpdateBudgetSchema>;

// Presupuesto con el gasto del mes ya calculado por el backend
export interface BudgetStatus {
  id: string; // = categoryId (un presupuesto mensual por categoría)
  categoryId: string;
  limit: number;
  currency: string;
  period: "MONTHLY" | "WEEKLY" | "YEARLY";
  spent: number;
  remaining: number;
  percentUsed: number; // 0-100+ (puede pasar de 100)
  status: "OK" | "WARNING" | "EXCEEDED"; // WARNING desde el 80%
}

// ─── Insight ──────────────────────────────────────────────────────────────────

export const InsightSchema = z.object({
  id: z.string(),
  userId: z.string(),
  finding: z.string(),
  explanation: z.string(),
  period: z.string(),
  createdAt: z.string(),
});

export type Insight = z.infer<typeof InsightSchema>;

// ─── Chat ─────────────────────────────────────────────────────────────────────

// Gasto que Voxa interpretó pero que todavía espera confirmación del usuario.
// La app lo guarda y lo reenvía con el siguiente mensaje, porque la Lambda
// no recuerda nada entre una petición y otra.
export const PendingExpenseSchema = ExpenseItemSchema;

export type PendingExpense = z.infer<typeof PendingExpenseSchema>;

// Presupuesto a medias: Voxa preguntó por la categoría o el monto que faltaba
// (action "create") o cuál presupuesto borrar (action "delete")
export const PendingBudgetSchema = z.object({
  action: z.enum(["create", "delete"]).default("create"),
  amount: z.number().positive().nullable().optional(),
  category: z.string().nullable().optional(),
});

export type PendingBudget = z.infer<typeof PendingBudgetSchema>;

export const ChatMessageSchema = z
  .object({
    message: z.string().default(""),
    // Gastos pendientes de la pregunta anterior (si los hay).
    // Se acepta también un objeto suelto por compatibilidad con versiones anteriores de la app.
    pending: z
      .union([z.array(PendingExpenseSchema).min(1), PendingExpenseSchema])
      .nullable()
      .optional()
      .transform((p) => (p ? (Array.isArray(p) ? p : [p]) : null)),
    // Presupuesto pendiente de la pregunta anterior ("¿para qué categoría?")
    pendingBudget: PendingBudgetSchema.nullable().optional(),
    // true = el usuario tocó "Confirmar": guardar `pending` sin pasar por Bedrock
    confirm: z.boolean().optional(),
  })
  .refine((d) => (d.confirm ? !!d.pending : d.message.trim().length > 0), {
    message: "El mensaje no puede estar vacío",
  });

export type ChatMessage = z.infer<typeof ChatMessageSchema>;

export const ChatResponseSchema = z.object({
  message: z.string(),
  intent: IntentSchema,
  data: z.record(z.unknown()).optional(),
  needs_confirmation: z.boolean().default(false),
});

export type ChatResponse = z.infer<typeof ChatResponseSchema>;
