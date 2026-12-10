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
import { Search } from 'lucide-react-native';
import { tr } from '../i18n';
import ScreenHeader from '../components/ScreenHeader';
import { fetchSurahList, SurahMeta } from '../api';
import { JUZ } from '../juz';
import type { RootStackParamList } from '../navigation';
import { colors, radius } from '../theme';

export default function SurahListScreen() {
  const nav = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const [surahs, setSurahs] = useState<SurahMeta[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState('');
  const [mode, setMode] = useState<'surah' | 'para'>('surah');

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

  return (
    <View style={styles.screen}>
      <ScreenHeader
        title={tr('Al Quran')}
        back
        right={
          <Pressable hitSlop={10} onPress={() => nav.navigate('Search')}>
            <Search size={22} color={colors.text} />
          </Pressable>
        }
      />
      <View style={styles.segment}>
        {(['surah', 'para'] as const).map(m => (
          <Pressable
            key={m}
            onPress={() => setMode(m)}
            style={[styles.segItem, mode === m && styles.segOn]}
          >
            <Text style={[styles.segText, mode === m && styles.segTextOn]}>
              {m === 'surah' ? tr('Surah') : tr('Chapter')}
            </Text>
          </Pressable>
        ))}
      </View>
      {mode === 'para' ? (
        <FlatList
          data={JUZ}
          keyExtractor={j => String(j.n)}
          contentContainerStyle={styles.list}
          renderItem={({ item }) => {
            const [sn, an] = item.start;
            const startName =
              surahs[sn - 1]?.englishName ?? `${tr('Surah')} ${sn}`;
            return (
              <Pressable
                style={styles.row}
                onPress={() => nav.navigate('Reader', { juz: item.n })}
              >
                <View style={styles.badge}>
                  <Text style={styles.badgeText}>{item.n}</Text>
                </View>
                <View style={styles.info}>
                  <Text style={styles.title}>
                    {tr('Chapter {n}', { n: item.n })} · {item.name}
                  </Text>
                  <Text style={styles.sub}>
                    {tr('Starts {place}', {
                      place: `${startName} ${sn}:${an}`,
                    })}
                  </Text>
                </View>
                <Text style={styles.arabic}>{item.arabic}</Text>
              </Pressable>
            );
          }}
        />
      ) : error ? (
        <View style={styles.center}>
          <Text style={styles.muted}>
            {tr('Could not load surahs: {error}', { error })}
          </Text>
          <Pressable style={styles.retry} onPress={load}>
            <Text style={styles.retryText}>{tr('Retry')}</Text>
          </Pressable>
        </View>
      ) : !surahs.length ? (
        <View style={styles.center}>
          <ActivityIndicator color={colors.green} size="large" />
        </View>
      ) : (
        <FlatList
          data={visible}
          keyExtractor={s => String(s.number)}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={styles.list}
          ListHeaderComponent={
            <TextInput
              style={styles.filter}
              placeholder={tr('Filter by name or number')}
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
                  {item.englishNameTranslation} · {tr(item.revelationType)} ·{' '}
                  {tr('{n} ayahs', { n: item.numberOfAyahs })}
                </Text>
              </View>
              <Text style={styles.arabic}>{item.name}</Text>
            </Pressable>
          )}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.cream },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  muted: { color: colors.muted, textAlign: 'center', marginBottom: 12 },
  retry: {
    backgroundColor: colors.green,
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 10,
  },
  retryText: { color: colors.white, fontWeight: '700' },
  list: { paddingHorizontal: 16, paddingBottom: 40, gap: 10 },
  segment: {
    flexDirection: 'row',
    marginHorizontal: 16,
    marginBottom: 10,
    padding: 3,
    borderRadius: radius.sm,
    backgroundColor: '#ECE4D3',
  },
  segItem: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 9,
    borderRadius: 8,
  },
  segOn: { backgroundColor: colors.green },
  segText: { fontWeight: '700', color: colors.text },
  segTextOn: { color: colors.white },
  filter: {
    padding: 12,
    borderRadius: radius.sm,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    color: colors.text,
    marginBottom: 4,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    borderRadius: radius.md,
    backgroundColor: '#F2ECDF',
    borderWidth: 1,
    borderColor: colors.border,
  },
  badge: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.sage,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  badgeText: { color: colors.white, fontWeight: '800', fontSize: 13 },
  info: { flex: 1 },
  title: { fontSize: 16, fontWeight: '700', color: colors.text },
  sub: { fontSize: 12, color: colors.muted, marginTop: 2 },
  arabic: { fontSize: 20, color: colors.gold },
});
