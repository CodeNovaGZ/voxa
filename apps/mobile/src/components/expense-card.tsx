import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { Button } from '@/components/button';
import { Icon, type IconName } from '@/components/icon';
import { radius, space, useTheme, type Palette } from '@/theme';
import type { PendingExpense } from '@/services/api';

// Las categorías vienen del backend en inglés (FOOD, TRANSPORT...): aquí las traducimos.
const CATEGORIES: Record<string, string> = {
  FOOD: 'Alimentación',
  TRANSPORT: 'Transporte',
  ENTERTAINMENT: 'Entretenimiento',
  HEALTH: 'Salud',
  EDUCATION: 'Educación',
  SHOPPING: 'Compras',
  SERVICES: 'Servicios',
  OTHER: 'Otros',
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

function categoryOf(expense?: PendingExpense): { label: string; icon: IconName } {
  const key = expense?.category ?? '';
  return key in CATEGORIES
    ? { label: CATEGORIES[key], icon: key as IconName }
    : { label: key || 'Sin categoría', icon: 'unknown' };
}

type Status = 'pending' | 'saved' | 'updated' | 'deleted' | 'cancelled';

// Encabezado de la tarjeta según su estado: ícono + texto (nunca solo color)
const STATUS: Record<Status, { icon: IconName; color: keyof Palette; one: string; many: (n: number) => string }> = {
  pending: { icon: 'wave', color: 'brand', one: '¿Lo guardo así?', many: (n) => `${n} gastos, ¿los guardo así?` },
  saved: { icon: 'check', color: 'goodText', one: 'Gasto guardado', many: (n) => `${n} gastos guardados` },
  updated: { icon: 'edit', color: 'brand', one: 'Gasto corregido', many: (n) => `${n} gastos corregidos` },
  deleted: { icon: 'close', color: 'criticalText', one: 'Gasto borrado', many: (n) => `${n} gastos borrados` },
  cancelled: { icon: 'close', color: 'ink2', one: 'Cancelado', many: () => 'Cancelado' },
};

interface Props {
  expenses: PendingExpense[];
  status: Status;
  /** Solo la tarjeta pendiente más reciente muestra los botones */
  showActions?: boolean;
  busy?: boolean;
  onConfirm?: () => void;
  onCancel?: () => void;
}

function CategoryBadge({ icon }: { icon: IconName }) {
  const { c } = useTheme();
  return (
    <View style={[styles.badge, { backgroundColor: c.brandSoft }]}>
      <Icon name={icon} size={18} color={c.brand} />
    </View>
  );
}

export function ExpenseCard({ expenses, status, showActions, busy, onConfirm, onCancel }: Props) {
  const { c } = useTheme();
  const multiple = expenses.length > 1;
  const missingAmount = expenses.some((e) => !e.amount);
  const total = expenses.reduce((sum, e) => sum + (e.amount ?? 0), 0);
  const s = STATUS[status];
  const single = expenses[0];
  const category = categoryOf(single);

  return (
    <View
      style={[
        styles.card,
        { backgroundColor: c.surface, borderColor: c.line },
        (status === 'cancelled' || status === 'deleted') && styles.cancelled,
      ]}
    >
      <View style={styles.statusRow}>
        <Icon name={s.icon} size={16} color={c[s.color]} />
        <AppText variant="label" color={s.color}>
          {multiple ? s.many(expenses.length) : s.one}
        </AppText>
      </View>

      {multiple ? (
        // Varios gastos: una fila por gasto y el total al final
        <View>
          {expenses.map((expense, i) => {
            const cat = categoryOf(expense);
            return (
              <View key={i} style={[styles.item, i > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: c.line }]}>
                <CategoryBadge icon={cat.icon} />
                <View style={styles.itemText}>
                  <AppText variant="body" numberOfLines={1}>
                    {expense.description || cat.label}
                  </AppText>
                  <AppText variant="caption" color="ink2">
                    {cat.label}, {formatDate(expense.date).toLowerCase()}
                  </AppText>
                </View>
                <AppText variant="headline" style={styles.tabular} color={expense.amount ? 'ink' : 'criticalText'}>
                  {expense.amount ? formatCOP(expense.amount) : '¿Monto?'}
                </AppText>
              </View>
            );
          })}
          <View style={[styles.totalRow, { borderTopColor: c.line }]}>
            <AppText variant="label" color="ink2">
              Total
            </AppText>
            <AppText variant="title" style={styles.tabular}>
              {formatCOP(total)}
            </AppText>
          </View>
        </View>
      ) : (
        // Un solo gasto: el monto es lo principal
        <View style={styles.single}>
          <AppText variant="amount" color={single?.amount ? 'ink' : 'criticalText'}>
            {single?.amount ? formatCOP(single.amount) : 'Falta el monto'}
          </AppText>
          <View style={styles.meta}>
            <CategoryBadge icon={category.icon} />
            <View style={styles.itemText}>
              <AppText variant="body" numberOfLines={2}>
                {single?.description || category.label}
              </AppText>
              <AppText variant="caption" color="ink2">
                {single?.description ? `${category.label}, ` : ''}
                {formatDate(single?.date).toLowerCase()}
              </AppText>
            </View>
          </View>
        </View>
      )}

      {status === 'pending' && showActions && (
        <View style={styles.footer}>
          <View style={styles.actions}>
            <Button title="Cancelar" variant="secondary" onPress={onCancel} disabled={busy} style={styles.action} />
            <Button
              title={multiple ? 'Guardar todos' : 'Guardar'}
              icon="check"
              onPress={onConfirm}
              loading={busy}
              disabled={missingAmount}
              style={styles.primaryAction}
            />
          </View>
          <AppText variant="caption" color="ink2">
            {multiple
              ? 'O dime qué corregir: “el almuerzo fueron 20.000”, “quita el segundo”.'
              : 'O dime qué corregir: “fueron 35.000”, “es transporte”.'}
          </AppText>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    alignSelf: 'flex-start',
    width: '88%',
    borderRadius: radius.lg,
    borderCurve: 'continuous',
    borderWidth: StyleSheet.hairlineWidth,
    padding: space.lg,
    gap: space.md,
    boxShadow: '0 1px 2px rgba(21, 25, 35, 0.05)',
  },
  cancelled: {
    opacity: 0.55,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.xs + 2, // el ícono de 16 necesita un poco más de aire óptico
  },
  single: {
    gap: space.md,
  },
  meta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
  },
  badge: {
    width: 36,
    height: 36,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    paddingVertical: space.sm,
  },
  itemText: {
    flex: 1,
    gap: 2,
  },
  tabular: {
    fontVariant: ['tabular-nums'],
  },
  totalRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: space.md,
    marginTop: space.xs,
  },
  footer: {
    gap: space.sm,
  },
  actions: {
    flexDirection: 'row',
    gap: space.sm,
  },
  action: {
    flex: 1,
  },
  primaryAction: {
    flex: 1.4, // la acción principal pesa más que Cancelar
  },
});
