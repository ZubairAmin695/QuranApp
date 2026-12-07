import React, { memo, useCallback, useMemo, useRef, useState } from 'react';
import {
  FlatList,
  Modal,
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
  RotateCcw,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react-native';
import {
  BASMALLAH_WORDS,
  Line,
  lineWords,
  MUSHAF_FONT,
  pageInfo,
  pageLines,
  surahArabicName,
  surahEnglishName,
  surahStartPage,
  TOTAL_PAGES,
} from '../mushaf';
import { JUZ, paraOfPage } from '../juz';
import type { RootStackParamList } from '../navigation';
import { useSettings } from '../settings';
import { colors } from '../theme';

type Props = NativeStackScreenProps<RootStackParamList, 'Mushaf'>;
const PAGE_NUMBERS = Array.from({ length: TOTAL_PAGES }, (_, i) => i + 1);
const LINES = 16;
const ZOOM_MIN = 1;
const ZOOM_MAX = 2.5;
const ZOOM_STEP = 0.25;

type PageProps = {
  page: number;
  width: number;
  height: number;
  fontSize: number;
};

const MushafPage = memo(function Page({
  page,
  width,
  height,
  fontSize,
}: PageProps) {
  const lines = pageLines(page);
  const lineH = height / LINES;
  return (
    <View
      style={[
        styles.page,
        { width, height },
        lines.length < LINES && styles.pageShort,
      ]}
    >
      {lines.map((line: Line, i) => {
        if (line[0] === 1) {
          const withBasmallah = line[2] === 1;
          return (
            <View
              key={i}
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
        }
        const text =
          line[0] === 2 ? BASMALLAH_WORDS : lineWords(line[2], line[3]);
        const centered = line[0] === 2 || line[1] === 1;
        return (
          <View
            key={i}
            style={[
              styles.line,
              { height: lineH },
              centered ? styles.lineCentered : styles.lineJustified,
            ]}
          >
            {text.map((w, j) => (
              <Text
                key={j}
                allowFontScaling={false}
                style={[styles.word, { fontSize, lineHeight: lineH * 1.15 }]}
              >
                {w}
              </Text>
            ))}
          </View>
        );
      })}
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
  const zoomed = zoom > 1;
  const setZoom = (z: number) =>
    update({ mushafZoom: Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, z)) });
  const listRef = useRef<FlatList<number>>(null);

  const headerH = 52;
  const footerH = 44;
  const zoomBarH = showZoom ? 52 : 0;
  const frame = 10;
  const pageW = width - frame * 2;
  const pageH =
    height -
    insets.top -
    insets.bottom -
    headerH -
    zoomBarH -
    footerH -
    frame * 2;
  // Fit the longest Taj lines across the page width.
  const fontSize = Math.min(pageW / 18.6, (pageH / LINES) * 0.6);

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
            Para {paraOfPage(page)} · 16 Line Quran
          </Text>
        </View>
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
        extraData={`${zoom}:${page}:${pageH}`}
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
                  width={pageW - 8}
                  height={pageH - 8}
                  fontSize={fontSize}
                  zoom={zoom}
                />
              ) : (
                <MushafPage
                  page={item}
                  width={pageW - 8}
                  height={pageH - 8}
                  fontSize={fontSize}
                />
              )}
            </View>
          </View>
        )}
      />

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
          <Text style={styles.turnText}>Next</Text>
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
          <Text style={styles.turnText}>Previous</Text>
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
            <Text style={styles.modalTitle}>Index</Text>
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
                  {m === 'surah' ? 'Surah' : 'Para · Juz'}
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
                    <Text style={styles.surahPage}>p. {item.page}</Text>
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
                    p. {surahStartPage(item)}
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
  line: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    overflow: 'visible',
  },
  lineJustified: { justifyContent: 'space-between' },
  lineCentered: { justifyContent: 'center', gap: 6 },
  word: { fontFamily: MUSHAF_FONT, color: '#111', textAlign: 'center' },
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
