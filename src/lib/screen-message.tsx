import { Pressable, StyleSheet, Text, View } from 'react-native';

type ScreenMessageProps = {
  title: string;
  description?: string;
  action?: { label: string; onPress: () => void };
};

/** Komunikat zamiast treści ekranu: błąd albo brak danych. */
export function ScreenMessage({ title, description, action }: ScreenMessageProps) {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>{title}</Text>
      {description && <Text style={styles.description}>{description}</Text>}
      {action && (
        <Pressable accessibilityRole="button" onPress={action.onPress} style={styles.button}>
          <Text style={styles.buttonText}>{action.label}</Text>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 12 },
  title: { fontSize: 18, fontWeight: '600', textAlign: 'center' },
  description: { fontSize: 16, color: '#4b5563', textAlign: 'center' },
  button: {
    minHeight: 56,
    justifyContent: 'center',
    paddingHorizontal: 24,
    borderRadius: 12,
    backgroundColor: '#1d4ed8',
  },
  buttonText: { color: '#ffffff', fontSize: 18, fontWeight: '600' },
});
