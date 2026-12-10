import React, {
  memo,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  FlatList,
  Modal,
  processColor,
  ScrollView,
  type ScrollViewInstance,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  ChevronLeft,
  ChevronRight,
  List,
  Palette,
  RotateCcw,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react-native';
import {
  BASMALLAH_WORDS,
  Line,
  lineWords,
  MarginMark,
  MUSHAF_FONT,
  pageInfo,
  pageLines,
  pageMarks,
  surahArabicName,
  surahEnglishName,
  surahShortArabic,
  surahStartPage,
  TOTAL_PAGES,
  urduNumber,
  wordAt,
} from '../mushaf';
import { tr } from '../i18n';
import { Rule, TAJWEED, tajweedSegments } from '../tajweed';
import TajweedText from '../components/TajweedText';
import { JUZ, paraOfPage } from '../juz';
import type { RootStackParamList } from '../navigation';
import { useSettings } from '../settings';
import { colors } from '../theme';
import { useTracker } from '../tracker';

type Props = NativeStackScreenProps<RootStackParamList, 'Mushaf'>;
const PAGE_NUMBERS = Array.from({ length: TOTAL_PAGES }, (_, i) => i + 1);
const LINES = 16;
const ZOOM_MIN = 1;
const ZOOM_MAX = 2.5;
const ZOOM_STEP = 0.25;
/** page header strip and outer margin, in multiples of the font size */
const HEAD_EM = 1.35;
const MARGIN_EM = 1.2;

type PageProps = {
  page: number;
  width: number;
  height: number;
  fontSize: number;
  tajweed: boolean;
};

const WORD_COLOR = '#111111';
const QUARTER = ['', 'الربع', 'النصف', 'الثلٰثة'];

/** marks printed in the outer margin beside a line */
function Margin({
  marks,
  width,
  fontSize,
}: {
  marks?: MarginMark[];
  width: number;
  fontSize: number;
}) {
  const small = { fontSize: fontSize * 0.42, lineHeight: fontSize * 0.46 };
  return (
    <View style={[styles.margin, { width }]}>
      {marks?.map((m, k) => {
        if (m[1] === 0) {
          // ruku: number in the surah / ayahs in it / number in the para
          return (
            <View key={k} style={styles.ruku}>
              <Text allowFontScaling={false} style={[styles.rukuNum, small]}>
                {urduNumber(m[2])}
              </Text>
              <View style={styles.rukuMid}>
                <Text allowFontScaling={false} style={[styles.rukuNum, small]}>
                  {urduNumber(m[3])}
                </Text>
                <Text
                  allowFontScaling={false}
                  style={[
                    styles.rukuAin,
                    { fontSize: fontSize * 0.8, lineHeight: fontSize * 0.9 },
                  ]}
                >
                  ع
                </Text>
              </View>
              <Text allowFontScaling={false} style={[styles.rukuNum, small]}>
                {urduNumber(m[4])}
              </Text>
            </View>
          );
        }
        const label =
          m[1] <= 3
            ? QUARTER[m[1]]
            : m[1] === 4
            ? `منزل ${urduNumber(m[2])}`
            : 'سجدہ';
        return (
          <Text
            key={k}
            allowFontScaling={false}
            style={[
              styles.marginLabel,
              m[1] === 5 && styles.sajda,
              { fontSize: fontSize * 0.42, lineHeight: fontSize * 0.7 },
            ]}
          >
            {label}
          </Text>
        );
      })}
    </View>
  );
}

/** one word; with tajweed on, its letters are colour-coded */
function Word({
  id,
  text,
  tajweed,
  style,
}: {
  id: number;
  text: string;
  tajweed: boolean;
  style: { fontSize: number; lineHeight: number };
}) {
  const segs =
    tajweed && id > 0
      ? tajweedSegments(text, wordAt(id + 1), wordAt(id - 1))
      : null;
  if (segs && TajweedText && segs.some(sg => sg.rule)) {
    const spans: number[] = [];
    let at = 0;
    for (const sg of segs) {
      if (sg.rule) {
        spans.push(
          at,
          at + sg.t.length,
          processColor(TAJWEED[sg.rule].color) as number,
        );
      }
      at += sg.t.length;
    }
    return (
      <View>
        {/* invisible copy that gives the word its size in the line */}
        <Text
          allowFontScaling={false}
          style={[styles.word, style, styles.invisible]}
        >
          {text}
        </Text>
        <TajweedText
          style={[styles.overlay, { margin: -style.fontSize }]}
          overhang={style.fontSize}
          text={text}
          spans={spans}
          fontSize={style.fontSize}
          lineHeight={style.lineHeight}
          baseColor={processColor(WORD_COLOR)}
          fontFamily={MUSHAF_FONT}
        />
      </View>
    );
  }
  return (
    <Text allowFontScaling={false} style={[styles.word, style]}>
      {segs && segs.some(sg => sg.rule)
        ? segs.map((sg, k) =>
            sg.rule ? (
              <Text key={k} style={{ color: TAJWEED[sg.rule].color }}>
                {sg.t}
              </Text>
            ) : (
              sg.t
            ),
          )
        : text}
    </Text>
  );
}

const MushafPage = memo(function Page({
  page,
  width,
  height,
  fontSize,
  tajweed,
}: PageProps) {
  const lines = pageLines(page);
  const marks = useMemo(() => pageMarks(page), [page]);
  const info = pageInfo(page);
  const para = paraOfPage(page);
  const headH = fontSize * HEAD_EM;
  const marginW = fontSize * MARGIN_EM;
  const lineH = (height - headH) / LINES;
  const textW = width - marginW;
  const headFont = fontSize * 0.6;
  const headText = [
    styles.headText,
    { fontSize: headFont, lineHeight: headFont * 1.6 },
  ];
  return (
    <View style={[styles.page, { width, height }]}>
      <View style={[styles.pageHead, { height: headH }]}>
        <Text allowFontScaling={false} style={[headText, styles.headSide]}>
          {JUZ[para - 1].arabic} {urduNumber(para)}
        </Text>
        <Text allowFontScaling={false} style={[headText, styles.headPage]}>
          {urduNumber(page)}
        </Text>
        <Text
          allowFontScaling={false}
          style={[headText, styles.headSide, styles.headRight]}
        >
          {surahShortArabic(info.surah)} {urduNumber(info.surah)}
        </Text>
      </View>
      <View style={[styles.flex, lines.length < LINES && styles.pageShort]}>
        {lines.map((line: Line, i) => {
          let content;
          if (line[0] === 1) {
            const withBasmallah = line[2] === 1;
            content = (
              <View
                style={[
                  styles.surahBanner,
                  { height: lineH - 4 },
                  withBasmallah && styles.surahBannerSplit,
                ]}
              >
                <Text
                  allowFontScaling={false}
                  style={[styles.surahBannerText, { fontSize: fontSize * 0.7 }]}
                >
                  {surahArabicName(line[1])}
                </Text>
                {withBasmallah && (
                  <View style={styles.bannerBasmallahRow}>
                    {BASMALLAH_WORDS.map((w, j) => (
                      <Text
                        key={j}
                        allowFontScaling={false}
                        style={[
                          styles.word,
                          styles.bannerBasmallah,
                          { fontSize: fontSize * 0.85, lineHeight: lineH },
                        ]}
                      >
                        {w}
                      </Text>
                    ))}
                  </View>
                )}
              </View>
            );
          } else {
            const ids =
              line[0] === 2
                ? [1, 2, 3, 4]
                : Array.from(
                    { length: line[3] - line[2] + 1 },
                    (_, k) => line[2] + k,
                  );
            const text =
              line[0] === 2 ? BASMALLAH_WORDS : lineWords(line[2], line[3]);
            const centered = line[0] === 2 || line[1] === 1;
            content = (
              <View
                style={[
                  styles.line,
                  centered ? styles.lineCentered : styles.lineJustified,
                ]}
              >
                {text.map((w, j) => (
                  <Word
                    key={j}
                    // the Bismillah row is not part of an ayah
                    id={line[0] === 2 ? 0 : ids[j]}
                    text={w}
                    tajweed={tajweed}
                    style={{ fontSize, lineHeight: lineH * 1.15 }}
                  />
                ))}
              </View>
            );
          }
          return (
            <View key={i} style={[styles.row, { height: lineH }]}>
              <Margin
                marks={marks.get(i)}
                width={marginW}
                fontSize={fontSize}
              />
              <View style={[styles.rowText, { width: textW }]}>{content}</View>
            </View>
          );
        })}
      </View>
    </View>
  );
});

/**
 * The page enlarged by `zoom`, scrollable in both directions. Starts at the
 * top-right corner, where an Arabic page begins.
 */
function ZoomedPage({
  page,
  width,
  height,
  fontSize,
  tajweed,
  zoom,
}: PageProps & { zoom: number }) {
  const hRef = useRef<ScrollViewInstance>(null);
  const size = useRef({ content: 0, view: 0 });
  // jump to the right edge once both widths are known (and when zoom changes)
  const toRightEdge = () => {
    const { content, view } = size.current;
    if (content && view) {
      setTimeout(
        () =>
          hRef.current?.scrollTo({ x: content - view, y: 0, animated: false }),
        30,
      );
    }
  };
  return (
    <ScrollView style={styles.flex} contentContainerStyle={styles.zoomContent}>
      <ScrollView
        ref={hRef}
        horizontal
        showsHorizontalScrollIndicator={false}
        onLayout={e => {
          size.current.view = e.nativeEvent.layout.width;
          toRightEdge();
        }}
        onContentSizeChange={w => {
          size.current.content = w;
          toRightEdge();
        }}
      >
        <MushafPage
          page={page}
          width={width * zoom}
          height={height * zoom}
          fontSize={fontSize * zoom}
          tajweed={tajweed}
        />
      </ScrollView>
    </ScrollView>
  );
}

export default function MushafScreen({ navigation, route }: Props) {
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const { settings, update } = useSettings();
  const startPage = route.params?.page ?? settings.mushafPage ?? 1;
  const [page, setPage] = useState(startPage);
  const [indexOpen, setIndexOpen] = useState(false);
  const [indexMode, setIndexMode] = useState<'surah' | 'para'>('surah');
  const [showZoom, setShowZoom] = useState(false);
  const zoom = settings.mushafZoom ?? 1;
  const tajweed = settings.mushafTajweed ?? true;
  const zoomed = zoom > 1;
  const setZoom = (z: number) =>
    update({ mushafZoom: Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, z)) });
  const listRef = useRef<FlatList<number>>(null);
  // a page counts towards the khatam after it has been open for a few seconds
  const { markPage } = useTracker();
  useEffect(() => {
    const t = setTimeout(() => markPage(page), 4000);
    return () => clearTimeout(t);
  }, [page, markPage]);

  const headerH = 52;
  const footerH = 44;
  const zoomBarH = showZoom ? 52 : 0;
  const legendH = tajweed ? 26 : 0;
  const frame = 10;
  const pageW = width - frame * 2;
  const pageH =
    height -
    insets.top -
    insets.bottom -
    headerH -
    zoomBarH -
    legendH -
    footerH -
    frame * 2;
  // Fit the longest Taj line (19.24 em, page 339) beside the margin, and 16
  // lines plus the header strip into the height.
  const innerW = pageW - 8;
  const innerH = pageH - 8;
  const fontSize = Math.min(
    innerW / (19.5 + MARGIN_EM),
    innerH / (LINES / 0.6 + HEAD_EM),
  );

  const info = pageInfo(page);
  const onMomentumEnd = useCallback(
    (e: { nativeEvent: { contentOffset: { x: number } } }) => {
      const p = Math.round(e.nativeEvent.contentOffset.x / width) + 1;
      setPage(p);
      update({ mushafPage: p });
    },
    [update, width],
  );
  const goTo = (p: number) => {
    if (p < 1 || p > TOTAL_PAGES) {
      return;
    }
    setIndexOpen(false);
    setPage(p);
    update({ mushafPage: p });
    listRef.current?.scrollToIndex({ index: p - 1, animated: false });
  };
  const surahs = useMemo(
    () => Array.from({ length: 114 }, (_, i) => i + 1),
    [],
  );

  return (
    <View
      style={[
        styles.screen,
        { paddingTop: insets.top, paddingBottom: insets.bottom },
      ]}
    >
      <View style={[styles.header, { height: headerH }]}>
        <Pressable hitSlop={12} onPress={() => navigation.goBack()}>
          <ChevronLeft size={28} color={colors.text} />
        </Pressable>
        <View style={styles.headerMid}>
          <Text style={styles.headerTitle}>{info.surahName}</Text>
          <Text style={styles.headerSub}>
            {tr('Chapter {n}', { n: paraOfPage(page) })} · {tr('16 Line Quran')}
          </Text>
        </View>
        <Pressable
          hitSlop={10}
          onPress={() => update({ mushafTajweed: !tajweed })}
          style={[styles.zoomToggle, tajweed && styles.zoomToggleOn]}
          accessibilityLabel={tr('Tajweed colours')}
        >
          <Palette size={20} color={tajweed ? colors.white : colors.text} />
        </Pressable>
        <Pressable
          hitSlop={10}
          onPress={() => setShowZoom(v => !v)}
          style={[
            styles.zoomToggle,
            (showZoom || zoomed) && styles.zoomToggleOn,
          ]}
        >
          <ZoomIn
            size={20}
            color={showZoom || zoomed ? colors.white : colors.text}
          />
        </Pressable>
        <Pressable hitSlop={12} onPress={() => setIndexOpen(true)}>
          <List size={24} color={colors.text} />
        </Pressable>
      </View>
      {showZoom && (
        <View style={[styles.zoomBar, { height: zoomBarH - 8 }]}>
          <Pressable
            hitSlop={8}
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
            disabled={zoom >= ZOOM_MAX}
            onPress={() => setZoom(zoom + ZOOM_STEP)}
          >
            <ZoomIn
              size={20}
              color={zoom >= ZOOM_MAX ? colors.border : colors.green}
            />
          </Pressable>
          <Pressable hitSlop={8} disabled={!zoomed} onPress={() => setZoom(1)}>
            <RotateCcw
              size={18}
              color={zoomed ? colors.green : colors.border}
            />
          </Pressable>
        </View>
      )}

      {/* inverted horizontal list = right-to-left page turning, like a printed mushaf */}
      <FlatList
        ref={listRef}
        data={PAGE_NUMBERS}
        keyExtractor={p => String(p)}
        horizontal
        inverted
        pagingEnabled
        // when zoomed, swipes pan the page; turn pages with the arrows
        scrollEnabled={!zoomed}
        extraData={`${zoom}:${page}:${pageH}:${tajweed}`}
        showsHorizontalScrollIndicator={false}
        initialScrollIndex={startPage - 1}
        getItemLayout={(_, index) => ({
          length: width,
          offset: width * index,
          index,
        })}
        windowSize={3}
        initialNumToRender={1}
        maxToRenderPerBatch={2}
        onMomentumScrollEnd={onMomentumEnd}
        renderItem={({ item }) => (
          <View style={[styles.pageWrap, { width, padding: frame }]}>
            <View style={styles.pageFrame}>
              {zoomed && item === page ? (
                <ZoomedPage
                  page={item}
                  width={innerW}
                  height={innerH}
                  fontSize={fontSize}
                  tajweed={tajweed}
                  zoom={zoom}
                />
              ) : (
                <MushafPage
                  page={item}
                  width={innerW}
                  height={innerH}
                  fontSize={fontSize}
                  tajweed={tajweed}
                />
              )}
            </View>
          </View>
        )}
      />

      {tajweed && (
        <View style={[styles.legend, { height: legendH }]}>
          {(Object.keys(TAJWEED) as Rule[]).map(r => (
            <View key={r} style={styles.legendItem}>
              <View
                style={[
                  styles.legendDot,
                  { backgroundColor: TAJWEED[r].color },
                ]}
              />
              <Text style={[styles.legendText, { color: TAJWEED[r].color }]}>
                {TAJWEED[r].en} {TAJWEED[r].label}
              </Text>
            </View>
          ))}
        </View>
      )}

      <View style={[styles.footer, { height: footerH }]}>
        {/* right-to-left book: the next page is on the left */}
        <Pressable
          hitSlop={10}
          style={styles.turn}
          disabled={page >= TOTAL_PAGES}
          onPress={() => goTo(page + 1)}
        >
          <ChevronLeft
            size={22}
            color={page >= TOTAL_PAGES ? colors.border : colors.green}
          />
          <Text style={styles.turnText}>{tr('Next')}</Text>
        </Pressable>
        <Text style={styles.footerText}>
          {page} / {TOTAL_PAGES}
        </Text>
        <Pressable
          hitSlop={10}
          style={styles.turn}
          disabled={page <= 1}
          onPress={() => goTo(page - 1)}
        >
          <Text style={styles.turnText}>{tr('Previous')}</Text>
          <ChevronRight
            size={22}
            color={page <= 1 ? colors.border : colors.green}
          />
        </Pressable>
      </View>

      <Modal
        visible={indexOpen}
        animationType="slide"
        onRequestClose={() => setIndexOpen(false)}
      >
        <View style={[styles.modal, { paddingTop: insets.top + 8 }]}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>{tr('Index')}</Text>
            <Pressable hitSlop={12} onPress={() => setIndexOpen(false)}>
              <X size={24} color={colors.text} />
            </Pressable>
          </View>
          <View style={styles.segment}>
            {(['surah', 'para'] as const).map(m => (
              <Pressable
                key={m}
                onPress={() => setIndexMode(m)}
                style={[styles.segItem, indexMode === m && styles.segOn]}
              >
                <Text
                  style={[styles.segText, indexMode === m && styles.segTextOn]}
                >
                  {m === 'surah' ? tr('Surah') : tr('Chapter')}
                </Text>
              </Pressable>
            ))}
          </View>
          {indexMode === 'para' ? (
            <FlatList
              key="para"
              data={JUZ}
              keyExtractor={j => String(j.n)}
              contentContainerStyle={styles.modalList}
              renderItem={({ item }) => {
                const current = paraOfPage(page) === item.n;
                return (
                  <Pressable
                    style={[styles.surahRow, current && styles.rowCurrent]}
                    onPress={() => goTo(item.page)}
                  >
                    <Text style={styles.surahNum}>{item.n}</Text>
                    <Text style={styles.surahEn}>{item.name}</Text>
                    <Text style={styles.surahPage}>
                      {tr('p. {n}', { n: item.page })}
                    </Text>
                    <Text style={styles.surahAr}>{item.arabic}</Text>
                  </Pressable>
                );
              }}
            />
          ) : (
            <FlatList
              key="surah"
              data={surahs}
              keyExtractor={s => String(s)}
              contentContainerStyle={styles.modalList}
              renderItem={({ item }) => (
                <Pressable
                  style={[
                    styles.surahRow,
                    info.surah === item && styles.rowCurrent,
                  ]}
                  onPress={() => goTo(surahStartPage(item))}
                >
                  <Text style={styles.surahNum}>{item}</Text>
                  <Text style={styles.surahEn}>{surahEnglishName(item)}</Text>
                  <Text style={styles.surahPage}>
                    {tr('p. {n}', { n: surahStartPage(item) })}
                  </Text>
                  <Text style={styles.surahAr}>{surahArabicName(item)}</Text>
                </Pressable>
              )}
            />
          )}
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.cream },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    gap: 10,
  },
  headerMid: { flex: 1, alignItems: 'center' },
  headerTitle: { fontSize: 17, fontWeight: '800', color: colors.text },
  headerSub: { fontSize: 12, color: colors.muted },
  pageWrap: { flex: 1 },
  pageFrame: {
    flex: 1,
    backgroundColor: '#FFFEF8',
    borderWidth: 2,
    borderColor: colors.gold,
    borderRadius: 6,
    padding: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  page: { justifyContent: 'flex-start' },
  pageShort: { justifyContent: 'center' },
  pageHead: {
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: colors.gold,
    paddingHorizontal: 6,
  },
  headText: { color: colors.green, fontWeight: '700' },
  headSide: { flex: 1 },
  headRight: { textAlign: 'right' },
  headPage: { color: colors.muted, fontWeight: '600' },
  row: { flexDirection: 'row', alignItems: 'center' },
  rowText: { height: '100%', justifyContent: 'center' },
  margin: {
    alignSelf: 'stretch',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'visible',
  },
  ruku: { alignItems: 'center' },
  rukuMid: { flexDirection: 'row', alignItems: 'center', gap: 1 },
  rukuAin: { color: colors.green, fontFamily: MUSHAF_FONT },
  rukuNum: { color: colors.green, fontWeight: '700' },
  marginLabel: {
    color: '#9A6B12',
    fontFamily: MUSHAF_FONT,
    textAlign: 'center',
  },
  sajda: { color: '#B3261E' },
  legend: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  legendDot: { width: 8, height: 8, borderRadius: 4 },
  legendText: { fontSize: 11, fontWeight: '700' },
  line: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    overflow: 'visible',
  },
  lineJustified: { justifyContent: 'space-between' },
  lineCentered: { justifyContent: 'center', gap: 6 },
  invisible: { opacity: 0 },
  overlay: { position: 'absolute', top: 0, bottom: 0, left: 0, right: 0 },
  word: {
    fontFamily: MUSHAF_FONT,
    color: WORD_COLOR,
    textAlign: 'center',
    // waqf marks sit just past the end of a word; don't clip them
    overflow: 'visible',
  },
  surahBanner: {
    marginVertical: 2,
    backgroundColor: colors.green,
    borderRadius: 4,
    borderWidth: 1.5,
    borderColor: colors.gold,
    alignItems: 'center',
    justifyContent: 'center',
  },
  surahBannerText: { color: colors.goldLight, fontWeight: '700' },
  surahBannerSplit: {
    flexDirection: 'row-reverse',
    justifyContent: 'space-between',
    paddingHorizontal: 10,
  },
  bannerBasmallah: { color: colors.white },
  bannerBasmallahRow: { flexDirection: 'row-reverse', gap: 6 },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
  },
  turn: { flexDirection: 'row', alignItems: 'center', gap: 2, minWidth: 90 },
  turnText: { color: colors.green, fontWeight: '700' },
  flex: { flex: 1, alignSelf: 'stretch' },
  zoomContent: { flexGrow: 1 },
  zoomToggle: { padding: 6, borderRadius: 16 },
  zoomToggleOn: { backgroundColor: colors.sage },
  zoomBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 22,
    marginHorizontal: 14,
    marginTop: 4,
    borderRadius: 14,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
  },
  zoomText: {
    minWidth: 52,
    textAlign: 'center',
    fontWeight: '800',
    color: colors.text,
  },
  footerText: { color: colors.muted, fontWeight: '700' },
  modal: { flex: 1, backgroundColor: colors.cream },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingBottom: 10,
  },
  modalTitle: { fontSize: 20, fontWeight: '800', color: colors.text },
  modalList: { paddingHorizontal: 16, paddingBottom: 40, gap: 6 },
  surahRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: colors.card,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 12,
  },
  rowCurrent: { borderColor: colors.gold, backgroundColor: colors.sand },
  segment: {
    flexDirection: 'row',
    marginHorizontal: 16,
    marginBottom: 10,
    padding: 3,
    borderRadius: 10,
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
  surahNum: { width: 28, color: colors.gold, fontWeight: '800' },
  surahEn: { flex: 1, fontWeight: '700', color: colors.text },
  surahPage: { color: colors.muted, fontSize: 12 },
  surahAr: { color: colors.green, fontSize: 18 },
});
