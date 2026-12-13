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
  expense: PendingExpense;
  status: 'pending' | 'saved' | 'cancelled';
  /** Solo la tarjeta pendiente más reciente muestra los botones */
  showActions?: boolean;
  busy?: boolean;
  onConfirm?: () => void;
  onCancel?: () => void;
}

export function ExpenseCard({ expense, status, showActions, busy, onConfirm, onCancel }: Props) {
  const category = CATEGORIES[expense.category ?? ''] ?? {
    label: expense.category ?? 'Sin categoría',
    emoji: '❔',
  };

  return (
    <View style={[styles.card, status === 'cancelled' && styles.cancelled]}>
      <View style={styles.headerRow}>
        <Text style={styles.title}>
          {status === 'saved' ? '✅ Gasto registrado' : status === 'cancelled' ? '✖️ Cancelado' : '📝 ¿Es correcto?'}
        </Text>
      </View>

      <Text style={styles.amount}>{expense.amount ? formatCOP(expense.amount) : 'Monto no indicado'}</Text>

      <Row label="Categoría" value={`${category.emoji} ${category.label}`} />
      {!!expense.description && <Row label="Descripción" value={expense.description} />}
      <Row label="Fecha" value={formatDate(expense.date)} />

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
                  style={[styles.button, styles.confirmButton, !expense.amount && styles.disabled]}
                  onPress={onConfirm}
                  disabled={!expense.amount}
                >
                  <Text style={styles.confirmText}>Confirmar</Text>
                </TouchableOpacity>
              </>
            )}
          </View>
          <Text style={styles.hint}>O dime qué corregir: “fueron 35.000”, “es transporte”…</Text>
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
