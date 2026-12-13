import { useState, type Ref } from 'react';
import { StyleSheet, TextInput, View, type TextInputInstance, type TextInputProps } from 'react-native';

import { AppText } from '@/components/app-text';
import { radius, space, type, useTheme } from '@/theme';

interface Props extends TextInputProps {
  label: string;
  hint?: string;
  ref?: Ref<TextInputInstance>;
}

/** Campo de formulario de Voxa: etiqueta arriba, borde de marca al enfocarlo y pista opcional. */
export function TextField({ label, hint, style, onFocus, onBlur, ref, ...props }: Props) {
  const { c } = useTheme();
  const [focused, setFocused] = useState(false);
  return (
    <View style={styles.field}>
      <AppText variant="label">{label}</AppText>
      <TextInput
        ref={ref}
        accessibilityLabel={label}
        accessibilityHint={hint}
        placeholderTextColor={c.ink2}
        selectionColor={c.accent}
        onFocus={(e) => {
          setFocused(true);
          onFocus?.(e);
        }}
        onBlur={(e) => {
          setFocused(false);
          onBlur?.(e);
        }}
        style={[
          type.body,
          styles.input,
          { color: c.ink, backgroundColor: c.surface, borderColor: focused ? c.brand : c.line },
          style,
        ]}
        {...props}
      />
      {hint && (
        <AppText variant="caption" color="ink2">
          {hint}
        </AppText>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  field: {
    gap: space.xs + 2, // 6: etiqueta pegada a su campo
  },
  input: {
    minHeight: 48,
    borderWidth: 1.5,
    borderRadius: radius.md,
    borderCurve: 'continuous',
    paddingHorizontal: space.md,
    paddingVertical: space.sm,
  },
});
