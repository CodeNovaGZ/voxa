import React, { useRef, useState } from 'react';
import {
  View,
  ScrollView,
  TouchableOpacity,
  Text,
  StyleSheet,
  ActivityIndicator,
  type ScrollViewInstance,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useVoice } from '@/hooks/use-voice';
import { ExpenseCard } from '@/components/expense-card';
import {
  confirmExpenses,
  sendChatMessage,
  type ChatResponse,
  type PendingExpense,
  type Transaction,
} from '@/services/api';
import { say, stopSpeaking } from '@/services/speech';

type ExpenseStatus = 'pending' | 'saved' | 'updated' | 'cancelled';

interface Message {
  id: string;
  text: string;
  sender: 'user' | 'bot';
  // Datos interpretados por la IA (se muestran como tarjeta debajo del mensaje)
  expenses?: PendingExpense[];
  expenseStatus?: ExpenseStatus;
}

let nextId = 0;
const newId = () => `${Date.now()}-${nextId++}`;

function errorText(err: unknown): string {
  const detail = err instanceof Error ? err.message : '';
  return detail === 'Network request failed'
    ? 'No pude conectarme con el servidor. Revisa tu conexión a internet.'
    : detail || 'Algo salió mal. Intenta de nuevo.';
}

export default function ChatScreen() {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: '1',
      text: '¡Hola! Soy Voxa, tu asistente financiero. ¿En qué puedo ayudarte?',
      sender: 'bot',
    },
  ]);
  const [isProcessing, setIsProcessing] = useState(false);
  const scrollRef = useRef<ScrollViewInstance>(null);

  // Gasto que espera confirmación: id del mensaje con la tarjeta + sus datos.
  // Usamos useRef porque lo leemos dentro de callbacks de voz.
  const pendingRef = useRef<{ messageId: string; expenses: PendingExpense[] } | null>(null);
  const [pendingId, setPendingId] = useState<string | null>(null);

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
    const data = (reply.data ?? {}) as { expenses?: PendingExpense[]; transactions?: Transaction[] };
    const isExpense = reply.intent === 'ADD_EXPENSE';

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
      const reply = await sendChatMessage(text, pendingRef.current?.expenses);
      console.log('[CHAT] respuesta:', reply);
      handleReply(reply);
    } catch (err) {
      console.log('[CHAT] error:', err);
      const text = errorText(err);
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

  const { isListening, transcript, error, start, stop } = useVoice(handleFinalTranscript);

  const handleMicrophonePress = () => {
    if (isListening) {
      stop();
    } else {
      stopSpeaking(); // que Voxa se calle para no escucharse a sí misma
      start();
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Voxa</Text>
        <Text style={styles.headerSubtitle}>Asistente financiero</Text>
      </View>

      {/* Área de mensajes */}
      <ScrollView
        ref={scrollRef}
        style={styles.messagesContainer}
        showsVerticalScrollIndicator={false}
        // Baja automáticamente al último mensaje
        onContentSizeChange={() => scrollRef.current?.scrollToEnd({ animated: true })}
      >
        {messages.map((message) => (
          <React.Fragment key={message.id}>
            <View
              style={[
                styles.messageBubble,
                message.sender === 'user' ? styles.userMessage : styles.botMessage,
              ]}
            >
              <Text style={[styles.messageText, message.sender === 'user' && styles.userText]}>
                {message.text}
              </Text>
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
          </React.Fragment>
        ))}

        {/* Transcripción en vivo mientras hablas */}
        {isListening && transcript !== '' && (
          <View style={[styles.messageBubble, styles.userMessage, styles.liveMessage]}>
            <Text style={[styles.messageText, styles.userText]}>{transcript}</Text>
          </View>
        )}
      </ScrollView>

      {/* Área de controles */}
      <View style={styles.controls}>
        {isProcessing && <ActivityIndicator size="small" color="#6366f1" />}
        {error && <Text style={styles.errorText}>{error}</Text>}
        
        <TouchableOpacity
          style={[styles.micButton, isListening && styles.micButtonActive]}
          onPress={handleMicrophonePress}
          disabled={isProcessing}
        >
          <Text style={styles.micIcon}>🎤</Text>
        </TouchableOpacity>

        <Text style={styles.statusText}>
          {isListening
            ? 'Escuchando... (toca para detener)'
            : isProcessing
              ? 'Procesando...'
              : 'Presiona para hablar'}
        </Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f9fafb',
  },
  header: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#1f2937',
  },
  headerSubtitle: {
    fontSize: 12,
    color: '#6b7280',
    marginTop: 2,
  },
  messagesContainer: {
    flex: 1,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  messageBubble: {
    marginVertical: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 12,
    maxWidth: '85%',
  },
  userMessage: {
    alignSelf: 'flex-end',
    backgroundColor: '#6366f1',
  },
  botMessage: {
    alignSelf: 'flex-start',
    backgroundColor: '#e5e7eb',
  },
  messageText: {
    fontSize: 14,
    color: '#1f2937',
  },
  userText: {
    color: '#fff',
  },
  controls: {
    paddingHorizontal: 16,
    paddingVertical: 16,
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#fff',
    borderTopWidth: 1,
    borderTopColor: '#e5e7eb',
  },
  micButton: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#6366f1',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  micButtonActive: {
    backgroundColor: '#ff6b6b',
    shadowOpacity: 0.3,
  },
  micIcon: {
    fontSize: 28,
  },
  liveMessage: {
    opacity: 0.6,
  },
  errorText: {
    fontSize: 12,
    color: '#dc2626',
    textAlign: 'center',
  },
  statusText: {
    fontSize: 12,
    color: '#6b7280',
  },
});
