import React, { useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { searchQuran, SearchMatch } from '../api';
import type { RootStackParamList } from '../navigation';
import { colors } from '../theme';

export default function SearchScreen() {
  const nav = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchMatch[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const run = async () => {
    if (!query.trim()) {
      return;
    }
    setLoading(true);
    setError(null);
    try {
      setResults(await searchQuran(query));
    } catch (e: any) {
      setError(String(e.message ?? e));
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <TextInput
        style={styles.input}
        placeholder="Search the translation, e.g. mercy"
        placeholderTextColor={colors.muted}
        value={query}
        onChangeText={setQuery}
        onSubmitEditing={run}
        returnKeyType="search"
        autoCapitalize="none"
      />
      {loading && <ActivityIndicator color={colors.primary} />}
      {error && <Text style={styles.muted}>{error}</Text>}
      {results && !loading && (
        <FlatList
          data={results}
          keyExtractor={r => `${r.surah}:${r.ayah}`}
          keyboardShouldPersistTaps="handled"
          ListHeaderComponent={
            <Text style={styles.count}>{results.length} results</Text>
          }
          renderItem={({ item }) => (
            <Pressable
              style={styles.row}
              onPress={() =>
                nav.navigate('Reader', {
                  surah: item.surah,
                  title: item.surahName,
                  ayah: item.ayah,
                })
              }
            >
              <Text style={styles.ref}>
                {item.surahName} {item.surah}:{item.ayah}
              </Text>
              <Text style={styles.text}>{item.text}</Text>
            </Pressable>
          )}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  input: {
    margin: 12,
    padding: 12,
    borderRadius: 10,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    color: colors.text,
  },
  muted: { color: colors.muted, textAlign: 'center', margin: 16 },
  count: { color: colors.muted, marginHorizontal: 16, marginBottom: 6 },
  row: {
    backgroundColor: colors.card,
    padding: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  ref: { color: colors.gold, fontWeight: '700', marginBottom: 4 },
  text: { color: colors.text, lineHeight: 21 },
});
