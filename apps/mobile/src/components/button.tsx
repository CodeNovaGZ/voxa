import { ActivityIndicator, Pressable, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { cubicBezier } from 'react-native-reanimated';

import { AppText } from '@/components/app-text';
import { Icon, type IconName } from '@/components/icon';
import { radius, space, useTheme, type Palette } from '@/theme';

const EASE_OUT = cubicBezier(0.23, 1, 0.32, 1);

const VARIANTS: Record<'primary' | 'secondary', { bg: keyof Palette; fg: keyof Palette }> = {
  primary: { bg: 'brand', fg: 'brandInk' },
  secondary: { bg: 'surface2', fg: 'ink' },
};

interface Props {
  title: string;
  variant?: keyof typeof VARIANTS;
  icon?: IconName;
  loading?: boolean;
  disabled?: boolean;
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
}

/** Botón de Voxa: se hunde un poco al tocarlo (feedback inmediato al presionar). */
export function Button({ title, variant = 'primary', icon, loading, disabled, onPress, style }: Props) {
  const { c } = useTheme();
  const v = VARIANTS[variant];
  const inactive = disabled || loading;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityState={{ disabled: !!inactive, busy: !!loading }}
      disabled={inactive}
      onPress={onPress}
      style={style}
    >
      {({ pressed }) => (
        <Animated.View
          style={{
            minHeight: 44,
            paddingVertical: space.sm, // si la letra del sistema es grande, el botón crece
            paddingHorizontal: space.md,
            borderRadius: radius.full,
            backgroundColor: c[v.bg],
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'center',
            gap: space.xs,
            opacity: disabled ? 0.4 : 1,
            transform: [{ scale: pressed ? 0.97 : 1 }],
            transitionProperty: 'transform',
            transitionDuration: 120,
            transitionTimingFunction: EASE_OUT,
          }}
        >
          {loading ? (
            <ActivityIndicator color={c[v.fg]} />
          ) : (
            <>
              {icon && <Icon name={icon} size={18} color={c[v.fg]} />}
              <AppText variant="label" color={v.fg} style={{ flexShrink: 1, textAlign: 'center' }}>
                {title}
              </AppText>
            </>
          )}
        </Animated.View>
      )}
    </Pressable>
  );
}
