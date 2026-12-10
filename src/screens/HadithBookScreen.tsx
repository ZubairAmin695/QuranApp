import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Share2 } from 'lucide-react-native';
import { tr } from '../i18n';
import ScreenHeader from '../components/ScreenHeader';
import { fetchBukhariBook, Hadith } from '../api';
import type { RootStackParamList } from '../navigation';
import { useSettings } from '../settings';
import { shareText } from '../share';
import { colors, radius } from '../theme';

type Props = NativeStackScreenProps<RootStackParamList, 'HadithBook'>;

export default function HadithBookScreen({ route }: Props) {
  const { book, title } = route.params;
  const { settings, update } = useSettings();
  const [hadiths, setHadiths] = useState<Hadith[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = () => {
    setError(null);
    fetchBukhariBook(book).then(setHadiths, e =>
      setError(String(e.message ?? e)),
    );
  };
  useEffect(load, [book]);

  const toggles = (
    <>
      <Pressable
        hitSlop={8}
        onPress={() => update({ showEnglish: !settings.showEnglish })}
        style={[styles.chip, settings.showEnglish && styles.chipOn]}
      >
        <Text
          style={[styles.chipText, settings.showEnglish && styles.chipTextOn]}
        >
          EN
        </Text>
      </Pressable>
      <Pressable
        hitSlop={8}
        onPress={() => update({ showUrdu: !settings.showUrdu })}
        style={[styles.chip, settings.showUrdu && styles.chipOn]}
      >
        <Text style={[styles.chipText, settings.showUrdu && styles.chipTextOn]}>
          اردو
        </Text>
      </Pressable>
    </>
  );

  return (
    <View style={styles.screen}>
      <ScreenHeader title={`${book}. ${title}`} back right={toggles} />
      {error ? (
        <View style={styles.center}>
          <Text style={styles.muted}>
            {tr('Could not load this book: {error}', { error })}
          </Text>
          <Pressable style={styles.btn} onPress={load}>
            <Text style={styles.btnText}>{tr('Retry')}</Text>
          </Pressable>
        </View>
      ) : !hadiths ? (
        <ActivityIndicator
          style={styles.loading}
          color={colors.green}
          size="large"
        />
      ) : (
        <FlatList
          data={hadiths}
          keyExtractor={h => String(h.number)}
          contentContainerStyle={styles.list}
          initialNumToRender={4}
          renderItem={({ item }) => (
            <View style={styles.card}>
              <View style={styles.numRow}>
                <Text style={styles.num}>
                  {tr('Hadith')} {item.number}
                </Text>
                <View style={styles.refRow}>
                  <Text style={styles.ref}>
                    {tr('Bukhari')} {item.number}
                  </Text>
                  <Pressable
                    hitSlop={10}
                    accessibilityLabel={tr('Share hadith')}
                    onPress={() =>
                      shareText({
                        arabic: item.arabic,
                        urdu: item.urdu,
                        english: item.english,
                        reference: `Sahih al-Bukhari ${item.number}`,
                      })
                    }
                  >
                    <Share2 size={18} color={colors.green} />
                  </Pressable>
                </View>
              </View>
              {!!item.arabic && <Text style={styles.ar}>{item.arabic}</Text>}
              {settings.showUrdu && !!item.urdu && (
                <Text style={styles.ur}>{item.urdu}</Text>
              )}
              {settings.showEnglish && !!item.english && (
                <Text style={styles.en}>{item.english}</Text>
              )}
            </View>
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
    gap: 12,
  },
  loading: { marginTop: 60 },
  muted: { color: colors.muted, textAlign: 'center' },
  btn: {
    backgroundColor: colors.green,
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 10,
  },
  btnText: { color: colors.white, fontWeight: '700' },
  chip: {
    borderWidth: 1,
    borderColor: colors.sage,
    borderRadius: 12,
    paddingHorizontal: 7,
    paddingVertical: 2,
  },
  chipOn: { backgroundColor: colors.sage },
  chipText: { fontSize: 12, color: colors.sage, fontWeight: '700' },
  chipTextOn: { color: colors.white },
  list: { padding: 14, paddingBottom: 40, gap: 12 },
  card: {
    backgroundColor: colors.card,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 16,
  },
  numRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  num: { color: colors.green, fontWeight: '800' },
  ref: { color: colors.gold, fontWeight: '700', fontSize: 12 },
  refRow: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  ar: {
    fontSize: 20,
    lineHeight: 38,
    textAlign: 'right',
    writingDirection: 'rtl',
    color: colors.text,
  },
  ur: {
    fontSize: 17,
    lineHeight: 32,
    textAlign: 'right',
    writingDirection: 'rtl',
    color: colors.green,
    marginTop: 10,
  },
  en: { color: colors.muted, lineHeight: 22, marginTop: 10 },
});
