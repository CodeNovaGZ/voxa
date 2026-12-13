import { Pressable, StyleSheet, View } from 'react-native';
import Animated, {
  cubicBezier,
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';

import { AppText } from '@/components/app-text';
import { Icon } from '@/components/icon';
import { space, useTheme } from '@/theme';

export type VoiceState = 'idle' | 'listening' | 'processing' | 'speaking';

const EASE_OUT = cubicBezier(0.23, 1, 0.32, 1);

// Altura relativa de cada barra a cada lado del micrófono (de afuera hacia adentro)
const WEIGHTS = [0.35, 0.6, 0.85, 1, 0.7];
const BAR_HEIGHT = 36;
const MIC_SIZE = 76;

const STATUS: Record<VoiceState, string> = {
  idle: 'Toca para hablar',
  listening: 'Te escucho… toca para terminar',
  processing: 'Pensando…',
  speaking: 'Toca para interrumpir',
};

const A11Y_LABEL: Record<VoiceState, string> = {
  idle: 'Hablar con Voxa',
  listening: 'Terminar de hablar',
  processing: 'Voxa está pensando',
  speaking: 'Interrumpir y hablar',
};

// Onda en bucle (pensando / hablando): cada barra sube y baja con un pequeño desfase
const WAVE = {
  '0%': { transform: [{ scaleY: 0.2 }] },
  '50%': { transform: [{ scaleY: 1 }] },
  '100%': { transform: [{ scaleY: 0.2 }] },
};

function LoopBar({
  color,
  index,
  weight,
  duration,
}: {
  color: string;
  index: number;
  weight: number;
  duration: number;
}) {
  return (
    <Animated.View
      style={[
        styles.bar,
        { backgroundColor: color, height: BAR_HEIGHT * weight },
        {
          animationName: WAVE,
          animationDuration: duration,
          animationDelay: index * 90,
          animationIterationCount: 'infinite',
          animationTimingFunction: 'ease-in-out',
        },
      ]}
    />
  );
}

// Barra que sigue el volumen real del micrófono (en el hilo de UI, sin renders)
function VolumeBar({ color, weight, volume }: { color: string; weight: number; volume: SharedValue<number> }) {
  const style = useAnimatedStyle(() => ({
    transform: [{ scaleY: withTiming(0.15 + volume.get() * weight * 0.85, { duration: 100, easing: Easing.linear }) }],
  }));
  return <Animated.View style={[styles.bar, { backgroundColor: color, height: BAR_HEIGHT }, style]} />;
}

function Bars({ state, volume, side }: { state: VoiceState; volume: SharedValue<number>; side: 'left' | 'right' }) {
  const { c } = useTheme();
  const reduced = useReducedMotion();
  const weights = side === 'left' ? WEIGHTS : [...WEIGHTS].reverse();

  return (
    <View style={styles.bars} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
      {weights.map((w, i) => {
        // La barra más cercana al micrófono empieza primero
        const index = side === 'left' ? weights.length - 1 - i : i;
        if (state === 'listening') return <VolumeBar key={i} color={c.voice} weight={w} volume={volume} />;
        if ((state === 'processing' || state === 'speaking') && !reduced) {
          return (
            <LoopBar
              key={`${state}-${i}`}
              color={state === 'speaking' ? c.accent : c.axis}
              index={index}
              weight={w}
              duration={state === 'speaking' ? 700 : 1100}
            />
          );
        }
        // Reposo (o movimiento reducido): barras quietas
        return (
          <View
            key={i}
            style={[
              styles.bar,
              { height: BAR_HEIGHT * w, transform: [{ scaleY: state === 'idle' ? 0.25 : 0.6 }] },
              { backgroundColor: state === 'speaking' ? c.accent : c.axis },
            ]}
          />
        );
      })}
    </View>
  );
}

interface Props {
  state: VoiceState;
  volume: SharedValue<number>;
  error?: string | null;
  onPress: () => void;
}

/** Zona de voz: micrófono, onda a los lados y una línea de estado. */
export function VoiceDock({ state, volume, error, onPress }: Props) {
  const { c } = useTheme();
  const listening = state === 'listening';
  const disabled = state === 'processing';

  return (
    <View style={[styles.dock, { backgroundColor: c.page }]}>
      <View style={styles.row}>
        <Bars state={state} volume={volume} side="left" />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={A11Y_LABEL[state]}
          accessibilityState={{ disabled, busy: disabled }}
          disabled={disabled}
          onPress={onPress}
          hitSlop={8}
        >
          {({ pressed }) => (
            <Animated.View
              style={[
                styles.mic,
                {
                  backgroundColor: listening ? c.voice : disabled ? c.surface2 : c.accent,
                  boxShadow: disabled
                    ? 'none'
                    : listening
                      ? '0 6px 20px rgba(75, 63, 228, 0.40)'
                      : '0 6px 18px rgba(255, 107, 53, 0.35)',
                  transform: [{ scale: pressed ? 0.94 : 1 }],
                  transitionProperty: ['transform', 'backgroundColor'],
                  transitionDuration: [120, 180],
                  transitionTimingFunction: EASE_OUT,
                },
              ]}
            >
              <Icon
                name={listening ? 'stop' : 'mic'}
                size={32}
                color={listening ? c.voiceInk : disabled ? c.ink2 : c.accentInk}
              />
            </Animated.View>
          )}
        </Pressable>
        <Bars state={state} volume={volume} side="right" />
      </View>

      <AppText
        variant="footnote"
        color={error ? 'criticalText' : 'ink2'}
        style={styles.status}
        accessibilityLiveRegion="polite"
      >
        {error ?? STATUS[state]}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  dock: {
    paddingTop: space.md,
    paddingBottom: space.lg,
    paddingHorizontal: space.lg,
    alignItems: 'center',
    gap: space.md,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.xl,
  },
  bars: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    height: BAR_HEIGHT,
  },
  bar: {
    width: 5,
    borderRadius: 3,
  },
  mic: {
    width: MIC_SIZE,
    height: MIC_SIZE,
    borderRadius: MIC_SIZE / 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  status: {
    textAlign: 'center',
    minHeight: 18,
  },
});
