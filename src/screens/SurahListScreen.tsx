import React, { useEffect, useMemo, useState } from 'react';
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
import { fetchSurahList, SurahMeta } from '../api';
import type { RootStackParamList } from '../navigation';
import { colors } from '../theme';

export default function SurahListScreen() {
  const nav = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const [surahs, setSurahs] = useState<SurahMeta[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState('');

  const load = () => {
    setError(null);
    fetchSurahList().then(setSurahs, e => setError(String(e.message ?? e)));
  };
  useEffect(load, []);

  const visible = useMemo(() => {
    const f = filter.trim().toLowerCase();
    if (!f) {
      return surahs;
    }
    return surahs.filter(
      s =>
        String(s.number) === f ||
        s.englishName.toLowerCase().includes(f) ||
        s.englishNameTranslation.toLowerCase().includes(f) ||
        s.name.includes(filter.trim()),
    );
  }, [surahs, filter]);

  if (error) {
    return (
      <View style={styles.center}>
        <Text style={styles.error}>Could not load surahs: {error}</Text>
        <Pressable style={styles.retry} onPress={load}>
          <Text style={styles.retryText}>Retry</Text>
        </Pressable>
      </View>
    );
  }
  if (!surahs.length) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={colors.primary} size="large" />
      </View>
    );
  }

  return (
    <FlatList
      style={styles.list}
      data={visible}
      keyExtractor={s => String(s.number)}
      keyboardShouldPersistTaps="handled"
      ListHeaderComponent={
        <TextInput
          style={styles.filter}
          placeholder="Filter by name or number"
          placeholderTextColor={colors.muted}
          value={filter}
          onChangeText={setFilter}
        />
      }
      renderItem={({ item }) => (
        <Pressable
          style={styles.row}
          onPress={() =>
            nav.navigate('Reader', {
              surah: item.number,
              title: item.englishName,
            })
          }
        >
          <View style={styles.badge}>
            <Text style={styles.badgeText}>{item.number}</Text>
          </View>
          <View style={styles.info}>
            <Text style={styles.title}>{item.englishName}</Text>
            <Text style={styles.sub}>
              {item.englishNameTranslation} · {item.revelationType} ·{' '}
              {item.numberOfAyahs} ayahs
            </Text>
          </View>
          <Text style={styles.arabic}>{item.name}</Text>
        </Pressable>
      )}
    />
  );
}

const styles = StyleSheet.create({
  list: { backgroundColor: colors.background },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    backgroundColor: colors.background,
  },
  error: { color: colors.text, textAlign: 'center', marginBottom: 12 },
  retry: {
    backgroundColor: colors.primary,
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 8,
  },
  retryText: { color: '#fff', fontWeight: '600' },
  filter: {
    margin: 12,
    padding: 12,
    borderRadius: 10,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    color: colors.text,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
    backgroundColor: colors.card,
  },
  badge: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  badgeText: { color: colors.primary, fontWeight: '700' },
  info: { flex: 1 },
  title: { fontSize: 16, fontWeight: '600', color: colors.text },
  sub: { fontSize: 12, color: colors.muted, marginTop: 2 },
  arabic: { fontSize: 20, color: colors.primary },
});
