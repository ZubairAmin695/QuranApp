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
  CalendarDays,
  ChevronRight,
  CircleDot,
  Clock,
  Flame,
  HandHeart,
  MapPin,
  Moon,
  Share2,
} from 'lucide-react-native';
import { tr } from '../i18n';
import { AyahOfDay, fetchAyahOfDay } from '../api';
import { ActivityRings } from '../components/Charts';
import LanguageMenu from '../components/LanguageMenu';
import PrayerStrip from '../components/PrayerStrip';
import { ayahIndoPak, MUSHAF_FONT, TOTAL_PAGES } from '../mushaf';
import type { RootStackParamList } from '../navigation';
import { detectPlace, reverseGeocode, UNNAMED_PLACE } from '../location';
import { askNotificationsOnce } from '../notifications';
import { useSettings } from '../settings';
import { shareText } from '../share';
import { colors, radius, shadow } from '../theme';
import { currentSlot, formatCountdown, nextPrayer, useNow } from '../time';
import {
  dayKey,
  pagesCount,
  prayedCount,
  streaks,
  tasbihCount,
  useTracker,
} from '../tracker';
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
  // Located while offline: name the city once there is internet again.
  const { locationSource, city, lat, lng } = settings;
  useEffect(() => {
    if (locationSource !== 'gps' || city !== UNNAMED_PLACE) {
      return;
    }
    if (lat == null || lng == null) {
      return;
    }
    reverseGeocode({ lat, lng }).then(
      place => place.city !== UNNAMED_PLACE && update(place),
      () => undefined,
    );
  }, [locationSource, city, lat, lng, update]);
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

  const tracker = useTracker();
  const todayLog = tracker.days[dayKey()];
  const prayed = prayedCount(todayLog);
  const pages = pagesCount(todayLog);
  const tas = tasbihCount(todayLog);
  const namazStreak = useMemo(
    () => streaks(tracker.days, d => prayedCount(d) === 5).current,
    [tracker.days],
  );
  const khatamPct = Math.floor(
    (tracker.khatam.read.length / TOTAL_PAGES) * 100,
  );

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
      label: 'Tasbih',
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
    {
      label: 'Calendar',
      Icon: CalendarDays,
      tint: '#4A6FA5',
      onPress: () => nav.navigate('Calendar'),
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
        <View style={styles.headerLanguage}>
          <LanguageMenu />
        </View>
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
            {tr(settings.city)}
            {settings.country ? `, ${settings.country}` : ''}
          </Text>
        </View>
        <Text style={styles.hijriSmall}>
          {day ? `${tr(day.hijri.monthEn)} ${day.hijri.year} ${tr('AH')}` : ' '}
        </Text>
      </View>

      {locError && settings.locationSource === 'default' && (
        <Pressable
          style={styles.locBanner}
          onPress={() => nav.navigate('Tabs', { screen: 'Settings' } as never)}
        >
          <MapPin size={18} color={colors.green} />
          <Text style={styles.locBannerText}>
            {tr(
              'Prayer times are showing for {city}. Tap to allow location or choose your city.',
              { city: tr(settings.city) },
            )}
          </Text>
        </Pressable>
      )}

      {/* Clock card, opens the calendar */}
      <Pressable
        style={({ pressed }) => [styles.hero, pressed && styles.heroPressed]}
        accessibilityRole="button"
        accessibilityHint={tr('Calendar')}
        onPress={() => nav.navigate('Calendar')}
      >
        <Image
          source={require('../../assets/images/emblem.png')}
          style={styles.heroEmblem}
        />
        <Text style={styles.heroDate}>
          {day
            ? `${day.hijri.day} ${tr(day.hijri.monthEn)} ${day.hijri.year}`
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
              {next
                ? tr('Next Prayer - {name}', { name: tr(next.name) })
                : tr('Loading prayer times…')}
            </Text>
            {next && (
              <Text style={styles.heroNextSub}>
                {tr('{time} remaining', {
                  time: formatCountdown(next.remainingMs),
                })}
              </Text>
            )}
          </View>
        </View>
        <View style={styles.heroCalendar}>
          <CalendarDays size={18} color={colors.white} />
        </View>
      </Pressable>

      {/* Prayer strip */}
      <PrayerStrip timings={day?.timings} slot={slot} />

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
        <View style={styles.ayahHead}>
          <Text style={styles.ayahLabel}>{tr('Ayah of the Day')}</Text>
          {aotd && (
            <Pressable
              hitSlop={12}
              accessibilityLabel={tr('Share ayah')}
              onPress={() =>
                shareText({
                  title: tr('Ayah of the Day'),
                  arabic: aotd.arabic,
                  urdu: aotd.urdu,
                  english: aotd.english,
                  reference: `Quran ${aotd.surahName} ${aotd.surah}:${aotd.ayah}`,
                })
              }
            >
              <Share2 size={18} color={colors.goldLight} />
            </Pressable>
          )}
        </View>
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
          <Text style={styles.readNowText}>{tr('Read Now')}</Text>
          <ChevronRight size={14} color={colors.white} />
        </View>
      </Pressable>

      {/* Last seen */}
      {settings.lastRead && (
        <View style={styles.lastSeen}>
          <Bookmark size={20} color={colors.green} fill={colors.green} />
          <View style={styles.flex}>
            <Text style={styles.lastSeenLabel}>{tr('Last Seen')}</Text>
            <Text style={styles.lastSeenText} numberOfLines={1}>
              {tr('Continue reading from {place}', {
                place: `${settings.lastRead.title} ${settings.lastRead.surah}:${settings.lastRead.ayah}`,
              })}
            </Text>
          </View>
          <Pressable
            style={styles.continueBtn}
            onPress={() => nav.navigate('Reader', settings.lastRead!)}
          >
            <Text style={styles.continueText}>{tr('Continue')}</Text>
          </Pressable>
        </View>
      )}

      {/* Progress */}
      <Pressable
        style={styles.progress}
        onPress={() => nav.navigate('Tracker')}
      >
        <ActivityRings
          size={86}
          rings={[
            { progress: prayed / 5, color: '#7FD1A8' },
            { progress: pages / tracker.goals.pages, color: colors.goldLight },
            { progress: tas / tracker.goals.tasbih, color: colors.orange },
          ]}
        />
        <View style={styles.flex}>
          <View style={styles.progressHead}>
            <Text style={styles.progressTitle}>{tr('My Progress')}</Text>
            <View style={styles.streakPill}>
              <Flame size={14} color={colors.orange} fill={colors.orange} />
              <Text style={styles.streakText}>{namazStreak}</Text>
            </View>
          </View>
          <Text style={styles.progressLine}>
            <Text style={styles.progressNamaz}>●</Text> {tr('Namaz')} {prayed}/5
            {'   '}
            <Text style={styles.progressQuran}>●</Text> {tr('Quran')} {pages}{' '}
            {tr('pg')}
          </Text>
          <Text style={styles.progressLine}>
            <Text style={styles.progressTasbih}>●</Text> {tr('Tasbih')} {tas}/
            {tracker.goals.tasbih}
            {'   '}
            {tr('Khatam')} {khatamPct}%
          </Text>
        </View>
        <ChevronRight size={20} color={colors.goldLight} />
      </Pressable>

      {/* Feature tiles */}
      <View style={styles.tiles}>
        {tiles.map(({ label, Icon, tint, onPress }) => (
          <Pressable key={label} style={styles.tile} onPress={onPress}>
            <View style={[styles.tileIcon, { backgroundColor: `${tint}1A` }]}>
              <Icon size={26} color={tint} />
            </View>
            <Text
              style={styles.tileLabel}
              numberOfLines={1}
              adjustsFontSizeToFit
            >
              {tr(label)}
            </Text>
          </Pressable>
        ))}
      </View>

      {/* Feature cards */}
      <View style={styles.cardsRow}>
        <Pressable
          style={[styles.feature, styles.featureSage, styles.featureTall]}
          onPress={() => nav.navigate('Ramadan')}
        >
          <Text style={styles.featureTitleLight}>{tr('Ramadan')}</Text>
          <Text style={styles.featureSubLight}>
            {tr('Blessings of Ramadan')}
          </Text>
          <View style={styles.featurePill}>
            <Text style={styles.featurePillText}>{tr("Let's Go")}</Text>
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
            <Text style={styles.featureTitle}>{tr('Masnoon Dua')}</Text>
            <Text style={styles.featureSub}>
              {tr('Continue Learning Duas')}
            </Text>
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
            <Text style={styles.featureTitle}>{tr('16 Line Quran')}</Text>
            <Text style={styles.featureSub}>{tr('Indo-Pak mushaf')}</Text>
            <BookOpen
              size={44}
              color="rgba(14,77,58,0.2)"
              style={styles.featureArt}
            />
          </Pressable>
        </View>
      </View>

      {/* Kalimas, Ayat-e-Kareema, Dua-e-Qunoot */}
      <View style={styles.essentials}>
        <Pressable
          style={styles.essentialsHead}
          onPress={() => nav.navigate('Essentials')}
        >
          <View style={styles.flex}>
            <Text style={styles.essentialsTitle}>{tr('Kalimas & Duas')}</Text>
            <Text style={styles.essentialsSub}>
              {tr('Learn, recite and share every day')}
            </Text>
          </View>
          <ChevronRight size={20} color={colors.goldLight} />
        </Pressable>
        <View style={styles.essentialsRow}>
          {(
            [
              ['kalimas', 'Kalma', 'کلمہ'],
              ['kareema', 'Ayat-e-Kareema', 'آیتِ کریمہ'],
              ['qunoot', 'Dua-e-Qunoot', 'دعائے قنوت'],
            ] as const
          ).map(([section, en, ur]) => (
            <Pressable
              key={section}
              style={styles.essentialsChip}
              onPress={() => nav.navigate('Essentials', { section })}
            >
              {tr(en) !== ur && (
                <Text style={styles.essentialsChipUr}>{ur}</Text>
              )}
              <Text style={styles.essentialsChipEn} numberOfLines={1}>
                {tr(en)}
              </Text>
            </Pressable>
          ))}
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
  headerLanguage: { position: 'absolute', left: 0, top: 2, zIndex: 1 },
  headerBtn: { position: 'absolute', right: 0, top: 6 },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    // room for the language menu and bookmark on either side
    maxWidth: '60%',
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
  heroPressed: { opacity: 0.92, transform: [{ scale: 0.98 }] },
  heroCalendar: {
    position: 'absolute',
    top: 10,
    right: 10,
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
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
  heroNextSub: {
    color: 'rgba(255,255,255,0.85)',
    fontSize: 13,
    // digits of one width, so the text holds still as the seconds run
    fontVariant: ['tabular-nums'],
  },

  ayahCard: {
    backgroundColor: colors.greenMid,
    borderRadius: radius.lg,
    padding: 18,
    ...shadow,
  },
  ayahHead: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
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

  progress: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    backgroundColor: colors.green,
    borderRadius: radius.lg,
    padding: 14,
    ...shadow,
  },
  progressHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  progressTitle: { color: colors.white, fontSize: 17, fontWeight: '800' },
  streakPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: 'rgba(255,255,255,0.12)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 12,
  },
  streakText: { color: colors.white, fontWeight: '800', fontSize: 13 },
  progressLine: { color: 'rgba(255,255,255,0.88)', fontSize: 12, marginTop: 3 },
  progressNamaz: { color: '#7FD1A8' },
  progressQuran: { color: colors.goldLight },
  progressTasbih: { color: colors.orange },
  tiles: { flexDirection: 'row', gap: 8 },
  tile: {
    flex: 1,
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.card,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    paddingVertical: 14,
    paddingHorizontal: 3,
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
  essentials: {
    backgroundColor: colors.green,
    borderRadius: radius.md,
    padding: 14,
    gap: 12,
  },
  essentialsHead: { flexDirection: 'row', alignItems: 'center' },
  essentialsTitle: { fontSize: 18, fontWeight: '800', color: colors.white },
  essentialsSub: {
    fontSize: 12,
    color: 'rgba(255,255,255,0.8)',
    marginTop: 2,
  },
  essentialsRow: { flexDirection: 'row', gap: 8 },
  essentialsChip: {
    flex: 1,
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderWidth: 1,
    borderColor: 'rgba(233,207,140,0.4)',
    borderRadius: radius.sm,
    paddingVertical: 8,
    paddingHorizontal: 4,
  },
  essentialsChipUr: { color: colors.goldLight, fontSize: 16, lineHeight: 28 },
  essentialsChipEn: { color: colors.white, fontSize: 11, fontWeight: '700' },
});
