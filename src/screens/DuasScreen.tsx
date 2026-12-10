import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import {
  ArrowRight,
  Car,
  CloudRain,
  HandHeart,
  HeartPulse,
  Home,
  Landmark,
  Moon,
  ShieldCheck,
  Sparkles,
  Users,
  Utensils,
} from 'lucide-react-native';
import { tr } from '../i18n';
import ScreenHeader from '../components/ScreenHeader';
import { categories, duaOfTheDay } from '../duas';
import type { RootStackParamList } from '../navigation';
import { colors, radius, shadow } from '../theme';

const ICONS: Record<string, typeof Home> = {
  morning: Moon,
  home: Home,
  prayer: Landmark,
  food: Utensils,
  travel: Car,
  distress: ShieldCheck,
  illness: HeartPulse,
  nature: CloudRain,
  social: Users,
  hajj: Sparkles,
  dhikr: HandHeart,
};

export default function DuasScreen() {
  const nav = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const today = duaOfTheDay();
  return (
    <View style={styles.screen}>
      <ScreenHeader title={tr('Masnoon Dua')} back />
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.section}>{tr('Daily Reflection')} 🌿</Text>
        <View style={styles.dayCard}>
          <View style={styles.dayTop}>
            <Text style={styles.dayArabic} numberOfLines={2}>
              {today.dua.ar}
            </Text>
            <View style={styles.rule} />
            <Text style={styles.dayTitle}>“{today.chapter.title}”</Text>
            <Text style={styles.dayUr} numberOfLines={3}>
              {today.dua.ur}
            </Text>
          </View>
          <View style={styles.dayBottom}>
            <View style={styles.flex}>
              <Text style={styles.dayLabel}>{tr('Dua of the Day')}</Text>
              <Text style={styles.daySub}>
                {tr('A blessed start to your journey.')}
              </Text>
            </View>
            <Pressable
              style={styles.readBtn}
              onPress={() =>
                nav.navigate('DuaChapter', { id: today.chapter.id })
              }
            >
              <Text style={styles.readText}>{tr('Read Now')}</Text>
            </Pressable>
          </View>
        </View>

        <Text style={styles.section}>{tr('Categories')}</Text>
        <View style={styles.grid}>
          {categories.map(c => {
            const Icon = ICONS[c.key] ?? Sparkles;
            return (
              <Pressable
                key={c.key}
                style={styles.tile}
                onPress={() => nav.navigate('DuaCategory', { key: c.key })}
              >
                <View style={styles.tileArt}>
                  <Icon size={34} color={colors.white} />
                </View>
                <Text style={styles.tileTitle}>{tr(c.title)}</Text>
                {tr(c.title) !== c.titleUr && (
                  <Text style={styles.tileUr}>{c.titleUr}</Text>
                )}
                <View style={styles.explore}>
                  <Text style={styles.exploreText}>{tr('Explore')}</Text>
                  <ArrowRight size={12} color={colors.white} />
                </View>
              </Pressable>
            );
          })}
        </View>
        {/* <Text style={styles.credit}>
          Source: Hisn al-Muslim (Fortress of the Muslim), hisnmuslim.com. Urdu
          translation: Hafiz Salahuddin Yusuf (Darussalam), used with
          permission.
        </Text> */}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.cream },
  content: { padding: 16, paddingBottom: 40, gap: 12 },
  flex: { flex: 1 },
  section: { fontSize: 18, fontWeight: '800', color: colors.text },
  dayCard: {
    borderRadius: radius.lg,
    overflow: 'hidden',
    backgroundColor: colors.card,
    ...shadow,
  },
  dayTop: { backgroundColor: colors.green, padding: 18, alignItems: 'center' },
  dayArabic: {
    color: colors.white,
    fontSize: 22,
    lineHeight: 40,
    textAlign: 'center',
  },
  rule: {
    width: 80,
    height: 2,
    backgroundColor: colors.gold,
    marginVertical: 10,
  },
  dayUr: {
    fontSize: 16,
    lineHeight: 30,
    textAlign: 'center',
    writingDirection: 'rtl',
    color: colors.goldLight,
    marginTop: 6,
  },
  dayTitle: {
    color: 'rgba(255,255,255,0.9)',
    fontStyle: 'italic',
    textAlign: 'center',
  },
  dayBottom: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    gap: 10,
  },
  dayLabel: { fontWeight: '800', color: colors.text },
  daySub: { color: colors.muted, fontSize: 12, marginTop: 2 },
  readBtn: {
    backgroundColor: '#22A06B',
    borderRadius: 18,
    paddingHorizontal: 16,
    paddingVertical: 9,
  },
  readText: { color: colors.white, fontWeight: '800' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  tile: {
    width: '48.5%',
    backgroundColor: colors.sage,
    borderRadius: radius.md,
    padding: 12,
    gap: 6,
  },
  tileArt: {
    height: 70,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.16)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  tileTitle: { color: colors.white, fontWeight: '800', fontSize: 14 },
  tileUr: { color: 'rgba(255,255,255,0.85)', fontSize: 13, textAlign: 'left' },
  explore: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(0,0,0,0.12)',
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  exploreText: { color: colors.white, fontSize: 11, fontWeight: '700' },
  credit: {
    color: colors.muted,
    fontSize: 11,
    textAlign: 'center',
    marginTop: 8,
  },
});
