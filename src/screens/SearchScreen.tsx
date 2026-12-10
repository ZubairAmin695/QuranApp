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
import { Search } from 'lucide-react-native';
import { tr } from '../i18n';
import ScreenHeader from '../components/ScreenHeader';
import { searchQuran, SearchMatch } from '../api';
import type { RootStackParamList } from '../navigation';
import { colors, radius } from '../theme';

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
    <View style={styles.screen}>
      <ScreenHeader title={tr('Search')} back />
      <View style={styles.inputWrap}>
        <Search size={18} color={colors.muted} />
        <TextInput
          style={styles.input}
          placeholder={tr('Search in English, Urdu or Arabic')}
          placeholderTextColor={colors.muted}
          value={query}
          onChangeText={setQuery}
          onSubmitEditing={run}
          returnKeyType="search"
          autoCapitalize="none"
          autoFocus
        />
      </View>
      {loading && <ActivityIndicator color={colors.green} />}
      {error && <Text style={styles.muted}>{error}</Text>}
      {results && !loading && (
        <FlatList
          data={results}
          contentContainerStyle={styles.list}
          keyExtractor={r => `${r.surah}:${r.ayah}`}
          keyboardShouldPersistTaps="handled"
          ListHeaderComponent={
            <Text style={styles.count}>
              {tr('{n} results', { n: results.length })}
            </Text>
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
  screen: { flex: 1, backgroundColor: colors.cream },
  inputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginHorizontal: 16,
    marginBottom: 10,
    paddingHorizontal: 12,
    borderRadius: radius.sm,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
  },
  input: { flex: 1, paddingVertical: 12, color: colors.text },
  muted: { color: colors.muted, textAlign: 'center', margin: 16 },
  count: { color: colors.muted, marginBottom: 2 },
  list: { paddingHorizontal: 16, paddingBottom: 40, gap: 10 },
  row: {
    backgroundColor: colors.card,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 14,
  },
  ref: { color: colors.gold, fontWeight: '800', marginBottom: 4 },
  text: { color: colors.text, lineHeight: 21 },
});
