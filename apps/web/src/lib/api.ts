import { auth } from './auth'

// Cliente de la API de Voxa (API Gateway → Lambdas → DynamoDB/Bedrock).
// Vite solo expone al navegador las variables que empiezan con VITE_.
const API_URL = import.meta.env.VITE_API_URL as string | undefined

// ─── Tipos (lo que responden las Lambdas) ─────────────────────────────────────

export interface Transaction {
  id: string
  type: 'EXPENSE' | 'INCOME'
  amount: number
  currency: string
  categoryId: string
  description?: string | null
  date: string
  createdAt: string
  updatedAt: string
}

export interface TransactionInput {
  amount: number
  categoryId: string
  description?: string | null
  date: string
}

export interface Category {
  id: string
  name: string
  color: string
  icon?: string | null
  isDefault?: boolean
}

export interface BudgetStatus {
  id: string
  categoryId: string
  limit: number
  currency: string
  period: 'MONTHLY' | 'WEEKLY' | 'YEARLY'
  spent: number
  remaining: number
  percentUsed: number
  status: 'OK' | 'WARNING' | 'EXCEEDED'
}

export interface Summary {
  month: string
  totalSpent: number
  transactionCount: number
  totalBudget: number
  budgetRemaining: number
  dailyAverage: number
  daysInMonth: number
  byCategory: Array<{
    categoryId: string
    name: string
    color: string
    icon: string | null
    total: number
    percent: number
  }>
  daily: Array<{ date: string; total: number }>
  nearLimit: BudgetStatus[]
}

export interface Insight {
  id: string
  type: 'BUDGET_EXCEEDED' | 'BUDGET_PACE' | 'CATEGORY_SHARE_CHANGE' | 'TOP_CATEGORY'
  severity: 'INFO' | 'WARNING' | 'ALERT'
  title: string
  explanation: string
  data: Record<string, number | string>
}

export interface InsightsResponse {
  month: string
  generatedBy: 'bedrock' | 'rules'
  insights: Insight[]
}

// ─── Petición genérica ────────────────────────────────────────────────────────

async function request<T>(path: string, options: { method?: string; body?: unknown } = {}): Promise<T> {
  if (!API_URL) throw new Error('Falta VITE_API_URL en apps/web/.env')

  // Token de la sesión (se renueva solo si está por vencer). Sin sesión, el panel vuelve al login.
  const token = await auth.getIdToken()
  if (!token) throw new Error('Tu sesión terminó. Inicia sesión de nuevo')

  let res: Response
  try {
    res = await fetch(`${API_URL}${path}`, {
      method: options.method ?? 'GET',
      headers: {
        Authorization: `Bearer ${token}`,
        ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      },
      body: options.body ? JSON.stringify(options.body) : undefined,
    })
  } catch {
    throw new Error('No se pudo conectar con el servidor. Revisa tu conexión.')
  }

  if (res.status === 401) {
    // El token ya no sirve: cerramos la sesión y el panel muestra el login
    await auth.signOut()
    throw new Error('Tu sesión terminó. Inicia sesión de nuevo')
  }

  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(data?.error ?? `Error del servidor (${res.status})`)
  return data as T
}

const qs = (params: Record<string, string | undefined>) => {
  const entries = Object.entries(params).filter(([, v]) => v) as [string, string][]
  return entries.length ? `?${new URLSearchParams(entries)}` : ''
}

// ─── Endpoints ────────────────────────────────────────────────────────────────

export const api = {
  summary: (month: string) => request<Summary>(`/summary${qs({ month })}`),
  insights: (month: string) => request<InsightsResponse>(`/insights${qs({ month })}`),

  transactions: (filters: { month: string; categoryId?: string; q?: string }) =>
    request<{ items: Transaction[]; count: number; total: number }>(`/transactions${qs(filters)}`),
  createTransaction: (body: TransactionInput) =>
    request<Transaction>('/transactions', { method: 'POST', body }),
  updateTransaction: (id: string, body: Partial<TransactionInput>) =>
    request<Transaction>(`/transactions/${encodeURIComponent(id)}`, { method: 'PATCH', body }),
  deleteTransaction: (id: string) =>
    request<{ deleted: boolean }>(`/transactions/${encodeURIComponent(id)}`, { method: 'DELETE' }),

  categories: () => request<{ items: Category[] }>('/categories'),
  createCategory: (body: { name: string; color: string; icon?: string | null }) =>
    request<Category>('/categories', { method: 'POST', body }),
  updateCategory: (id: string, body: { name?: string; color?: string; icon?: string | null }) =>
    request<Category>(`/categories/${encodeURIComponent(id)}`, { method: 'PATCH', body }),

  budgets: (month: string) => request<{ month: string; items: BudgetStatus[] }>(`/budgets${qs({ month })}`),
  createBudget: (body: { categoryId: string; limit: number }) =>
    request<BudgetStatus>('/budgets', { method: 'POST', body }),
  updateBudget: (categoryId: string, limit: number) =>
    request<BudgetStatus>(`/budgets/${encodeURIComponent(categoryId)}`, { method: 'PATCH', body: { limit } }),
  deleteBudget: (categoryId: string) =>
    request<{ deleted: boolean }>(`/budgets/${encodeURIComponent(categoryId)}`, { method: 'DELETE' }),
}
