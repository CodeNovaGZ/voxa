import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppText } from '@/components/app-text';
import { Rufo, type RufoMood } from '@/components/rufo';
import { radius, space, useTheme } from '@/theme';

/** Marco de las pantallas de acceso: Rufo, título, formulario y pie. Sube con el teclado. */
export function AuthFrame({
  mood,
  title,
  subtitle,
  children,
  footer,
}: {
  mood: RufoMood;
  title: string;
  subtitle: string;
  children: ReactNode;
  footer?: ReactNode;
}) {
  const { c } = useTheme();
  return (
    <SafeAreaView style={[styles.flex, { backgroundColor: c.page }]} edges={['top', 'bottom']}>
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <View style={styles.head}>
            <Rufo mood={mood} size={88} decorative />
            <AppText variant="title" accessibilityRole="header" style={styles.center}>
              {title}
            </AppText>
            <AppText color="ink2" style={styles.center}>
              {subtitle}
            </AppText>
          </View>
          <View style={styles.form}>{children}</View>
          {footer && <View style={styles.footer}>{footer}</View>}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: space.xl,
    gap: space.xl,
  },
  head: {
    alignItems: 'center',
    gap: space.sm,
  },
  center: { textAlign: 'center' },
  form: { gap: space.lg },
  footer: { alignItems: 'center', gap: space.xs },
  link: { minHeight: 44, justifyContent: 'center', paddingHorizontal: space.sm },
  underline: { textDecorationLine: 'underline' },
  message: {
    borderLeftWidth: 3,
    borderRadius: radius.sm,
    borderCurve: 'continuous',
    paddingVertical: space.sm,
    paddingHorizontal: space.md,
  },
});

/** Enlace de texto (cambiar de pantalla, reenviar código). Área táctil de 44 pt. */
export function TextLink({ children, onPress, disabled }: { children: string; onPress: () => void; disabled?: boolean }) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      disabled={disabled}
      hitSlop={8}
      style={({ pressed }) => [styles.link, { opacity: disabled ? 0.4 : pressed ? 0.6 : 1 }]}
    >
      <AppText variant="label" style={styles.underline}>
        {children}
      </AppText>
    </Pressable>
  );
}

/** Mensaje de error del formulario, leído por el lector de pantalla al aparecer. */
export function FormMessage({ children, tone = 'error' }: { children: string; tone?: 'error' | 'info' }) {
  const { c } = useTheme();
  return (
    <View
      accessibilityLiveRegion="polite"
      accessibilityRole={tone === 'error' ? 'alert' : undefined}
      style={[styles.message, { backgroundColor: tone === 'error' ? c.surface2 : c.brandSoft, borderLeftColor: tone === 'error' ? c.critical : c.good }]}
    >
      <AppText variant="footnote" color={tone === 'error' ? 'criticalText' : 'ink'}>
        {children}
      </AppText>
    </View>
  );
}
