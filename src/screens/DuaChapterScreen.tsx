import React, { useRef, useState } from 'react';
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
import { Pause, Play, Repeat, Share2, Square } from 'lucide-react-native';
import { tr } from '../i18n';
import { shareText } from '../share';
import ScreenHeader from '../components/ScreenHeader';
import { chapter, duaAudioUrl } from '../duas';
import type { RootStackParamList } from '../navigation';
import { useSettings } from '../settings';
import { colors, radius, shadow } from '../theme';

type Props = NativeStackScreenProps<RootStackParamList, 'DuaChapter'>;

export default function DuaChapterScreen({ route }: Props) {
  const c = chapter(route.params.id);
  const { settings, update } = useSettings();
  const showUrdu = settings.showUrdu;
  const [playing, setPlaying] = useState<number | null>(null);
  const [paused, setPaused] = useState(false);
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);
  /** keep going to the next dua when one finishes ("Play all") */
  const [playAll, setPlayAll] = useState(false);
  const listRef = useRef<FlatList<(typeof c.duas)[number]>>(null);

  const play = (index: number, all = playAll) => {
    setFailed(false);
    if (playing === index) {
      setPaused(p => !p);
      return;
    }
    setPlayAll(all);
    setPlaying(index);
    setPaused(false);
    setLoading(true);
    listRef.current?.scrollToIndex({
      index,
      animated: true,
      viewPosition: 0.1,
    });
  };
  const stop = () => {
    setPlaying(null);
    setPaused(false);
    setLoading(false);
  };
  /** next dua (after `from`) that has a recitation, for "Play all" */
  const nextAudio = (from: number) =>
    c.duas.findIndex((d, i) => i > from && d.audio > 0);
  const hasAudio = c.duas.filter(d => d.audio > 0).length;
  const onEnd = () => {
    const next = playing !== null ? nextAudio(playing) : -1;
    if (playAll && next >= 0) play(next, true);
    else stop();
  };
  const current = playing !== null ? c.duas[playing] : null;

  return (
    <View style={styles.screen}>
      <ScreenHeader title={tr('Masnoon Dua')} back />
      <FlatList
        data={c.duas}
        keyExtractor={(_, i) => String(i)}
        ref={listRef}
        contentContainerStyle={[styles.list, current && styles.listPlaying]}
        onScrollToIndexFailed={info =>
          listRef.current?.scrollToOffset({
            offset: info.averageItemLength * info.index,
          })
        }
        ListHeaderComponent={
          <View style={styles.head}>
            <Text style={styles.headAr}>{c.titleAr}</Text>
            <Text style={styles.headUr}>{c.titleUr}</Text>
            <Text style={styles.headEn}>{c.title}</Text>
            <Pressable
              style={[styles.urToggle, showUrdu && styles.urToggleOn]}
              onPress={() => update({ showUrdu: !showUrdu })}
            >
              <Text
                style={[styles.urToggleText, showUrdu && styles.urToggleTextOn]}
              >
                اردو ترجمہ {showUrdu ? '✓' : ''}
              </Text>
            </Pressable>
            {hasAudio > 1 && (
              <Pressable
                style={styles.playAll}
                onPress={() =>
                  playAll && current ? stop() : play(nextAudio(-1), true)
                }
              >
                {playAll && current ? (
                  <Square size={14} color={colors.green} fill={colors.green} />
                ) : (
                  <Play size={14} color={colors.green} fill={colors.green} />
                )}
                <Text style={styles.playAllText}>
                  {playAll && current ? tr('Stop') : tr('Play all')}
                </Text>
              </Pressable>
            )}
          </View>
        }
        renderItem={({ item, index }) => {
          const active = playing === index;
          return (
            <View style={[styles.card, active && styles.cardActive]}>
              <View style={styles.top}>
                <View style={styles.num}>
                  <Text style={styles.numText}>{index + 1}</Text>
                </View>
                <View style={styles.topRight}>
                  <Pressable
                    hitSlop={10}
                    accessibilityLabel={tr('Share dua')}
                    onPress={() =>
                      shareText({
                        title: c.title,
                        arabic: item.ar,
                        urdu: item.ur,
                        english: item.en,
                        reference: 'Hisn al-Muslim',
                      })
                    }
                  >
                    <Share2 size={18} color={colors.green} />
                  </Pressable>
                  {item.repeat > 1 && (
                    <View style={styles.repeat}>
                      <Repeat size={12} color={colors.green} />
                      <Text style={styles.repeatText}>{item.repeat}×</Text>
                    </View>
                  )}
                  {item.audio > 0 && (
                    <Pressable
                      hitSlop={10}
                      style={styles.playBtn}
                      onPress={() => play(index, false)}
                      accessibilityLabel={
                        active && !paused ? tr('Pause') : tr('Play')
                      }
                    >
                      {active && loading ? (
                        <ActivityIndicator size="small" color={colors.white} />
                      ) : active && !paused ? (
                        <Pause
                          size={16}
                          color={colors.white}
                          fill={colors.white}
                        />
                      ) : (
                        <Play
                          size={16}
                          color={colors.white}
                          fill={colors.white}
                        />
                      )}
                    </Pressable>
                  )}
                </View>
              </View>
              {!!item.ar && <Text style={styles.ar}>{item.ar}</Text>}
              {!!item.tr && <Text style={styles.tr}>{item.tr.trim()}</Text>}
              {showUrdu && <Text style={styles.ur}>{item.ur}</Text>}
              <Text style={styles.en}>{item.en.trim()}</Text>
            </View>
          );
        }}
      />

      {current && (
        <>
          <Video
            source={{ uri: duaAudioUrl(current) }}
            paused={paused}
            onLoad={() => setLoading(false)}
            onEnd={onEnd}
            onError={() => {
              setFailed(true);
              stop();
            }}
            playInBackground
            ignoreSilentSwitch="ignore"
            style={styles.hidden}
          />
          <View style={styles.player}>
            <Text style={styles.playerText} numberOfLines={1}>
              {tr('Dua {n} of {total}', {
                n: playing! + 1,
                total: c.duas.length,
              })}
              {playAll ? ` · ${tr('Playing all')}` : ''}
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
      {failed && !current && (
        <Pressable style={styles.player} onPress={() => setFailed(false)}>
          <Text style={styles.playerText}>
            {tr('Could not play the audio. Check your internet connection.')}
          </Text>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.cream },
  list: { padding: 16, paddingBottom: 40, gap: 12 },
  listPlaying: { paddingBottom: 110 },
  playAll: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 12,
    backgroundColor: colors.goldLight,
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 7,
  },
  playAllText: { color: colors.green, fontWeight: '800' },
  cardActive: { backgroundColor: colors.sageLight, borderColor: colors.sage },
  topRight: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  playBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.green,
    alignItems: 'center',
    justifyContent: 'center',
  },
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
  ur: {
    fontSize: 18,
    lineHeight: 34,
    textAlign: 'right',
    writingDirection: 'rtl',
    color: colors.green,
    marginTop: 2,
  },
  en: { color: colors.muted, marginTop: 8, lineHeight: 21 },
  headUr: {
    color: colors.white,
    fontSize: 18,
    lineHeight: 30,
    marginTop: 4,
    textAlign: 'center',
    writingDirection: 'rtl',
  },
  urToggle: {
    marginTop: 10,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.goldLight,
    paddingHorizontal: 12,
    paddingVertical: 4,
  },
  urToggleOn: { backgroundColor: colors.goldLight },
  urToggleText: { color: colors.goldLight, fontWeight: '700' },
  urToggleTextOn: { color: colors.green },
});
