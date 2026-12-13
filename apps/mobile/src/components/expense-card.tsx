import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

import type { PendingExpense } from '@/services/api';

// Las categorías vienen del backend en inglés (FOOD, TRANSPORT...): aquí las traducimos.
const CATEGORIES: Record<string, { label: string; emoji: string }> = {
  FOOD: { label: 'Alimentación', emoji: '🍽️' },
  TRANSPORT: { label: 'Transporte', emoji: '🚗' },
  ENTERTAINMENT: { label: 'Entretenimiento', emoji: '🎬' },
  HEALTH: { label: 'Salud', emoji: '💊' },
  EDUCATION: { label: 'Educación', emoji: '📚' },
  SHOPPING: { label: 'Compras', emoji: '🛍️' },
  SERVICES: { label: 'Servicios', emoji: '💡' },
  OTHER: { label: 'Otros', emoji: '📦' },
};

export function formatCOP(value: number): string {
  // 32000 -> "$32.000" (sin depender del soporte de Intl del teléfono)
  return '$' + Math.round(value).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

function formatDate(date?: string | null): string {
  if (!date) return 'Hoy';
  const [y, m, d] = date.split('-').map(Number);
  const target = new Date(y, m - 1, d);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const diffDays = Math.round((today.getTime() - target.getTime()) / 86_400_000);
  if (diffDays === 0) return 'Hoy';
  if (diffDays === 1) return 'Ayer';
  const months = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
  return `${d} ${months[m - 1]} ${y}`;
}

interface Props {
  expenses: PendingExpense[];
  status: 'pending' | 'saved' | 'updated' | 'cancelled';
  /** Solo la tarjeta pendiente más reciente muestra los botones */
  showActions?: boolean;
  busy?: boolean;
  onConfirm?: () => void;
  onCancel?: () => void;
}

function categoryOf(expense: PendingExpense) {
  return (
    CATEGORIES[expense.category ?? ''] ?? {
      label: expense.category ?? 'Sin categoría',
      emoji: '❔',
    }
  );
}

export function ExpenseCard({ expenses, status, showActions, busy, onConfirm, onCancel }: Props) {
  const multiple = expenses.length > 1;
  const missingAmount = expenses.some((e) => !e.amount);
  const total = expenses.reduce((sum, e) => sum + (e.amount ?? 0), 0);
  const title =
    status === 'updated'
      ? '✏️ Gasto corregido'
      : status === 'saved'
      ? multiple ? `✅ ${expenses.length} gastos registrados` : '✅ Gasto registrado'
      : status === 'cancelled'
        ? '✖️ Cancelado'
        : multiple ? `📝 ${expenses.length} gastos · ¿Es correcto?` : '📝 ¿Es correcto?';

  return (
    <View style={[styles.card, status === 'cancelled' && styles.cancelled]}>
      <View style={styles.headerRow}>
        <Text style={styles.title}>{title}</Text>
      </View>

      {multiple ? (
        // Varios gastos: una fila por gasto y el total al final
        <>
          {expenses.map((expense, i) => {
            const category = categoryOf(expense);
            return (
              <View key={i} style={[styles.item, i > 0 && styles.itemDivider]}>
                <View style={styles.itemText}>
                  <Text style={styles.itemTitle} numberOfLines={1}>
                    {category.emoji} {expense.description || category.label}
                  </Text>
                  <Text style={styles.itemMeta}>
                    {category.label} · {formatDate(expense.date)}
                  </Text>
                </View>
                <Text style={styles.itemAmount}>{expense.amount ? formatCOP(expense.amount) : '¿Monto?'}</Text>
              </View>
            );
          })}
          <View style={[styles.row, styles.totalRow]}>
            <Text style={styles.totalLabel}>Total</Text>
            <Text style={styles.totalValue}>{formatCOP(total)}</Text>
          </View>
        </>
      ) : (
        // Un solo gasto: monto grande y detalle
        <>
          <Text style={styles.amount}>{expenses[0]?.amount ? formatCOP(expenses[0].amount) : 'Monto no indicado'}</Text>
          <Row label="Categoría" value={`${categoryOf(expenses[0]).emoji} ${categoryOf(expenses[0]).label}`} />
          {!!expenses[0]?.description && <Row label="Descripción" value={expenses[0].description} />}
          <Row label="Fecha" value={formatDate(expenses[0]?.date)} />
        </>
      )}

      {status === 'pending' && showActions && (
        <>
          <View style={styles.actions}>
            {busy ? (
              <ActivityIndicator color="#6366f1" />
            ) : (
              <>
                <TouchableOpacity style={[styles.button, styles.cancelButton]} onPress={onCancel}>
                  <Text style={styles.cancelText}>Cancelar</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.button, styles.confirmButton, missingAmount && styles.disabled]}
                  onPress={onConfirm}
                  disabled={missingAmount}
                >
                  <Text style={styles.confirmText}>{multiple ? 'Confirmar todos' : 'Confirmar'}</Text>
                </TouchableOpacity>
              </>
            )}
          </View>
          <Text style={styles.hint}>
            {multiple
              ? 'O dime qué corregir: “el almuerzo fueron 20.000”, “quita el segundo”…'
              : 'O dime qué corregir: “fueron 35.000”, “es transporte”…'}
          </Text>
        </>
      )}
    </View>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.row}>
      <Text style={styles.rowLabel}>{label}</Text>
      <Text style={styles.rowValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    alignSelf: 'flex-start',
    width: '85%',
    backgroundColor: '#fff',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    padding: 12,
    marginBottom: 8,
    gap: 6,
  },
  cancelled: {
    opacity: 0.5,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  title: {
    fontSize: 13,
    fontWeight: '600',
    color: '#4b5563',
  },
  amount: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#1f2937',
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
  },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 6,
  },
  itemDivider: {
    borderTopWidth: 1,
    borderTopColor: '#f3f4f6',
  },
  itemText: {
    flex: 1,
  },
  itemTitle: {
    fontSize: 14,
    fontWeight: '500',
    color: '#1f2937',
  },
  itemMeta: {
    fontSize: 12,
    color: '#6b7280',
  },
  itemAmount: {
    fontSize: 15,
    fontWeight: '600',
    color: '#1f2937',
  },
  totalRow: {
    borderTopWidth: 1,
    borderTopColor: '#e5e7eb',
    paddingTop: 8,
  },
  totalLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: '#4b5563',
  },
  totalValue: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1f2937',
  },
  rowLabel: {
    fontSize: 13,
    color: '#6b7280',
  },
  rowValue: {
    fontSize: 13,
    color: '#1f2937',
    flexShrink: 1,
    textAlign: 'right',
  },
  actions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 8,
    marginTop: 6,
    minHeight: 36,
  },
  button: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
  },
  cancelButton: {
    backgroundColor: '#f3f4f6',
  },
  confirmButton: {
    backgroundColor: '#6366f1',
  },
  disabled: {
    opacity: 0.4,
  },
  cancelText: {
    color: '#374151',
    fontWeight: '600',
  },
  confirmText: {
    color: '#fff',
    fontWeight: '600',
  },
  hint: {
    fontSize: 11,
    color: '#9ca3af',
  },
});
