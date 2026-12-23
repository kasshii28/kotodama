import type { ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

export function Screen({ children }: { children: ReactNode }) {
  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      contentInsetAdjustmentBehavior="automatic"
    >
      {children}
    </ScrollView>
  );
}

export function Card({ children, dashed = false }: { children: ReactNode; dashed?: boolean }) {
  return <View style={[styles.card, dashed && styles.dashed]}>{children}</View>;
}

export function Button({
  label,
  onPress,
  variant = 'outline',
  disabled = false,
}: {
  label: string;
  onPress: () => void;
  variant?: 'fill' | 'outline';
  disabled?: boolean;
}) {
  const fill = variant === 'fill';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={[styles.button, fill && styles.buttonFill, disabled && styles.disabled]}
    >
      <Text style={[styles.buttonText, fill && styles.buttonTextFill]}>{label}</Text>
    </Pressable>
  );
}

export const textStyles = StyleSheet.create({
  title: { color: '#222222', fontSize: 20, fontWeight: 'bold' },
  body: { color: '#222222', fontSize: 16 },
  label: { color: '#666666', fontSize: 12 },
});

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#fafafa' },
  content: { padding: 16, gap: 12 },
  card: {
    backgroundColor: '#ffffff',
    borderColor: '#bbbbbb',
    borderWidth: 1.5,
    borderRadius: 8,
    padding: 12,
    gap: 4,
  },
  dashed: { borderStyle: 'dashed' },
  button: {
    borderColor: '#2f6fde',
    borderWidth: 1.5,
    borderRadius: 8,
    padding: 12,
    alignItems: 'center',
  },
  buttonFill: { backgroundColor: '#2f6fde' },
  buttonText: { color: '#2f6fde', fontSize: 16 },
  buttonTextFill: { color: '#ffffff' },
  disabled: { opacity: 0.4 },
});
