import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  AlarmClock,
  BookMarked,
  BookOpen,
  Bookmark,
  ChevronRight,
  CircleDot,
  Clock,
  HandHeart,
  MapPin,
  Moon,
} from 'lucide-react-native';
import { AyahOfDay, fetchAyahOfDay, PRAYERS } from '../api';
import { ayahIndoPak, MUSHAF_FONT } from '../mushaf';
import type { RootStackParamList } from '../navigation';
import { detectPlace } from '../location';
import { askNotificationsOnce } from '../notifications';
import { useSettings } from '../settings';
import { colors, radius, shadow } from '../theme';
import {
  currentSlot,
  formatRemaining,
  nextPrayer,
  to12h,
  useNow,
} from '../time';
import { usePrayerTimes } from '../usePrayerTimes';

type Nav = NativeStackNavigationProp<RootStackParamList>;

export default function HomeScreen() {
  const nav = useNavigation<Nav>();
  const insets = useSafeAreaInsets();
  const { settings, update } = useSettings();
  const [locError, setLocError] = useState(false);
  const notifyAsked = useRef(settings.notifyAsked);
  notifyAsked.current = settings.notifyAsked;

  // First launch: find the user's city from the device location.
  useEffect(() => {
    if (settings.locationSource !== 'default') {
      return;
    }
    const t = setTimeout(
      () =>
        detectPlace().then(
          place => update({ ...place, locationSource: 'gps' }),
          () => {
            setLocError(true);
            // still offer prayer/ayah alerts (prayer times use the default city)
            if (!notifyAsked.current) {
              askNotificationsOnce(update);
            }
          },
        ),
      3500, // after the splash animation
    );
    return () => clearTimeout(t);
  }, [settings.locationSource, update]);
  const { day } = usePrayerTimes();
  const now = useNow(1000);
  const [aotd, setAotd] = useState<AyahOfDay | null>(null);
  // the same Indo-Pak text as the 16-line Quran
  const aotdIndo = useMemo(
    () => (aotd ? ayahIndoPak(aotd.surah, aotd.ayah) : null),
    [aotd],
  );

  useEffect(() => {
    fetchAyahOfDay().then(setAotd, () => undefined);
  }, []);

  const next = day ? nextPrayer(day, now) : null;
  const slot = day ? currentSlot(day, now) : null;
  const h = now.getHours();
  const clock = `${((h + 11) % 12) + 1}:${String(now.getMinutes()).padStart(
    2,
    '0',
  )}`;
  const ampm = h >= 12 ? 'pm' : 'am';

  const tiles = [
    {
      label: 'TASBIH',
      Icon: CircleDot,
      tint: '#8A5A2B',
      onPress: () => nav.navigate('Tasbih'),
    },
    {
      label: 'Hadith',
      Icon: BookMarked,
      tint: '#B3412E',
      onPress: () => nav.navigate('Hadith'),
    },
    {
      label: 'Prayers',
      Icon: Clock,
      tint: '#C47F1A',
      onPress: () => nav.navigate('Tabs', { screen: 'Prayers' } as never),
    },
    {
      label: 'Quran',
      Icon: BookOpen,
      tint: '#2F7A5F',
      onPress: () => nav.navigate('Surahs'),
    },
  ];

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={[styles.content, { paddingTop: insets.top + 8 }]}
      showsVerticalScrollIndicator={false}
    >
      {/* Location header */}
      <View style={styles.header}>
        <Pressable
          hitSlop={12}
          style={styles.headerBtn}
          onPress={() => nav.navigate('Bookmarks')}
        >
          <Bookmark size={22} color={colors.text} />
        </Pressable>
        <View style={styles.locationRow}>
          <MapPin size={18} color={colors.text} fill={colors.text} />
          <Text style={styles.location} numberOfLines={1}>
            {settings.city}
            {settings.country ? `, ${settings.country}` : ''}
          </Text>
        </View>
        <Text style={styles.hijriSmall}>
          {day ? `${day.hijri.monthEn} ${day.hijri.year} AH` : ' '}
        </Text>
      </View>

      {locError && settings.locationSource === 'default' && (
        <Pressable
          style={styles.locBanner}
          onPress={() => nav.navigate('Tabs', { screen: 'Settings' } as never)}
        >
          <MapPin size={18} color={colors.green} />
          <Text style={styles.locBannerText}>
            Prayer times are showing for {settings.city}. Tap to allow location
            or choose your city.
          </Text>
        </Pressable>
      )}

      {/* Clock card */}
      <View style={styles.hero}>
        <Image
          source={require('../../assets/images/emblem.png')}
          style={styles.heroEmblem}
        />
        <Text style={styles.heroDate}>
          {day
            ? `${day.hijri.day} ${day.hijri.monthEn} ${day.hijri.year}`
            : '—'}
        </Text>
        <Text style={styles.heroTime}>
          {clock}
          <Text style={styles.heroAmPm}>{ampm}</Text>
        </Text>
        <View style={styles.heroNext}>
          <AlarmClock size={18} color={colors.white} />
          <View>
            <Text style={styles.heroNextTitle}>
              {next ? `Next Prayer - ${next.name}` : 'Loading prayer times…'}
            </Text>
            {next && (
              <Text style={styles.heroNextSub}>
                {formatRemaining(next.remainingMs)} remaining
              </Text>
            )}
          </View>
        </View>
      </View>

      {/* Prayer strip */}
      <View style={styles.strip}>
        {PRAYERS.map(p => {
          const active = slot === p;
          return (
            <View
              key={p}
              style={[styles.stripItem, active && styles.stripActive]}
            >
              <Text
                style={[styles.stripName, active && styles.stripTextActive]}
              >
                {p}
              </Text>
              <AlarmClock
                size={18}
                color={active ? colors.green : '#B58A3C'}
                strokeWidth={1.8}
              />
              <Text
                style={[styles.stripTime, active && styles.stripTextActive]}
              >
                {day ? to12h(day.timings[p]).replace(' ', '\n') : '--'}
              </Text>
            </View>
          );
        })}
      </View>

      {/* Ayah of the day */}
      <Pressable
        style={styles.ayahCard}
        disabled={!aotd}
        onPress={() =>
          aotd &&
          nav.navigate('Reader', {
            surah: aotd.surah,
            title: aotd.surahName,
            ayah: aotd.ayah,
          })
        }
      >
        <Text style={styles.ayahLabel}>Ayah of the Day</Text>
        <Text
          style={[styles.ayahArabic, aotdIndo && styles.indoPak]}
          numberOfLines={3}
        >
          {aotdIndo ? aotdIndo.words.join(' ') : aotd ? aotd.arabic : '…'}
        </Text>
        <View style={styles.goldRule} />
        <Text style={styles.ayahRef}>
          {aotd ? `${aotd.surahName} • ${aotd.surah}:${aotd.ayah}` : ' '}
        </Text>
        <View style={styles.readNow}>
          <Text style={styles.readNowText}>Read Now</Text>
          <ChevronRight size={14} color={colors.white} />
        </View>
      </Pressable>

      {/* Last seen */}
      {settings.lastRead && (
        <View style={styles.lastSeen}>
          <Bookmark size={20} color={colors.green} fill={colors.green} />
          <View style={styles.flex}>
            <Text style={styles.lastSeenLabel}>Last Seen</Text>
            <Text style={styles.lastSeenText} numberOfLines={1}>
              Continue reading from {settings.lastRead.title}{' '}
              {settings.lastRead.surah}:{settings.lastRead.ayah}
            </Text>
          </View>
          <Pressable
            style={styles.continueBtn}
            onPress={() => nav.navigate('Reader', settings.lastRead!)}
          >
            <Text style={styles.continueText}>Continue</Text>
          </Pressable>
        </View>
      )}

      {/* Feature tiles */}
      <View style={styles.tiles}>
        {tiles.map(({ label, Icon, tint, onPress }) => (
          <Pressable key={label} style={styles.tile} onPress={onPress}>
            <View style={[styles.tileIcon, { backgroundColor: `${tint}1A` }]}>
              <Icon size={26} color={tint} />
            </View>
            <Text style={styles.tileLabel}>{label}</Text>
          </Pressable>
        ))}
      </View>

      {/* Feature cards */}
      <View style={styles.cardsRow}>
        <Pressable
          style={[styles.feature, styles.featureSage, styles.featureTall]}
          onPress={() => nav.navigate('Ramadan')}
        >
          <Text style={styles.featureTitleLight}>Ramadan</Text>
          <Text style={styles.featureSubLight}>Blessings of Ramadan</Text>
          <View style={styles.featurePill}>
            <Text style={styles.featurePillText}>Let's Go</Text>
          </View>
          <Moon
            size={70}
            color="rgba(255,255,255,0.3)"
            fill="rgba(255,255,255,0.12)"
            style={styles.featureArt}
          />
        </Pressable>
        <View style={styles.featureCol}>
          <Pressable
            style={[styles.feature, styles.featureSand]}
            onPress={() => nav.navigate('Duas')}
          >
            <Text style={styles.featureTitle}>Masnoon Dua</Text>
            <Text style={styles.featureSub}>Continue Learning Duas</Text>
            <HandHeart
              size={44}
              color="rgba(14,77,58,0.2)"
              style={styles.featureArt}
            />
          </Pressable>
          <Pressable
            style={[styles.feature, styles.featureGreen]}
            onPress={() => nav.navigate('Mushaf')}
          >
            <Text style={styles.featureTitle}>16 Line Quran</Text>
            <Text style={styles.featureSub}>Indo-Pak mushaf</Text>
            <BookOpen
              size={44}
              color="rgba(14,77,58,0.2)"
              style={styles.featureArt}
            />
          </Pressable>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.cream },
  content: { paddingHorizontal: 16, paddingBottom: 120, gap: 14 },
  flex: { flex: 1 },
  header: { alignItems: 'center', gap: 2 },
  headerBtn: { position: 'absolute', right: 0, top: 6 },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    maxWidth: '80%',
  },
  locBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: colors.sand,
    borderRadius: radius.md,
    padding: 12,
  },
  locBannerText: { flex: 1, color: colors.text, fontSize: 13 },
  location: { fontSize: 16, fontWeight: '700', color: colors.text },
  hijriSmall: { fontSize: 13, color: colors.muted },

  hero: {
    backgroundColor: colors.sage,
    borderRadius: radius.lg,
    padding: 20,
    overflow: 'hidden',
    ...shadow,
  },
  heroEmblem: {
    position: 'absolute',
    right: -18,
    bottom: -14,
    width: 170,
    height: 170,
    opacity: 0.35,
  },
  heroDate: { color: colors.white, fontSize: 13, fontWeight: '600' },
  heroTime: {
    color: colors.white,
    fontSize: 52,
    fontWeight: '800',
    fontStyle: 'italic',
    marginTop: 4,
  },
  heroAmPm: { fontSize: 26, fontWeight: '700' },
  heroNext: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 6,
  },
  heroNextTitle: { color: colors.white, fontSize: 15, fontWeight: '700' },
  heroNextSub: { color: 'rgba(255,255,255,0.85)', fontSize: 13 },

  strip: {
    flexDirection: 'row',
    backgroundColor: colors.sand,
    borderRadius: radius.md,
    padding: 6,
    borderWidth: 1,
    borderColor: colors.sandDark,
  },
  stripItem: {
    flex: 1,
    alignItems: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: 12,
  },
  stripActive: { backgroundColor: colors.sageLight },
  stripName: { fontSize: 11, color: '#8C7248', fontWeight: '600' },
  stripTime: { fontSize: 11, color: '#8C7248', textAlign: 'center' },
  stripTextActive: { color: colors.green, fontWeight: '800' },

  ayahCard: {
    backgroundColor: colors.greenMid,
    borderRadius: radius.lg,
    padding: 18,
    ...shadow,
  },
  ayahLabel: { color: colors.goldLight, fontSize: 13, fontWeight: '700' },
  indoPak: { fontFamily: MUSHAF_FONT },
  ayahArabic: {
    color: colors.white,
    fontSize: 24,
    lineHeight: 44,
    textAlign: 'center',
    writingDirection: 'rtl',
    marginTop: 8,
  },
  goldRule: {
    alignSelf: 'center',
    width: 90,
    height: 2,
    backgroundColor: colors.gold,
    borderRadius: 1,
    marginVertical: 10,
  },
  ayahRef: {
    color: 'rgba(255,255,255,0.9)',
    fontStyle: 'italic',
    textAlign: 'center',
  },
  readNow: {
    alignSelf: 'flex-end',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    backgroundColor: 'rgba(255,255,255,0.18)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    marginTop: 6,
  },
  readNowText: { color: colors.white, fontSize: 12, fontWeight: '600' },

  lastSeen: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#ECE8DF',
    borderRadius: radius.md,
    padding: 14,
  },
  lastSeenLabel: { fontSize: 12, color: colors.muted },
  lastSeenText: { fontSize: 14, color: colors.text, marginTop: 2 },
  continueBtn: {
    backgroundColor: colors.sage,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
  },
  continueText: { color: colors.white, fontWeight: '700', fontSize: 13 },

  tiles: { flexDirection: 'row', gap: 10 },
  tile: {
    flex: 1,
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.card,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    paddingVertical: 14,
  },
  tileIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tileLabel: { fontSize: 12, fontWeight: '700', color: colors.text },

  cardsRow: { flexDirection: 'row', gap: 10 },
  featureCol: { flex: 1, gap: 10 },
  featureTall: { minHeight: 230 },
  featureGreen: { backgroundColor: '#CFE3B4' },
  feature: {
    flex: 1,
    minHeight: 110,
    borderRadius: radius.md,
    padding: 14,
    overflow: 'hidden',
  },
  featureSage: { backgroundColor: colors.sage },
  featureSand: { backgroundColor: colors.sand },
  featureTitle: { fontSize: 18, fontWeight: '800', color: colors.green },
  featureSub: { fontSize: 12, color: '#7A6440', marginTop: 4 },
  featureTitleLight: { fontSize: 18, fontWeight: '800', color: colors.white },
  featureSubLight: {
    fontSize: 12,
    color: 'rgba(255,255,255,0.85)',
    marginTop: 4,
  },
  featurePill: {
    alignSelf: 'flex-start',
    marginTop: 12,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.7)',
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 4,
  },
  featurePillText: { color: colors.white, fontSize: 12 },
  featureArt: { position: 'absolute', right: 10, bottom: 10 },
});
