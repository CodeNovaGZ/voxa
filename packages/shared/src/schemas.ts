import { z } from "zod";

// ─── Intenciones que Bedrock puede detectar ───────────────────────────────────

export const IntentSchema = z.enum([
  "ADD_EXPENSE",
  "GET_EXPENSES",
  "GET_BUDGET",
  "CREATE_BUDGET",
  "UPDATE_EXPENSE",
  "UNKNOWN",
]);

export type Intent = z.infer<typeof IntentSchema>;

// ─── Respuesta estructurada que devuelve Bedrock ──────────────────────────────
// Todos los campos opcionales aceptan null porque Claude puede devolver null
// cuando un campo no aplica para la intención detectada.

export const BedrockResponseSchema = z.object({
  intent: IntentSchema,
  amount: z.number().positive().nullable().optional(),
  currency: z.string().nullable().optional().default("COP"),
  category: z.string().nullable().optional(),
  description: z.string().nullable().optional(),
  date: z.string().nullable().optional(),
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

export type Category = z.infer<typeof CategorySchema>;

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
export const PendingExpenseSchema = z.object({
  amount: z.number().positive().nullable().optional(),
  currency: z.string().nullable().optional(),
  category: z.string().nullable().optional(),
  description: z.string().nullable().optional(),
  date: z.string().nullable().optional(),
});

export type PendingExpense = z.infer<typeof PendingExpenseSchema>;

export const ChatMessageSchema = z
  .object({
    message: z.string().default(""),
    userId: z.string().default("001"), // temporal hasta tener Cognito
    // Gasto pendiente de la pregunta anterior (si lo hay)
    pending: PendingExpenseSchema.nullable().optional(),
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
