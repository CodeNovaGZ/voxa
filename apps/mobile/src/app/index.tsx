import React, { useRef, useState } from 'react';
import { Alert, Platform, Pressable, ScrollView, StyleSheet, View, type ScrollViewInstance } from 'react-native';
import Animated, { Easing, FadeInDown } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useVoice } from '@/hooks/use-voice';
import { AppText } from '@/components/app-text';
import { ExpenseCard } from '@/components/expense-card';
import { Icon } from '@/components/icon';
import { Rufo, type RufoMood } from '@/components/rufo';
import { VoiceDock, type VoiceState } from '@/components/voice-dock';
import { radius, space, useTheme } from '@/theme';
import {
  confirmExpenses,
  sendChatMessage,
  type ChatResponse,
  type PendingBudget,
  type PendingExpense,
  type Transaction,
} from '@/services/api';
import { say, stopSpeaking, useIsSpeaking } from '@/services/speech';
import { auth, useSession } from '@/services/auth';
import { NEXT_THEME, setTheme, useThemeChoice, type ThemeChoice } from '@/services/theme';
import { firstName } from '@voxa/auth';

type ExpenseStatus = 'pending' | 'saved' | 'updated' | 'deleted' | 'cancelled';

interface Message {
  id: string;
  text: string;
  sender: 'user' | 'bot';
  // Datos interpretados por la IA (se muestran como tarjeta debajo del mensaje)
  expenses?: PendingExpense[];
  expenseStatus?: ExpenseStatus;
}

// Entrada de cada mensaje nuevo: sube 8 px y aparece (ease-out, 220 ms)
// En la web la animación de entrada de Reanimated deja la burbuja con position: absolute y se
// encima con la siguiente; allá las burbujas aparecen sin animar.
const ENTER_NATIVE = FadeInDown.duration(220).easing(Easing.bezier(0.23, 1, 0.32, 1)).withInitialValues({
  opacity: 0,
  transform: [{ translateY: 8 }],
});
const ENTER = Platform.OS === 'web' ? undefined : ENTER_NATIVE;

// Frases de ejemplo para la bienvenida
const EXAMPLES = ['Gasté 18.000 en el almuerzo', '¿Cuánto llevo este mes en transporte?', 'Crea un presupuesto de 200.000 para salud'];

let nextId = 0;
const newId = () => `${Date.now()}-${nextId++}`;

function errorText(err: unknown): string {
  const detail = err instanceof Error ? err.message : '';
  return detail === 'Network request failed'
    ? 'No pude conectarme con el servidor. Revisa tu conexión a internet.'
    : detail || 'Algo salió mal. Intenta de nuevo.';
}

const THEME_BUTTON: Record<ThemeChoice, { icon: 'themeSystem' | 'themeLight' | 'themeDark'; label: string }> = {
  system: { icon: 'themeSystem', label: 'Tema: como el sistema' },
  light: { icon: 'themeLight', label: 'Tema: claro' },
  dark: { icon: 'themeDark', label: 'Tema: oscuro' },
};

export default function ChatScreen() {
  const { c } = useTheme();
  const session = useSession();
  const theme = useThemeChoice();

  // Cerrar sesión borra la sesión guardada; el layout raíz vuelve solo al inicio de sesión
  const signOut = () => {
    stopSpeaking();
    auth.signOut();
  };
  const confirmSignOut = () => {
    // En el navegador Alert con botones no existe: se usa la confirmación del navegador
    if (Platform.OS === 'web') {
      if (window.confirm('¿Cerrar sesión? Tus gastos quedan guardados en tu cuenta.')) signOut();
      return;
    }
    Alert.alert('¿Cerrar sesión?', 'Tus gastos quedan guardados en tu cuenta.', [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Cerrar sesión', style: 'destructive', onPress: signOut },
    ]);
  };
  const isSpeaking = useIsSpeaking();
  // Cara de Rufo según lo último que pasó (guardó, falló…); la voz tiene prioridad (ver `mood`)
  const [lastMood, setLastMood] = useState<RufoMood>('neutral');
  // La bienvenida (Intro) se dibuja aparte, encima de los mensajes
  const [messages, setMessages] = useState<Message[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const scrollRef = useRef<ScrollViewInstance>(null);

  // Gasto que espera confirmación: id del mensaje con la tarjeta + sus datos.
  // Usamos useRef porque lo leemos dentro de callbacks de voz.
  const pendingRef = useRef<{ messageId: string; expenses: PendingExpense[] } | null>(null);
  const [pendingId, setPendingId] = useState<string | null>(null);
  // Presupuesto a medias (Voxa preguntó la categoría o el monto); va con la siguiente frase
  const pendingBudgetRef = useRef<PendingBudget | null>(null);

  const addMessage = (message: Omit<Message, 'id'>): string => {
    const id = newId();
    setMessages((prev) => [...prev, { ...message, id }]);
    return id;
  };

  const setPending = (value: { messageId: string; expenses: PendingExpense[] } | null) => {
    pendingRef.current = value;
    setPendingId(value?.messageId ?? null);
  };

  // Cierra la tarjeta pendiente anterior: 'remove' quita la tarjeta (fue reemplazada
  // por una corrección o ya se guardó), 'cancelled' la deja gris.
  const closePending = (how: 'remove' | 'cancelled') => {
    const current = pendingRef.current;
    if (!current) return;
    setMessages((prev) =>
      prev.map((m) =>
        m.id !== current.messageId
          ? m
          : how === 'remove'
            ? { ...m, expenses: undefined, expenseStatus: undefined }
            : { ...m, expenseStatus: 'cancelled' },
      ),
    );
    setPending(null);
  };

  // Decide cómo mostrar la respuesta del backend
  const handleReply = (reply: ChatResponse) => {
    say(reply.message);
    // El backend responde { expenses: [...] } si espera confirmación,
    // o { transactions: [...] } si ya guardó.
    const data = (reply.data ?? {}) as {
      expenses?: PendingExpense[];
      transactions?: Transaction[];
      pendingBudget?: PendingBudget;
    };
    // Solo se recuerda el presupuesto mientras Voxa siga preguntando por él
    pendingBudgetRef.current =
      (reply.intent === 'CREATE_BUDGET' || reply.intent === 'DELETE_BUDGET') && reply.needs_confirmation
        ? (data.pendingBudget ?? null)
        : null;
    const isExpense = reply.intent === 'ADD_EXPENSE';
    const saved = !!data.transactions?.length && (isExpense || reply.intent === 'UPDATE_EXPENSE');
    setLastMood(saved ? 'celebrando' : 'neutral');

    if (isExpense && reply.needs_confirmation && data.expenses?.length) {
      // Gastos nuevos (o corregidos) que esperan confirmación
      closePending('remove');
      const id = addMessage({ text: reply.message, sender: 'bot', expenses: data.expenses, expenseStatus: 'pending' });
      setPending({ messageId: id, expenses: data.expenses });
    } else if (reply.intent === 'UPDATE_EXPENSE' && data.transactions?.length) {
      // Gasto ya guardado que se corrigió por voz
      closePending('cancelled');
      addMessage({
        text: reply.message,
        sender: 'bot',
        expenses: data.transactions.map((t) => ({ ...t, category: t.categoryId })),
        expenseStatus: 'updated',
      });
    } else if (reply.intent === 'DELETE_EXPENSE' && data.transactions?.length) {
      // Gasto ya guardado que se borró por voz ("cancela ese gasto")
      closePending('cancelled');
      addMessage({
        text: reply.message,
        sender: 'bot',
        expenses: data.transactions.map((t) => ({ ...t, category: t.categoryId })),
        expenseStatus: 'deleted',
      });
    } else if (isExpense && data.transactions?.length) {
      // Gastos guardados en DynamoDB (vienen con categoryId en vez de category)
      closePending('remove');
      addMessage({
        text: reply.message,
        sender: 'bot',
        expenses: data.transactions.map((t) => ({ ...t, category: t.categoryId })),
        expenseStatus: 'saved',
      });
    } else {
      // Otra intención: si había un pendiente, el usuario lo canceló o cambió de tema
      closePending('cancelled');
      addMessage({ text: reply.message, sender: 'bot' });
    }
  };

  // Cuando terminas de hablar: mostramos tu frase y la enviamos a /chat
  // (con el gasto pendiente, si lo hay, para que Voxa entienda "sí" o "fueron 35.000").
  const handleFinalTranscript = async (text: string) => {
    addMessage({ text, sender: 'user' });
    setIsProcessing(true);
    try {
      const reply = await sendChatMessage(text, pendingRef.current?.expenses, pendingBudgetRef.current);
      console.log('[CHAT] respuesta:', reply);
      handleReply(reply);
    } catch (err) {
      console.log('[CHAT] error:', err);
      const text = errorText(err);
      setLastMood('alerta');
      addMessage({ text, sender: 'bot' });
      say(text);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleConfirm = async () => {
    const current = pendingRef.current;
    if (!current) return;
    setIsProcessing(true);
    try {
      handleReply(await confirmExpenses(current.expenses));
    } catch (err) {
      const text = errorText(err);
      setLastMood('alerta');
      addMessage({ text, sender: 'bot' });
      say(text);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleCancel = () => {
    closePending('cancelled');
    addMessage({ text: 'Listo, no guardé nada.', sender: 'bot' });
    say('Listo, no guardé nada.');
  };

  const { isListening, transcript, error, volume, start, stop } = useVoice(handleFinalTranscript);

  const handleMicrophonePress = () => {
    if (isListening) {
      stop();
    } else {
      stopSpeaking(); // que Voxa se calle para no escucharse a sí misma
      start();
    }
  };

  const voiceState: VoiceState = isListening
    ? 'listening'
    : isProcessing
      ? 'processing'
      : isSpeaking
        ? 'speaking'
        : 'idle';

  const mood: RufoMood =
    voiceState === 'listening' ? 'escuchando' : voiceState === 'processing' ? 'analizando' : error ? 'alerta' : lastMood;

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: c.page }]} edges={['top', 'bottom']}>
      {/* Encabezado */}
      <View style={[styles.header, { borderBottomColor: c.line }]}>
        <View style={[styles.mark, { backgroundColor: c.surface2 }]}>
          <Rufo mood={mood} size={36} />
        </View>
        <View style={styles.headerText}>
          <AppText variant="headline" accessibilityRole="header">
            Voxa
          </AppText>
          <AppText variant="caption" color="ink2" numberOfLines={1}>
            {session?.email ?? 'Tu asistente financiero'}
          </AppText>
        </View>
        {/* Tema: cada toque pasa a la siguiente opción (sistema → claro → oscuro) */}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={THEME_BUTTON[theme].label}
          accessibilityHint="Toca para cambiar el tema"
          onPress={() => setTheme(NEXT_THEME[theme])}
          hitSlop={4}
          style={({ pressed }) => [styles.signOut, { backgroundColor: pressed ? c.surface2 : 'transparent' }]}
        >
          <Icon name={THEME_BUTTON[theme].icon} size={22} color={c.ink2} />
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Cerrar sesión"
          onPress={confirmSignOut}
          hitSlop={8}
          style={({ pressed }) => [styles.signOut, { backgroundColor: pressed ? c.surface2 : 'transparent' }]}
        >
          <Icon name="logout" size={22} color={c.ink2} />
        </Pressable>
      </View>

      {/* Conversación */}
      <ScrollView
        ref={scrollRef}
        style={styles.messages}
        contentContainerStyle={styles.messagesContent}
        showsVerticalScrollIndicator={false}
        // Baja automáticamente al último mensaje
        onContentSizeChange={() => scrollRef.current?.scrollToEnd({ animated: true })}
      >
        <Intro name={firstName(session)} />

        {messages.map((message) => {
          const isUser = message.sender === 'user';
          return (
            <Animated.View key={message.id} entering={ENTER} style={styles.group}>
              <View
                style={[
                  styles.bubble,
                  isUser
                    ? [styles.userBubble, { backgroundColor: c.brand }]
                    : [styles.botBubble, { backgroundColor: c.surface }],
                ]}
              >
                <AppText color={isUser ? 'brandInk' : 'ink'}>{message.text}</AppText>
              </View>

              {/* Datos interpretados por la IA */}
              {message.expenses && message.expenseStatus && (
                <ExpenseCard
                  expenses={message.expenses}
                  status={message.expenseStatus}
                  showActions={message.id === pendingId}
                  busy={isProcessing}
                  onConfirm={handleConfirm}
                  onCancel={handleCancel}
                />
              )}
            </Animated.View>
          );
        })}

        {/* Transcripción en vivo mientras hablas */}
        {isListening && transcript !== '' && (
          <View style={[styles.bubble, styles.userBubble, { backgroundColor: c.brandSoft }]}>
            <AppText color="brand">{transcript}</AppText>
          </View>
        )}
      </ScrollView>

      <VoiceDock state={voiceState} volume={volume} error={error} onPress={handleMicrophonePress} />
    </SafeAreaView>
  );
}

/** Bienvenida: quién es Voxa y qué le puedes decir. */
function Intro({ name }: { name: string | null }) {
  const { c } = useTheme();
  return (
    <View style={styles.intro}>
      <View style={styles.introHead}>
        <Rufo mood="completo" size={72} decorative />
        <View style={styles.introText}>
          <AppText variant="title">{name ? `Hola, ${name}, soy Voxa.` : 'Hola, soy Voxa.'}</AppText>
          <AppText color="ink2">Cuéntame tus gastos o pregúntame por tu plata.</AppText>
        </View>
      </View>
      <AppText variant="label" color="ink2">
        Por ejemplo:
      </AppText>
      <View style={styles.examples}>
        {EXAMPLES.map((example) => (
          <View key={example} style={[styles.example, { borderLeftColor: c.accent }]}>
            <AppText variant="footnote" color="ink2">
              “{example}”
            </AppText>
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    paddingHorizontal: space.lg,
    paddingVertical: space.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  headerText: {
    flex: 1,
  },
  // Botones del encabezado: 48 dp, el mínimo que pide Android para tocar con comodidad
  signOut: {
    width: 48,
    height: 48,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mark: {
    width: 44,
    height: 44,
    borderRadius: radius.full,
    overflow: 'hidden',
    borderCurve: 'continuous',
    alignItems: 'center',
    justifyContent: 'center',
  },
  messages: {
    flex: 1,
  },
  messagesContent: {
    paddingHorizontal: space.lg,
    paddingVertical: space.lg,
    gap: space.md,
  },
  group: {
    gap: space.sm,
  },
  bubble: {
    maxWidth: '85%',
    paddingHorizontal: space.lg - 2, // 14: centra ópticamente el texto en la burbuja redonda
    paddingVertical: space.sm + 2,
    borderRadius: radius.lg,
    borderCurve: 'continuous',
  },
  userBubble: {
    alignSelf: 'flex-end',
    borderBottomRightRadius: 6, // "cola" de la burbuja hacia quien habla
  },
  botBubble: {
    alignSelf: 'flex-start',
    borderBottomLeftRadius: 6,
  },
  introHead: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: space.lg,
    marginBottom: space.sm,
  },
  introText: {
    flex: 1,
    gap: space.xs,
    paddingBottom: space.xs,
  },
  intro: {
    gap: space.sm,
    paddingTop: space.sm,
    paddingBottom: space.lg,
  },
  examples: {
    gap: space.sm,
    marginTop: space.xs,
  },
  example: {
    borderLeftWidth: 3,
    paddingLeft: space.md,
    paddingVertical: 2,
  },
});
