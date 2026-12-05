import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
  ListViewToken,
} from 'react-native';
import Video from 'react-native-video';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Bookmark, Pause, Play, Square } from 'lucide-react-native';
import ScreenHeader from '../components/ScreenHeader';
import { Ayah, fetchSurah } from '../api';
import { useBookmarks } from '../bookmarks';
import type { RootStackParamList } from '../navigation';
import { useSettings } from '../settings';
import { colors, radius, shadow } from '../theme';

type Props = NativeStackScreenProps<RootStackParamList, 'Reader'>;

const BISMILLAH = 'بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ';

export default function ReaderScreen({ route }: Props) {
  const { surah, title, ayah: initialAyah } = route.params;
  const [ayahs, setAyahs] = useState<Ayah[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [playing, setPlaying] = useState<number | null>(null);
  const [paused, setPaused] = useState(false);
  const listRef = useRef<FlatList<Ayah>>(null);
  const { isBookmarked, toggle } = useBookmarks();
  const { settings, update } = useSettings();

  useEffect(() => {
    fetchSurah(surah).then(setAyahs, e => setError(String(e.message ?? e)));
  }, [surah]);

  useEffect(() => {
    if (ayahs.length && initialAyah && initialAyah > 1) {
      setTimeout(
        () =>
          listRef.current?.scrollToIndex({
            index: initialAyah - 1,
            animated: true,
          }),
        300,
      );
    }
  }, [ayahs, initialAyah]);

  // Remember the first visible ayah as "Last Seen" (debounced).
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const updateRef = useRef(update);
  updateRef.current = update;
  const onViewable = useCallback(
    ({ viewableItems }: { viewableItems: ListViewToken[] }) => {
      const first = viewableItems[0]?.item as Ayah | undefined;
      if (!first) {
        return;
      }
      if (saveTimer.current) {
        clearTimeout(saveTimer.current);
      }
      saveTimer.current = setTimeout(
        () =>
          updateRef.current({
            lastRead: { surah, title, ayah: first.numberInSurah },
          }),
        800,
      );
    },
    [surah, title],
  );

  const play = (index: number) => {
    if (playing === index) {
      setPaused(p => !p);
      return;
    }
    setPlaying(index);
    setPaused(false);
    listRef.current?.scrollToIndex({
      index,
      animated: true,
      viewPosition: 0.2,
    });
  };
  const onEnd = () =>
    playing !== null && playing + 1 < ayahs.length
      ? play(playing + 1)
      : setPlaying(null);
  const stop = () => {
    setPlaying(null);
    setPaused(false);
  };

  const langToggles = (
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

  const current = playing !== null ? ayahs[playing] : null;

  return (
    <View style={styles.screen}>
      <ScreenHeader title={`${surah}. ${title}`} back right={langToggles} />
      {error ? (
        <View style={styles.center}>
          <Text style={styles.muted}>Could not load surah: {error}</Text>
        </View>
      ) : !ayahs.length ? (
        <View style={styles.center}>
          <ActivityIndicator color={colors.green} size="large" />
        </View>
      ) : (
        <FlatList
          ref={listRef}
          data={ayahs}
          keyExtractor={a => String(a.numberInSurah)}
          contentContainerStyle={styles.list}
          onViewableItemsChanged={onViewable}
          viewabilityConfig={{ itemVisiblePercentThreshold: 50 }}
          ListHeaderComponent={
            surah !== 1 && surah !== 9 ? (
              <View style={styles.bismillahCard}>
                <Text style={styles.bismillah}>{BISMILLAH}</Text>
              </View>
            ) : undefined
          }
          onScrollToIndexFailed={info => {
            // Row not rendered yet: jump near it by average height so it
            // gets rendered, then scroll to it precisely.
            listRef.current?.scrollToOffset({
              offset: info.averageItemLength * info.index,
              animated: false,
            });
            setTimeout(
              () =>
                listRef.current?.scrollToIndex({
                  index: info.index,
                  animated: true,
                }),
              250,
            );
          }}
          renderItem={({ item, index }) => {
            const active = playing === index;
            const marked = isBookmarked(surah, item.numberInSurah);
            return (
              <View style={[styles.ayah, active && styles.ayahActive]}>
                <View style={styles.toolbar}>
                  <View style={styles.numBadge}>
                    <Text style={styles.numText}>{item.numberInSurah}</Text>
                  </View>
                  <View style={styles.actions}>
                    <Pressable hitSlop={10} onPress={() => play(index)}>
                      {active && !paused ? (
                        <Pause size={20} color={colors.green} />
                      ) : (
                        <Play size={20} color={colors.green} />
                      )}
                    </Pressable>
                    <Pressable
                      hitSlop={10}
                      onPress={() =>
                        toggle({
                          surah,
                          surahName: title,
                          ayah: item.numberInSurah,
                          text: item.english,
                        })
                      }
                    >
                      <Bookmark
                        size={20}
                        color={marked ? colors.gold : colors.green}
                        fill={marked ? colors.gold : 'transparent'}
                      />
                    </Pressable>
                  </View>
                </View>
                <Text style={styles.arabic}>{item.arabic}</Text>
                {settings.showUrdu && (
                  <Text style={styles.urdu}>{item.urdu}</Text>
                )}
                {settings.showEnglish && (
                  <Text style={styles.english}>{item.english}</Text>
                )}
              </View>
            );
          }}
        />
      )}

      {current && (
        <>
          <Video
            source={{ uri: current.audio }}
            paused={paused}
            onEnd={onEnd}
            onError={stop}
            playInBackground
            ignoreSilentSwitch="ignore"
            style={styles.hidden}
          />
          <View style={styles.player}>
            <Text style={styles.playerText}>
              {title} {surah}:{current.numberInSurah} · Mishary Alafasy
            </Text>
            <Pressable hitSlop={10} onPress={() => setPaused(p => !p)}>
              {paused ? (
                <Play size={20} color={colors.white} fill={colors.white} />
              ) : (
                <Pause size={20} color={colors.white} fill={colors.white} />
              )}
            </Pressable>
            <Pressable hitSlop={10} onPress={stop}>
              <Square size={18} color={colors.white} fill={colors.white} />
            </Pressable>
          </View>
        </>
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
  muted: { color: colors.muted, textAlign: 'center' },
  list: { paddingHorizontal: 14, paddingBottom: 110, gap: 10 },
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
  bismillahCard: {
    backgroundColor: colors.green,
    borderRadius: radius.md,
    paddingVertical: 14,
    marginBottom: 2,
  },
  bismillah: { color: colors.goldLight, fontSize: 26, textAlign: 'center' },
  ayah: {
    backgroundColor: colors.card,
    borderRadius: radius.md,
    padding: 14,
    borderWidth: 1,
    borderColor: colors.border,
  },
  ayahActive: { backgroundColor: colors.sageLight, borderColor: colors.sage },
  toolbar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  numBadge: {
    minWidth: 30,
    height: 30,
    borderRadius: 15,
    borderWidth: 1.5,
    borderColor: colors.gold,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  numText: { color: colors.gold, fontWeight: '800', fontSize: 12 },
  actions: { flexDirection: 'row', gap: 20 },
  arabic: {
    fontSize: 27,
    lineHeight: 52,
    textAlign: 'right',
    writingDirection: 'rtl',
    color: colors.text,
  },
  urdu: {
    fontSize: 18,
    lineHeight: 34,
    textAlign: 'right',
    writingDirection: 'rtl',
    color: colors.green,
    marginTop: 8,
  },
  english: { fontSize: 15, lineHeight: 22, color: colors.muted, marginTop: 8 },
  hidden: { width: 0, height: 0 },
  player: {
    position: 'absolute',
    left: 14,
    right: 14,
    bottom: 28,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 18,
    backgroundColor: colors.green,
    borderRadius: 18,
    paddingHorizontal: 16,
    paddingVertical: 14,
    ...shadow,
  },
  playerText: { flex: 1, color: colors.white, fontWeight: '600' },
});
