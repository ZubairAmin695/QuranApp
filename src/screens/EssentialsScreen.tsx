import React, { useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Video from 'react-native-video';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import {
  CircleDot,
  Pause,
  Play,
  Repeat,
  Share2,
  Square,
} from 'lucide-react-native';
import { tr } from '../i18n';
import ScreenHeader from '../components/ScreenHeader';
import { AYAT_E_KAREEMA, type Essential, KALIMAS, QUNOOT } from '../essentials';
import type { EssentialsSection, RootStackParamList } from '../navigation';
import { useSettings } from '../settings';
import { shareText } from '../share';
import { colors, radius, shadow } from '../theme';

type Props = NativeStackScreenProps<RootStackParamList, 'Essentials'>;

const SECTIONS: {
  key: EssentialsSection;
  label: string;
  ur: string;
  items: Essential[];
}[] = [
  { key: 'kalimas', label: 'Kalma', ur: 'کلمہ', items: KALIMAS },
  {
    key: 'kareema',
    label: 'Ayat-e-Kareema',
    ur: 'آیتِ کریمہ',
    items: [AYAT_E_KAREEMA],
  },
  { key: 'qunoot', label: 'Dua-e-Qunoot', ur: 'دعائے قنوت', items: QUNOOT },
];

export default function EssentialsScreen({ route, navigation }: Props) {
  const [section, setSection] = useState<EssentialsSection>(
    route.params?.section ?? 'kalimas',
  );
  const { settings, update } = useSettings();
  const showUrdu = settings.showUrdu;
  const s = SECTIONS.find(x => x.key === section)!;

  const [playing, setPlaying] = useState<Essential | null>(null);
  const [paused, setPaused] = useState(false);
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);
  /** play the same recitation again and again (e.g. Ayat-e-Kareema) */
  const [loop, setLoop] = useState(false);

  const play = (item: Essential) => {
    setFailed(false);
    if (playing?.key === item.key) {
      setPaused(p => !p);
      return;
    }
    setPlaying(item);
    setPaused(false);
    setLoading(true);
  };
  const stop = () => {
    setPlaying(null);
    setPaused(false);
    setLoading(false);
  };

  return (
    <View style={styles.screen}>
      <ScreenHeader title={tr('Kalimas & Duas')} back />
      <View style={styles.tabs}>
        {SECTIONS.map(x => (
          <Pressable
            key={x.key}
            onPress={() => {
              setSection(x.key);
              setFailed(false);
            }}
            style={[styles.tab, x.key === section && styles.tabOn]}
          >
            <Text
              style={[styles.tabText, x.key === section && styles.tabTextOn]}
              numberOfLines={1}
            >
              {tr(x.label)}
            </Text>
          </Pressable>
        ))}
      </View>
      <ScrollView
        key={section}
        contentContainerStyle={[styles.list, playing && styles.listPlaying]}
      >
        <View style={styles.head}>
          {tr(s.label) !== s.ur && <Text style={styles.headUr}>{s.ur}</Text>}
          <Text style={styles.headEn}>{tr(s.label)}</Text>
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
        </View>

        {s.items.map((item, i) => (
          <View
            key={item.key}
            style={[
              styles.card,
              playing?.key === item.key && styles.cardActive,
            ]}
          >
            <View style={styles.top}>
              {s.items.length > 1 && (
                <View style={styles.num}>
                  <Text style={styles.numText}>{i + 1}</Text>
                </View>
              )}
              <View style={styles.titles}>
                <Text style={styles.title}>{item.title}</Text>
                <Text style={styles.titleUr}>{item.titleUr}</Text>
              </View>
              <Pressable
                hitSlop={10}
                accessibilityLabel={`${tr('Share')} ${item.title}`}
                onPress={() =>
                  shareText({
                    title: `${item.title} — ${item.titleUr}`,
                    arabic: item.ar,
                    urdu: item.ur,
                    english: item.en,
                    reference:
                      item.key === 'ayat-e-kareema'
                        ? 'Surah Al-Anbiya 21:87'
                        : undefined,
                  })
                }
              >
                <Share2 size={18} color={colors.green} />
              </Pressable>
              {!!item.audio && (
                <Pressable
                  hitSlop={10}
                  style={styles.playBtn}
                  onPress={() => play(item)}
                  accessibilityLabel={
                    playing?.key === item.key && !paused
                      ? tr('Pause')
                      : tr('Play')
                  }
                >
                  {playing?.key === item.key && loading ? (
                    <ActivityIndicator size="small" color={colors.white} />
                  ) : playing?.key === item.key && !paused ? (
                    <Pause size={16} color={colors.white} fill={colors.white} />
                  ) : (
                    <Play size={16} color={colors.white} fill={colors.white} />
                  )}
                </Pressable>
              )}
            </View>
            <Text style={styles.ar}>{item.ar}</Text>
            <Text style={styles.tr}>{item.tr}</Text>
            {showUrdu && <Text style={styles.ur}>{item.ur}</Text>}
            <Text style={styles.en}>{item.en}</Text>
            {!!item.note && <Text style={styles.note}>{item.note}</Text>}
            {item.key === 'ayat-e-kareema' && (
              <Pressable
                style={styles.countBtn}
                onPress={() =>
                  navigation.navigate('Tasbih', { dhikr: 'Ayat-e-Kareema' })
                }
              >
                <CircleDot size={16} color={colors.white} />
                <Text style={styles.countText}>{tr('Count on Tasbih')}</Text>
              </Pressable>
            )}
          </View>
        ))}
      </ScrollView>

      {playing && (
        <>
          <Video
            source={{ uri: playing.audio! }}
            paused={paused}
            repeat={loop}
            onLoad={() => setLoading(false)}
            onEnd={() => !loop && stop()}
            onError={() => {
              setFailed(true);
              stop();
            }}
            playInBackground
            ignoreSilentSwitch="ignore"
            style={styles.hidden}
          />
          <View style={styles.player}>
            <View style={styles.flex}>
              <Text style={styles.playerText} numberOfLines={1}>
                {playing.title}
              </Text>
              {!!playing.reciter && (
                <Text style={styles.playerSub} numberOfLines={1}>
                  {playing.reciter}
                </Text>
              )}
            </View>
            <Pressable
              hitSlop={10}
              onPress={() => setLoop(l => !l)}
              style={[styles.loopBtn, loop && styles.loopBtnOn]}
              accessibilityLabel={tr('Repeat')}
            >
              <Repeat size={16} color={loop ? colors.green : colors.white} />
            </Pressable>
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
      {failed && !playing && (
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
  tabs: {
    flexDirection: 'row',
    gap: 6,
    marginHorizontal: 16,
    marginBottom: 4,
    padding: 4,
    borderRadius: 14,
    backgroundColor: colors.sand,
  },
  tab: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 10,
    alignItems: 'center',
  },
  tabOn: { backgroundColor: colors.green },
  tabText: { color: colors.text, fontWeight: '700', fontSize: 12 },
  tabTextOn: { color: colors.white },
  list: { padding: 16, paddingBottom: 40, gap: 12 },
  listPlaying: { paddingBottom: 110 },
  flex: { flex: 1 },
  cardActive: { backgroundColor: colors.sageLight, borderColor: colors.sage },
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
    paddingVertical: 12,
    ...shadow,
  },
  playerText: { flex: 1, color: colors.white, fontWeight: '700' },
  playerSub: { color: 'rgba(255,255,255,0.7)', fontSize: 12 },
  loopBtn: {
    width: 30,
    height: 30,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.6)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  loopBtnOn: {
    backgroundColor: colors.goldLight,
    borderColor: colors.goldLight,
  },
  head: {
    backgroundColor: colors.green,
    borderRadius: radius.md,
    padding: 16,
    alignItems: 'center',
  },
  headUr: {
    color: colors.goldLight,
    fontSize: 22,
    lineHeight: 36,
    textAlign: 'center',
    writingDirection: 'rtl',
  },
  headEn: { color: colors.white, fontWeight: '600', marginTop: 2 },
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
  card: {
    backgroundColor: colors.card,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 16,
  },
  top: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 10,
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
  titles: { flex: 1 },
  title: { color: colors.green, fontWeight: '800' },
  titleUr: { color: colors.muted, fontSize: 13, writingDirection: 'rtl' },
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
    marginTop: 6,
  },
  en: { color: colors.muted, marginTop: 8, lineHeight: 21 },
  note: {
    marginTop: 10,
    padding: 10,
    borderRadius: radius.sm,
    backgroundColor: colors.sageLight,
    color: colors.green,
    fontSize: 12,
    lineHeight: 18,
  },
  countBtn: {
    marginTop: 12,
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.green,
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  countText: { color: colors.white, fontWeight: '800' },
});
