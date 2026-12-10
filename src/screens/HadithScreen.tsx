import React, { useMemo, useState } from 'react';
import {
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { tr } from '../i18n';
import ScreenHeader from '../components/ScreenHeader';
import type { RootStackParamList } from '../navigation';
import { colors, radius } from '../theme';

type Book = { n: number; title: string; first: number; last: number };
const data: {
  name: string;
  total: number;
  books: Book[];
} = require('../data/bukhari-books.json');

export default function HadithScreen() {
  const nav = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const [filter, setFilter] = useState('');
  const books = useMemo(() => {
    const f = filter.trim().toLowerCase();
    return f
      ? data.books.filter(
          b => b.title.toLowerCase().includes(f) || String(b.n) === f,
        )
      : data.books;
  }, [filter]);

  return (
    <View style={styles.screen}>
      <ScreenHeader title={tr('Sahih Bukhari')} back />
      <FlatList
        data={books}
        keyExtractor={b => String(b.n)}
        contentContainerStyle={styles.list}
        keyboardShouldPersistTaps="handled"
        ListHeaderComponent={
          <View style={styles.head}>
            <Text style={styles.headAr}>صحيح البخاري</Text>
            <Text style={styles.headEn}>{tr('Sahih Bukhari')}</Text>
            <Text style={styles.headSub}>
              {tr('Total Books: {n}', { n: data.books.length })} •{' '}
              {tr('Total Hadiths: {n}', { n: data.total })}
            </Text>
            <TextInput
              style={styles.filter}
              placeholder={tr('Filter books')}
              placeholderTextColor={colors.muted}
              value={filter}
              onChangeText={setFilter}
            />
          </View>
        }
        renderItem={({ item }) => (
          <Pressable
            style={styles.card}
            onPress={() =>
              nav.navigate('HadithBook', { book: item.n, title: item.title })
            }
          >
            <View style={styles.num}>
              <Text style={styles.numText}>{item.n}</Text>
            </View>
            <Text style={styles.title}>{item.title}</Text>
            <View style={styles.meta}>
              <Text style={styles.chip}>
                {tr('Range: {from} - {to}', {
                  from: item.first,
                  to: item.last,
                })}
              </Text>
              <Text style={styles.chip}>
                {tr('Total Hadiths: {n}', { n: item.last - item.first + 1 })}
              </Text>
            </View>
          </Pressable>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.cream },
  list: { padding: 16, paddingBottom: 40, gap: 12 },
  head: { alignItems: 'center', gap: 4, marginBottom: 4 },
  headAr: { fontSize: 32, color: colors.gold },
  headEn: { fontSize: 18, fontWeight: '800', color: colors.text },
  headSub: { color: colors.muted, fontSize: 13 },
  filter: {
    alignSelf: 'stretch',
    marginTop: 10,
    padding: 12,
    borderRadius: radius.sm,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    color: colors.text,
  },
  card: {
    backgroundColor: '#F2ECDF',
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 16,
    alignItems: 'center',
  },
  num: {
    position: 'absolute',
    left: 14,
    top: 14,
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: colors.sage,
    alignItems: 'center',
    justifyContent: 'center',
  },
  numText: { color: colors.white, fontWeight: '800', fontSize: 12 },
  title: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.text,
    textAlign: 'center',
    paddingHorizontal: 34,
  },
  meta: { flexDirection: 'row', gap: 10, marginTop: 10 },
  chip: {
    backgroundColor: colors.card,
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 4,
    fontSize: 12,
    color: colors.muted,
    overflow: 'hidden',
  },
});
