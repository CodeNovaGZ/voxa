import { BedrockRuntimeClient, InvokeModelCommand } from "@aws-sdk/client-bedrock-runtime";
import { listTransactions } from "../../../lib/src/db";
import { listCategories } from "../../../lib/src/categories";
import { listBudgetStatus, spentByCategory } from "../../../lib/src/budgets";
import { daysInMonth, elapsedDays, monthRange, previousMonth } from "../../../lib/src/dates";

const bedrock = new BedrockRuntimeClient({ region: process.env.AWS_REGION || "us-east-2" });
const MODEL_ID = "us.anthropic.claude-haiku-4-5-20251001-v1:0";

type Severity = "INFO" | "WARNING" | "ALERT";

interface Insight {
  id: string;
  type: "BUDGET_EXCEEDED" | "BUDGET_PACE" | "CATEGORY_SHARE_CHANGE" | "TOP_CATEGORY";
  severity: Severity;
  title: string;
  explanation: string; // redactada por Bedrock (o texto de respaldo)
  data: Record<string, number | string>; // los números reales calculados aquí
}

const cop = (n: number) => "$" + Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");

// ─── 1. Calcular hallazgos (solo matemáticas, sin IA) ─────────────────────────

async function computeInsights(userId: string, month: string): Promise<Insight[]> {
  const prev = previousMonth(month);
  const [transactions, prevTransactions, categories] = await Promise.all([
    listTransactions(userId, monthRange(month)),
    listTransactions(userId, monthRange(prev)),
    listCategories(userId),
  ]);
  const budgets = await listBudgetStatus(userId, month, transactions);
  const name = (id: string) => categories.find((c) => c.id === id)?.name ?? id;

  const insights: Insight[] = [];
  const elapsed = elapsedDays(month);
  const totalDays = daysInMonth(month);

  // a) Presupuestos superados o que se van a superar al ritmo actual
  for (const b of budgets) {
    if (b.status === "EXCEEDED") {
      insights.push({
        id: `exceeded-${b.categoryId}`,
        type: "BUDGET_EXCEEDED",
        severity: "ALERT",
        title: `Superaste el presupuesto de ${name(b.categoryId)}`,
        explanation: `Llevas ${cop(b.spent)} de un límite de ${cop(b.limit)} (${b.percentUsed}%).`,
        data: {
          category: name(b.categoryId),
          spent: b.spent,
          limit: b.limit,
          percentUsed: b.percentUsed,
          amountOverLimit: b.spent - b.limit,
          percentOverLimit: Math.round((b.percentUsed - 100) * 10) / 10,
        },
      });
      continue;
    }
    // Proyección lineal: (gastado / días transcurridos) × días del mes.
    // Solo desde el día 3 para no sacar conclusiones con muy pocos datos.
    if (elapsed >= 3 && elapsed < totalDays && b.spent > 0) {
      const projected = Math.round((b.spent / elapsed) * totalDays);
      if (projected > b.limit) {
        insights.push({
          id: `pace-${b.categoryId}`,
          type: "BUDGET_PACE",
          severity: "WARNING",
          title: `Podrías superar el presupuesto de ${name(b.categoryId)}`,
          explanation: `A este ritmo cerrarías el mes en ${cop(projected)}, por encima del límite de ${cop(b.limit)}.`,
          data: {
            category: name(b.categoryId),
            spent: b.spent,
            limit: b.limit,
            projectedMonthEnd: projected,
            amountOverLimitProjected: projected - b.limit,
            daysElapsed: elapsed,
            daysRemaining: totalDays - elapsed,
            daysInMonth: totalDays,
          },
        });
      }
    }
  }

  const expenses = transactions.filter((t) => t.type === "EXPENSE");
  const total = expenses.reduce((s, t) => s + t.amount, 0);
  const byCat = spentByCategory(expenses);

  // b) Categoría cuya proporción del gasto cambió más que el mes anterior
  //    (comparamos proporciones, no montos, porque el mes actual puede estar a medias)
  const prevExpenses = prevTransactions.filter((t) => t.type === "EXPENSE");
  const prevTotal = prevExpenses.reduce((s, t) => s + t.amount, 0);
  if (total > 0 && prevTotal > 0) {
    const prevByCat = spentByCategory(prevExpenses);
    let best: { id: string; now: number; before: number } | null = null;
    for (const id of new Set([...byCat.keys(), ...prevByCat.keys()])) {
      const now = ((byCat.get(id) ?? 0) / total) * 100;
      const before = ((prevByCat.get(id) ?? 0) / prevTotal) * 100;
      if (!best || Math.abs(now - before) > Math.abs(best.now - best.before)) best = { id, now, before };
    }
    if (best && Math.abs(best.now - best.before) >= 10) {
      const up = best.now > best.before;
      insights.push({
        id: `share-${best.id}`,
        type: "CATEGORY_SHARE_CHANGE",
        severity: up ? "WARNING" : "INFO",
        title: `${name(best.id)} ${up ? "pesa más" : "pesa menos"} en tus gastos que el mes pasado`,
        explanation: `Pasó del ${Math.round(best.before)}% al ${Math.round(best.now)}% de tu gasto total.`,
        data: {
          category: name(best.id),
          percentOfTotalSpendingPreviousMonth: Math.round(best.before),
          percentOfTotalSpendingThisMonth: Math.round(best.now),
        },
      });
    }
  }

  // c) Categoría principal del mes
  if (expenses.length >= 2) {
    const [topId, topTotal] = [...byCat.entries()].sort((a, b) => b[1] - a[1])[0];
    const share = Math.round((topTotal / total) * 100);
    insights.push({
      id: `top-${topId}`,
      type: "TOP_CATEGORY",
      severity: "INFO",
      title: `${name(topId)} es tu principal gasto del mes`,
      explanation: `Representa el ${share}% de lo que has gastado (${cop(topTotal)} de ${cop(total)}).`,
      // Nombres explícitos: Bedrock confundía "share" con un porcentaje del presupuesto
      data: { category: name(topId), spentInCategory: topTotal, totalSpentThisMonth: total, percentOfTotalSpending: share },
    });
  }

  return insights;
}

// ─── 2. Bedrock redacta la explicación (sin inventar números) ─────────────────

const EXPLAIN_PROMPT = `Eres Voxa, un asistente financiero personal. Recibirás hallazgos ya calculados
sobre los gastos del usuario, en JSON. Para cada uno, escribe una explicación breve (máximo 2 frases)
en español, cercana y útil, con una sugerencia práctica cuando aplique.

REGLAS:
- Usa ÚNICAMENTE los números del campo "data". No calcules ni inventes cifras, tendencias ni comparaciones.
- Respeta el significado de cada campo: un porcentaje del gasto total (percentOfTotalSpending) NO es un
  porcentaje del presupuesto; el presupuesto solo aparece en los campos "limit".
- Escribe los montos en pesos colombianos con punto de miles, por ejemplo $32.000.
- Responde SOLO con un arreglo JSON: [{"id": "...", "explanation": "..."}], sin markdown ni texto adicional.`;

async function explainWithBedrock(insights: Insight[]): Promise<Map<string, string>> {
  const input = insights.map(({ id, type, title, data }) => ({ id, type, title, data }));
  const response = await bedrock.send(
    new InvokeModelCommand({
      modelId: MODEL_ID,
      contentType: "application/json",
      accept: "application/json",
      body: JSON.stringify({
        anthropic_version: "bedrock-2023-05-31",
        max_tokens: 1024,
        system: EXPLAIN_PROMPT,
        messages: [{ role: "user", content: JSON.stringify(input) }],
      }),
    })
  );
  const text: string = JSON.parse(new TextDecoder().decode(response.body)).content[0].text;
  const clean = text.replace(/^```(json)?\s*/i, "").replace(/```\s*$/, "").trim();
  const parsed = JSON.parse(clean) as Array<{ id: string; explanation: string }>;
  return new Map(
    parsed
      .filter((p) => typeof p?.id === "string" && typeof p?.explanation === "string")
      .map((p) => [p.id, p.explanation])
  );
}

export async function getInsights(userId: string, month: string) {
  const insights = await computeInsights(userId, month);
  if (insights.length === 0) {
    return { month, generatedBy: "rules", insights };
  }

  try {
    const explanations = await explainWithBedrock(insights);
    return {
      month,
      generatedBy: "bedrock",
      insights: insights.map((i) => ({ ...i, explanation: explanations.get(i.id) ?? i.explanation })),
    };
  } catch (err) {
    // Si Bedrock falla, devolvemos los textos calculados: el panel sigue funcionando
    console.error("[INSIGHTS] Bedrock falló, usando textos de respaldo:", err);
    return { month, generatedBy: "rules", insights };
  }
}
