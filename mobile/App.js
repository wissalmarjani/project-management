import { SafeAreaView, StyleSheet, Text, View } from 'react-native';

export default function App() {
  return (
    <SafeAreaView style={styles.container}>
      <Text style={styles.title}>Gestion Projets SI Agricoles</Text>
      <View style={styles.card}>
        <Text style={styles.label}>Projets en cours</Text>
        <Text style={styles.value}>19</Text>
      </View>
      <View style={styles.card}>
        <Text style={styles.label}>T?ches critiques RH</Text>
        <Text style={styles.value}>5</Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f3f7f2',
    padding: 20,
    gap: 14,
  },
  title: {
    marginTop: 24,
    fontSize: 22,
    fontWeight: '700',
    color: '#1b4332',
  },
  card: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 18,
  },
  label: {
    fontSize: 14,
    color: '#374151',
  },
  value: {
    marginTop: 8,
    fontSize: 28,
    fontWeight: '700',
    color: '#2d6a4f',
  },
});
