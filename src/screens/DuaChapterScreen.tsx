import React from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Repeat } from 'lucide-react-native';
import ScreenHeader from '../components/ScreenHeader';
import { chapter } from '../duas';
import type { RootStackParamList } from '../navigation';
import { colors, radius } from '../theme';

type Props = NativeStackScreenProps<RootStackParamList, 'DuaChapter'>;

export default function DuaChapterScreen({ route }: Props) {
  const c = chapter(route.params.id);
  return (
    <View style={styles.screen}>
      <ScreenHeader title="Masnoon Dua" back />
      <FlatList
        data={c.duas}
        keyExtractor={(_, i) => String(i)}
        contentContainerStyle={styles.list}
        ListHeaderComponent={
          <View style={styles.head}>
            <Text style={styles.headAr}>{c.titleAr}</Text>
            <Text style={styles.headEn}>{c.title}</Text>
          </View>
        }
        renderItem={({ item, index }) => (
          <View style={styles.card}>
            <View style={styles.top}>
              <View style={styles.num}>
                <Text style={styles.numText}>{index + 1}</Text>
              </View>
              {item.repeat > 1 && (
                <View style={styles.repeat}>
                  <Repeat size={12} color={colors.green} />
                  <Text style={styles.repeatText}>{item.repeat}×</Text>
                </View>
              )}
            </View>
            <Text style={styles.ar}>{item.ar}</Text>
            {!!item.tr && <Text style={styles.tr}>{item.tr}</Text>}
            <Text style={styles.en}>{item.en}</Text>
          </View>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.cream },
  list: { padding: 16, paddingBottom: 40, gap: 12 },
  head: {
    backgroundColor: colors.green,
    borderRadius: radius.md,
    padding: 16,
    alignItems: 'center',
  },
  headAr: { color: colors.goldLight, fontSize: 22, textAlign: 'center' },
  headEn: {
    color: colors.white,
    marginTop: 4,
    textAlign: 'center',
    fontWeight: '600',
  },
  card: {
    backgroundColor: colors.card,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 16,
  },
  top: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  num: {
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: colors.gold,
    alignItems: 'center',
    justifyContent: 'center',
  },
  numText: { color: colors.gold, fontWeight: '800', fontSize: 12 },
  repeat: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.sageLight,
    borderRadius: 10,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  repeatText: { color: colors.green, fontWeight: '800', fontSize: 12 },
  ar: {
    fontSize: 22,
    lineHeight: 42,
    textAlign: 'right',
    writingDirection: 'rtl',
    color: colors.text,
  },
  tr: {
    fontStyle: 'italic',
    color: colors.sage,
    marginTop: 10,
    lineHeight: 20,
  },
  en: { color: colors.muted, marginTop: 8, lineHeight: 21 },
});
