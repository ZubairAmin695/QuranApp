import React, { memo, useCallback, useMemo, useRef, useState } from 'react';
import {
  FlatList,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ChevronLeft, List, X } from 'lucide-react-native';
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
import type { RootStackParamList } from '../navigation';
import { useSettings } from '../settings';
import { colors } from '../theme';

type Props = NativeStackScreenProps<RootStackParamList, 'Mushaf'>;
const PAGE_NUMBERS = Array.from({ length: TOTAL_PAGES }, (_, i) => i + 1);
const LINES = 16;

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

export default function MushafScreen({ navigation, route }: Props) {
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const { settings, update } = useSettings();
  const startPage = route.params?.page ?? settings.mushafPage ?? 1;
  const [page, setPage] = useState(startPage);
  const [indexOpen, setIndexOpen] = useState(false);
  const listRef = useRef<FlatList<number>>(null);

  const headerH = 52;
  const footerH = 36;
  const frame = 10;
  const pageW = width - frame * 2;
  const pageH =
    height - insets.top - insets.bottom - headerH - footerH - frame * 2;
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
          <Text style={styles.headerSub}>Juz {info.juz} · 16 Line Quran</Text>
        </View>
        <Pressable hitSlop={12} onPress={() => setIndexOpen(true)}>
          <List size={24} color={colors.text} />
        </Pressable>
      </View>

      {/* inverted horizontal list = right-to-left page turning, like a printed mushaf */}
      <FlatList
        ref={listRef}
        data={PAGE_NUMBERS}
        keyExtractor={p => String(p)}
        horizontal
        inverted
        pagingEnabled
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
              <MushafPage
                page={item}
                width={pageW - 8}
                height={pageH - 8}
                fontSize={fontSize}
              />
            </View>
          </View>
        )}
      />

      <View style={[styles.footer, { height: footerH }]}>
        <Text style={styles.footerText}>
          {page} / {TOTAL_PAGES}
        </Text>
      </View>

      <Modal
        visible={indexOpen}
        animationType="slide"
        onRequestClose={() => setIndexOpen(false)}
      >
        <View style={[styles.modal, { paddingTop: insets.top + 8 }]}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Surah Index</Text>
            <Pressable hitSlop={12} onPress={() => setIndexOpen(false)}>
              <X size={24} color={colors.text} />
            </Pressable>
          </View>
          <FlatList
            data={surahs}
            keyExtractor={s => String(s)}
            contentContainerStyle={styles.modalList}
            renderItem={({ item }) => (
              <Pressable
                style={styles.surahRow}
                onPress={() => goTo(surahStartPage(item))}
              >
                <Text style={styles.surahNum}>{item}</Text>
                <Text style={styles.surahEn}>{surahEnglishName(item)}</Text>
                <Text style={styles.surahPage}>p. {surahStartPage(item)}</Text>
                <Text style={styles.surahAr}>{surahArabicName(item)}</Text>
              </Pressable>
            )}
          />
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
  footer: { alignItems: 'center', justifyContent: 'center' },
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
  surahNum: { width: 28, color: colors.gold, fontWeight: '800' },
  surahEn: { flex: 1, fontWeight: '700', color: colors.text },
  surahPage: { color: colors.muted, fontSize: 12 },
  surahAr: { color: colors.green, fontSize: 18 },
});
