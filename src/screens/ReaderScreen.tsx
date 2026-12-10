import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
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
import {
  Bookmark,
  Share2,
  Pause,
  Play,
  RotateCcw,
  Square,
  ZoomIn,
  ZoomOut,
} from 'lucide-react-native';
import { tr } from '../i18n';
import ScreenHeader from '../components/ScreenHeader';
import { fetchPara, fetchSurah, JuzAyah } from '../api';
import { useBookmarks } from '../bookmarks';
import { shareText } from '../share';
import { JUZ } from '../juz';
import {
  ayahIndoPak,
  BASMALLAH_WORDS,
  MUSHAF_FONT,
  pageOfAyah,
} from '../mushaf';
import type { RootStackParamList } from '../navigation';
import { useSettings } from '../settings';
import { colors, radius, shadow } from '../theme';
import { useTracker } from '../tracker';

type Props = NativeStackScreenProps<RootStackParamList, 'Reader'>;

const ZOOM_MIN = 0.8;
const ZOOM_MAX = 2;
const ZOOM_STEP = 0.1;

type AyahRow = { type: 'ayah'; key: string; a: JuzAyah };
type HeadRow = {
  type: 'head';
  key: string;
  surah: number;
  name: string;
  arabic: string;
  /** surah banner (para view) — the surah view shows only the Bismillah */
  banner: boolean;
  bismillah: boolean;
  /** para starts in the middle of this surah */
  continued: boolean;
};
type Row = AyahRow | HeadRow;

/** List rows: ayahs, with a header wherever a surah begins. */
function buildRows(ayahs: JuzAyah[], banner: boolean): Row[] {
  const rows: Row[] = [];
  let prev = 0;
  for (const a of ayahs) {
    if (a.surah !== prev) {
      const starts = a.numberInSurah === 1;
      const bismillah = starts && a.surah !== 1 && a.surah !== 9;
      if (banner || bismillah) {
        rows.push({
          type: 'head',
          key: `h${a.surah}`,
          surah: a.surah,
          name: a.surahName,
          arabic: a.surahArabic,
          banner,
          bismillah,
          continued: !starts,
        });
      }
      prev = a.surah;
    }
    rows.push({ type: 'ayah', key: `${a.surah}:${a.numberInSurah}`, a });
  }
  return rows;
}

export default function ReaderScreen({ route }: Props) {
  const params = route.params;
  const juz = 'juz' in params ? params.juz : null;
  const surahNo = 'surah' in params ? params.surah : 0;
  const surahTitle = 'surah' in params ? params.title : '';
  const initialAyah = 'surah' in params ? params.ayah : undefined;
  const juzInfo = juz ? JUZ[juz - 1] : null;

  const [rows, setRows] = useState<Row[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [playing, setPlaying] = useState<number | null>(null);
  const [failed, setFailed] = useState(false);
  const [paused, setPaused] = useState(false);
  const [showZoom, setShowZoom] = useState(false);
  const listRef = useRef<FlatList<Row>>(null);
  const { isBookmarked, toggle } = useBookmarks();
  const { settings, update } = useSettings();
  const zoom = settings.readerZoom;
  const setZoom = (z: number) =>
    update({
      readerZoom:
        Math.round(Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, z)) * 10) / 10,
    });
  const z = useMemo(() => zoomStyles(zoom), [zoom]);

  useEffect(() => {
    const load: Promise<JuzAyah[]> = juz
      ? fetchPara(juz)
      : fetchSurah(surahNo).then(list =>
          list.map(a => ({
            ...a,
            surah: surahNo,
            surahName: surahTitle,
            surahArabic: '',
          })),
        );
    load.then(
      list => setRows(buildRows(list, !!juz)),
      e => setError(String(e.message ?? e)),
    );
  }, [juz, surahNo, surahTitle]);

  useEffect(() => {
    if (rows.length && initialAyah && initialAyah > 1) {
      const index = rows.findIndex(
        r => r.type === 'ayah' && r.a.numberInSurah === initialAyah,
      );
      setTimeout(
        () => listRef.current?.scrollToIndex({ index, animated: true }),
        300,
      );
    }
  }, [rows, initialAyah]);

  // Remember the first visible ayah as "Last Seen" (debounced).
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pageTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const { markPage } = useTracker();
  const markPageRef = useRef(markPage);
  markPageRef.current = markPage;
  const updateRef = useRef(update);
  updateRef.current = update;
  const onViewable = useCallback(
    ({ viewableItems }: { viewableItems: ListViewToken[] }) => {
      const first = viewableItems
        .map(v => v.item as Row)
        .find((r): r is AyahRow => r.type === 'ayah')?.a;
      if (!first) {
        return;
      }
      if (saveTimer.current) {
        clearTimeout(saveTimer.current);
      }
      saveTimer.current = setTimeout(
        () =>
          updateRef.current({
            lastRead: {
              surah: first.surah,
              title: first.surahName,
              ayah: first.numberInSurah,
            },
          }),
        800,
      );
      // count the page towards the khatam once it has stayed in view a while
      if (pageTimer.current) {
        clearTimeout(pageTimer.current);
      }
      pageTimer.current = setTimeout(
        () => markPageRef.current(pageOfAyah(first.surah, first.numberInSurah)),
        4000,
      );
    },
    [],
  );
  useEffect(
    () => () => {
      if (pageTimer.current) {
        clearTimeout(pageTimer.current);
      }
    },
    [],
  );

  const play = (index: number) => {
    if (playing === index) {
      setPaused(p => !p);
      return;
    }
    setPlaying(index);
    setPaused(false);
    setFailed(false);
    listRef.current?.scrollToIndex({
      index,
      animated: true,
      viewPosition: 0.2,
    });
  };
  const onEnd = () => {
    const next =
      playing === null
        ? -1
        : rows.findIndex((r, i) => i > playing && r.type === 'ayah');
    if (next >= 0) {
      play(next);
    } else {
      setPlaying(null);
    }
  };
  const stop = () => {
    setPlaying(null);
    setPaused(false);
  };

  const langToggles = (
    <>
      <Pressable
        hitSlop={8}
        onPress={() => setShowZoom(v => !v)}
        style={[styles.chip, styles.zoomChip, showZoom && styles.chipOn]}
      >
        <ZoomIn size={14} color={showZoom ? colors.white : colors.sage} />
      </Pressable>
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

  const currentRow = playing !== null ? rows[playing] : null;
  const current = currentRow?.type === 'ayah' ? currentRow.a : null;
  const title = juzInfo
    ? tr('Chapter {n}', { n: juzInfo.n })
    : `${surahNo}. ${surahTitle}`;

  return (
    <View style={styles.screen}>
      <ScreenHeader title={title} back right={langToggles} sideWidth={112} />
      {showZoom && (
        <View style={styles.zoomBar}>
          <Pressable
            hitSlop={8}
            style={styles.zoomBtn}
            disabled={zoom <= ZOOM_MIN}
            onPress={() => setZoom(zoom - ZOOM_STEP)}
          >
            <ZoomOut
              size={20}
              color={zoom <= ZOOM_MIN ? colors.border : colors.green}
            />
          </Pressable>
          <Text style={styles.zoomText}>{Math.round(zoom * 100)}%</Text>
          <Pressable
            hitSlop={8}
            style={styles.zoomBtn}
            disabled={zoom >= ZOOM_MAX}
            onPress={() => setZoom(zoom + ZOOM_STEP)}
          >
            <ZoomIn
              size={20}
              color={zoom >= ZOOM_MAX ? colors.border : colors.green}
            />
          </Pressable>
          <Pressable
            hitSlop={8}
            style={styles.zoomBtn}
            disabled={zoom === 1}
            onPress={() => setZoom(1)}
          >
            <RotateCcw
              size={18}
              color={zoom === 1 ? colors.border : colors.green}
            />
          </Pressable>
        </View>
      )}
      {error ? (
        <View style={styles.center}>
          <Text style={styles.muted}>
            {juz
              ? tr('Could not load chapter: {error}', { error })
              : tr('Could not load surah: {error}', { error })}
          </Text>
        </View>
      ) : !rows.length ? (
        <View style={styles.center}>
          <ActivityIndicator color={colors.green} size="large" />
        </View>
      ) : (
        <FlatList
          ref={listRef}
          data={rows}
          keyExtractor={r => r.key}
          extraData={z}
          contentContainerStyle={styles.list}
          ListHeaderComponent={
            juzInfo ? (
              <View style={styles.juzCard}>
                <Text style={styles.juzArabic}>{juzInfo.arabic}</Text>
                <Text style={styles.juzName}>
                  {tr('Chapter {n}', { n: juzInfo.n })} · {juzInfo.name}
                </Text>
              </View>
            ) : undefined
          }
          onViewableItemsChanged={onViewable}
          viewabilityConfig={{ itemVisiblePercentThreshold: 50 }}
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
          renderItem={({ item: row, index }) => {
            if (row.type === 'head') {
              return (
                <View style={styles.bismillahCard}>
                  {row.banner && (
                    <View style={styles.banner}>
                      <Text style={styles.bannerName}>
                        {row.surah}. {row.name}
                        {row.continued ? ` (${tr('continued')})` : ''}
                      </Text>
                      <Text style={styles.bannerArabic}>{row.arabic}</Text>
                    </View>
                  )}
                  {row.bismillah && (
                    <Text
                      style={[styles.bismillah, styles.indoPak, z.bismillah]}
                    >
                      {BASMALLAH_WORDS.join(' ')}
                    </Text>
                  )}
                </View>
              );
            }
            const item = row.a;
            const active = playing === index;
            const marked = isBookmarked(item.surah, item.numberInSurah);
            return (
              <View style={[styles.ayah, active && styles.ayahActive]}>
                <View style={styles.toolbar}>
                  <View style={styles.numBadge}>
                    <Text style={styles.numText}>
                      {juz ? `${item.surah}:` : ''}
                      {item.numberInSurah}
                    </Text>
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
                          surah: item.surah,
                          surahName: item.surahName,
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
                    <Pressable
                      hitSlop={10}
                      accessibilityLabel={tr('Share ayah')}
                      onPress={() =>
                        shareText({
                          arabic: item.arabic,
                          urdu: item.urdu,
                          english: item.english,
                          reference: `Quran ${item.surahName} ${item.surah}:${item.numberInSurah}`,
                        })
                      }
                    >
                      <Share2 size={20} color={colors.green} />
                    </Pressable>
                  </View>
                </View>
                <AyahArabic
                  surah={item.surah}
                  ayah={item.numberInSurah}
                  fallback={item.arabic}
                  style={z.arabic}
                />
                {settings.showUrdu && (
                  <Text style={[styles.urdu, z.urdu]}>{item.urdu}</Text>
                )}
                {settings.showEnglish && (
                  <Text style={[styles.english, z.english]}>
                    {item.english}
                  </Text>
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
            onError={() => {
              setFailed(true);
              stop();
            }}
            playInBackground
            ignoreSilentSwitch="ignore"
            style={styles.hidden}
          />
          <View style={styles.player}>
            <Text style={styles.playerText}>
              {current.surahName} {current.surah}:{current.numberInSurah} ·
              Mishary Alafasy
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

/**
 * An ayah in the same Indo-Pak text and font as the 16-line Quran, ending
 * with its numbered circle. Falls back to the API's text if the ayah is not
 * in the local data.
 */
function AyahArabic({
  surah,
  ayah,
  fallback,
  style,
}: {
  surah: number;
  ayah: number;
  fallback: string;
  style: object;
}) {
  const indo = useMemo(() => ayahIndoPak(surah, ayah), [surah, ayah]);
  if (!indo) {
    return <Text style={[styles.arabic, style]}>{fallback}</Text>;
  }
  return (
    <Text style={[styles.arabic, styles.indoPak, style]}>
      {indo.words.join(' ')} <Text style={styles.ayahEnd}>{indo.end}</Text>
    </Text>
  );
}

/** Text sizes scaled by the reader zoom. */
function zoomStyles(k: number) {
  return StyleSheet.create({
    arabic: { fontSize: 27 * k, lineHeight: 52 * k },
    urdu: { fontSize: 18 * k, lineHeight: 34 * k },
    english: { fontSize: 15 * k, lineHeight: 22 * k },
    bismillah: { fontSize: 26 * k, lineHeight: 46 * k },
  });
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
  zoomChip: { paddingVertical: 3, marginRight: 2 },
  zoomBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 14,
    marginHorizontal: 14,
    marginBottom: 8,
    paddingVertical: 6,
    borderRadius: radius.md,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
  },
  zoomBtn: { padding: 6 },
  zoomText: {
    minWidth: 52,
    textAlign: 'center',
    fontWeight: '800',
    color: colors.text,
  },
  juzCard: {
    alignItems: 'center',
    paddingVertical: 14,
    borderRadius: radius.md,
    backgroundColor: colors.sand,
    borderWidth: 1,
    borderColor: colors.sandDark,
    gap: 4,
  },
  juzArabic: { fontSize: 30, color: colors.green },
  juzName: { fontSize: 14, fontWeight: '700', color: colors.muted },
  banner: { alignItems: 'center', gap: 2, marginBottom: 4 },
  bannerName: { color: colors.white, fontWeight: '800', fontSize: 16 },
  bannerArabic: { color: colors.goldLight, fontSize: 22 },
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
  indoPak: { fontFamily: MUSHAF_FONT },
  ayahEnd: { color: colors.green },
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
