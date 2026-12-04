import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Video from 'react-native-video';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Ayah, fetchSurah } from '../api';
import { useBookmarks } from '../bookmarks';
import type { RootStackParamList } from '../navigation';
import { colors } from '../theme';

type Props = NativeStackScreenProps<RootStackParamList, 'Reader'>;

export default function ReaderScreen({ route, navigation }: Props) {
  const { surah, title, ayah: initialAyah } = route.params;
  const [ayahs, setAyahs] = useState<Ayah[]>([]);
  const [error, setError] = useState<string | null>(null);
  // Index of the ayah currently loaded in the player (null = nothing playing).
  const [playing, setPlaying] = useState<number | null>(null);
  const [paused, setPaused] = useState(false);
  const listRef = useRef<FlatList<Ayah>>(null);
  const { isBookmarked, toggle } = useBookmarks();

  useLayoutEffect(() => {
    navigation.setOptions({ title: `${surah}. ${title}` });
  }, [navigation, surah, title]);

  useEffect(() => {
    fetchSurah(surah).then(setAyahs, e => setError(String(e.message ?? e)));
  }, [surah]);

  // Jump to a specific ayah when opened from search or bookmarks.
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

  const onEnd = () => {
    if (playing !== null && playing + 1 < ayahs.length) {
      play(playing + 1);
    } else {
      setPlaying(null);
    }
  };

  const stop = () => {
    setPlaying(null);
    setPaused(false);
  };

  if (error) {
    return (
      <View style={styles.center}>
        <Text style={styles.muted}>Could not load surah: {error}</Text>
      </View>
    );
  }
  if (!ayahs.length) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={colors.primary} size="large" />
      </View>
    );
  }

  const current = playing !== null ? ayahs[playing] : null;

  return (
    <View style={styles.container}>
      <FlatList
        ref={listRef}
        data={ayahs}
        keyExtractor={a => String(a.numberInSurah)}
        contentContainerStyle={styles.listContent}
        onScrollToIndexFailed={info =>
          setTimeout(
            () =>
              listRef.current?.scrollToIndex({
                index: info.index,
                animated: true,
              }),
            200,
          )
        }
        renderItem={({ item, index }) => {
          const active = playing === index;
          const marked = isBookmarked(surah, item.numberInSurah);
          return (
            <View style={[styles.ayah, active && styles.ayahActive]}>
              <View style={styles.toolbar}>
                <Text style={styles.ayahNo}>
                  {surah}:{item.numberInSurah}
                </Text>
                <View style={styles.actions}>
                  <Pressable hitSlop={10} onPress={() => play(index)}>
                    <Text style={styles.action}>
                      {active && !paused ? '❚❚ Pause' : '▶ Play'}
                    </Text>
                  </Pressable>
                  <Pressable
                    hitSlop={10}
                    onPress={() =>
                      toggle({
                        surah,
                        surahName: title,
                        ayah: item.numberInSurah,
                        text: item.translation,
                      })
                    }
                  >
                    <Text style={[styles.action, marked && styles.marked]}>
                      {marked ? '★ Saved' : '☆ Save'}
                    </Text>
                  </Pressable>
                </View>
              </View>
              <Text style={styles.arabic}>{item.arabic}</Text>
              <Text style={styles.translation}>{item.translation}</Text>
            </View>
          );
        }}
      />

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
              Playing {surah}:{current.numberInSurah} — Mishary Alafasy
            </Text>
            <Pressable hitSlop={10} onPress={() => setPaused(p => !p)}>
              <Text style={styles.playerBtn}>{paused ? '▶' : '❚❚'}</Text>
            </Pressable>
            <Pressable hitSlop={10} onPress={stop}>
              <Text style={styles.playerBtn}>■</Text>
            </Pressable>
          </View>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    backgroundColor: colors.background,
  },
  muted: { color: colors.muted, textAlign: 'center' },
  listContent: { paddingBottom: 90 },
  ayah: {
    backgroundColor: colors.card,
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  ayahActive: { backgroundColor: colors.primaryLight },
  toolbar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  ayahNo: { color: colors.gold, fontWeight: '700' },
  actions: { flexDirection: 'row', gap: 18 },
  action: { color: colors.primary, fontWeight: '600' },
  marked: { color: colors.gold },
  arabic: {
    fontSize: 26,
    lineHeight: 50,
    textAlign: 'right',
    writingDirection: 'rtl',
    color: colors.text,
  },
  translation: {
    fontSize: 15,
    lineHeight: 22,
    color: colors.muted,
    marginTop: 8,
  },
  hidden: { width: 0, height: 0 },
  player: {
    position: 'absolute',
    left: 12,
    right: 12,
    bottom: 20,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 18,
    backgroundColor: colors.primary,
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  playerText: { flex: 1, color: '#fff' },
  playerBtn: { color: '#fff', fontSize: 18 },
});
