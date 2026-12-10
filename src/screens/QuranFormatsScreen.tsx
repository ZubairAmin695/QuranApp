import React from 'react';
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
import { ArrowRight, BookOpen, Info, Moon } from 'lucide-react-native';
import { tr } from '../i18n';
import ScreenHeader from '../components/ScreenHeader';
import type { RootStackParamList } from '../navigation';
import { colors, radius, shadow } from '../theme';

export default function QuranFormatsScreen() {
  const nav = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  return (
    <View style={styles.screen}>
      <ScreenHeader title={tr('Quran Format')} />
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.hero}>
          <View style={styles.heroTop}>
            <View style={styles.heroIcon}>
              <BookOpen size={20} color={colors.white} />
            </View>
            <Moon size={20} color={colors.goldLight} fill={colors.goldLight} />
          </View>
          <Text style={styles.heroTitle}>{tr('Al Quran')}</Text>
          <Text style={styles.heroText}>
            {tr(
              'Read the Quran in a simple text format with English and Urdu translation, and listen to every ayah.',
            )}
          </Text>
          <Pressable
            style={styles.readBtn}
            onPress={() => nav.navigate('Surahs')}
          >
            <Text style={styles.readText}>{tr('Read Now')}</Text>
            <ArrowRight size={16} color={colors.green} />
          </Pressable>
          <Image
            source={require('../../assets/images/emblem.png')}
            style={styles.heroArt}
          />
        </View>

        <Pressable style={styles.format} onPress={() => nav.navigate('Mushaf')}>
          <View style={styles.badgeBox}>
            <Image
              source={require('../../assets/images/emblem.png')}
              style={styles.badgeImg}
            />
            <View style={styles.lineBadge}>
              <Text style={styles.lineBadgeText}>{tr('16 LINES')}</Text>
            </View>
          </View>
          <View style={styles.flex}>
            <Text style={styles.formatTitle}>{tr('16 Line Quran')}</Text>
            <Text style={styles.formatText}>
              {tr(
                'Traditional Indo-Pak 16-line layout (Taj Company), 548 pages.',
              )}
            </Text>
          </View>
          <View style={styles.soon}>
            <Text style={styles.soonText}>{tr('Open')}</Text>
          </View>
        </Pressable>

        <View style={styles.about}>
          <Info size={20} color={colors.gold} />
          <View style={styles.flex}>
            <Text style={styles.aboutTitle}>{tr('About Quran Formats')}</Text>
            <Text style={styles.aboutText}>
              {tr(
                'Different layouts suit different reading habits. The whole Quran with Urdu and English translation is built into the app, so you can read it without internet. Only recitation audio needs a connection.',
              )}
            </Text>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.cream },
  content: { padding: 16, gap: 14, paddingBottom: 120 },
  flex: { flex: 1 },
  hero: {
    backgroundColor: colors.green,
    borderRadius: radius.lg,
    padding: 20,
    overflow: 'hidden',
    ...shadow,
  },
  heroTop: { flexDirection: 'row', justifyContent: 'space-between' },
  heroIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.15)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroTitle: {
    color: colors.white,
    fontSize: 26,
    fontWeight: '800',
    marginTop: 14,
  },
  heroText: {
    color: 'rgba(255,255,255,0.85)',
    marginTop: 6,
    lineHeight: 20,
    width: '70%',
  },
  readBtn: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.white,
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 9,
    marginTop: 16,
  },
  readText: { color: colors.green, fontWeight: '700' },
  heroArt: {
    position: 'absolute',
    right: -10,
    bottom: -6,
    width: 120,
    height: 120,
    opacity: 0.9,
  },
  format: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    backgroundColor: '#F2ECDF',
    borderRadius: radius.md,
    padding: 14,
    borderWidth: 1,
    borderColor: colors.border,
  },
  badgeBox: { alignItems: 'center' },
  badgeImg: { width: 54, height: 54 },
  lineBadge: {
    backgroundColor: colors.green,
    borderRadius: 4,
    paddingHorizontal: 5,
    paddingVertical: 2,
    marginTop: 2,
  },
  lineBadgeText: { color: colors.white, fontSize: 9, fontWeight: '800' },
  formatTitle: { fontSize: 17, fontWeight: '800', color: colors.text },
  formatText: {
    fontSize: 12,
    color: colors.muted,
    marginTop: 3,
    lineHeight: 17,
  },
  soon: {
    backgroundColor: colors.sand,
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  soonText: {
    fontSize: 10,
    color: '#8C7248',
    fontWeight: '700',
    textAlign: 'center',
  },
  about: {
    flexDirection: 'row',
    gap: 12,
    backgroundColor: '#FBF1DC',
    borderRadius: radius.md,
    padding: 14,
  },
  aboutTitle: { fontWeight: '800', color: colors.text },
  aboutText: {
    color: colors.muted,
    fontSize: 12,
    marginTop: 4,
    lineHeight: 18,
  },
});
