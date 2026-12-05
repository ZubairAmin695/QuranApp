import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Pressable,
  StyleSheet,
  Text,
  Vibration,
  View,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { RotateCcw } from 'lucide-react-native';
import ScreenHeader from '../components/ScreenHeader';
import { colors, radius, shadow } from '../theme';

const DHIKR = [
  { ar: 'سُبْحَانَ ٱللَّٰهِ', en: 'SubhanAllah' },
  { ar: 'ٱلْحَمْدُ لِلَّٰهِ', en: 'Alhamdulillah' },
  { ar: 'ٱللَّٰهُ أَكْبَرُ', en: 'Allahu Akbar' },
  { ar: 'لَا إِلَٰهَ إِلَّا ٱللَّٰهُ', en: 'La ilaha illallah' },
  { ar: 'أَسْتَغْفِرُ ٱللَّٰهَ', en: 'Astaghfirullah' },
];
const TARGETS = [33, 99, 100];
const KEY = 'tasbih';

export default function TasbihScreen() {
  const [count, setCount] = useState(0);
  const [dhikr, setDhikr] = useState(0);
  const [target, setTarget] = useState(33);
  const pulse = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    AsyncStorage.getItem(KEY).then(v => {
      if (v) {
        const s = JSON.parse(v);
        setCount(s.count ?? 0);
        setDhikr(s.dhikr ?? 0);
        setTarget(s.target ?? 33);
      }
    });
  }, []);
  useEffect(() => {
    AsyncStorage.setItem(KEY, JSON.stringify({ count, dhikr, target }));
  }, [count, dhikr, target]);

  const tap = () => {
    const next = count + 1;
    setCount(next);
    Vibration.vibrate(next % target === 0 ? 300 : 15);
    pulse.setValue(0.94);
    Animated.spring(pulse, {
      toValue: 1,
      friction: 3,
      useNativeDriver: true,
    }).start();
  };

  const rounds = Math.floor(count / target);
  const inRound = count % target;
  const d = DHIKR[dhikr];

  return (
    <View style={styles.screen}>
      <ScreenHeader
        title="Tasbih"
        back
        right={
          <Pressable hitSlop={10} onPress={() => setCount(0)}>
            <RotateCcw size={22} color={colors.text} />
          </Pressable>
        }
      />
      <View style={styles.content}>
        <View style={styles.dhikrRow}>
          {DHIKR.map((x, i) => (
            <Pressable
              key={x.en}
              onPress={() => {
                setDhikr(i);
                setCount(0);
              }}
              style={[styles.dhikrChip, i === dhikr && styles.dhikrChipOn]}
            >
              <Text
                style={[
                  styles.dhikrChipText,
                  i === dhikr && styles.dhikrChipTextOn,
                ]}
              >
                {x.en}
              </Text>
            </Pressable>
          ))}
        </View>

        <View style={styles.card}>
          <Text style={styles.arabic}>{d.ar}</Text>
          <Text style={styles.en}>{d.en}</Text>
        </View>

        <Pressable onPress={tap} style={styles.tapArea}>
          <Animated.View
            style={[styles.counter, { transform: [{ scale: pulse }] }]}
          >
            <View style={styles.counterInner}>
              <Text style={styles.count}>{inRound}</Text>
              <Text style={styles.of}>of {target}</Text>
            </View>
          </Animated.View>
          <Text style={styles.hint}>Tap anywhere on the circle</Text>
        </Pressable>

        <View style={styles.footer}>
          <Text style={styles.stat}>Rounds: {rounds}</Text>
          <Text style={styles.stat}>Total: {count}</Text>
        </View>
        <View style={styles.targets}>
          {TARGETS.map(t => (
            <Pressable
              key={t}
              onPress={() => setTarget(t)}
              style={[styles.target, t === target && styles.targetOn]}
            >
              <Text
                style={[styles.targetText, t === target && styles.targetTextOn]}
              >
                {t}
              </Text>
            </Pressable>
          ))}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.cream },
  content: {
    flex: 1,
    padding: 16,
    paddingBottom: 110,
    alignItems: 'center',
    gap: 14,
  },
  dhikrRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    justifyContent: 'center',
  },
  dhikrChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
  },
  dhikrChipOn: { backgroundColor: colors.sage, borderColor: colors.sage },
  dhikrChipText: { fontSize: 12, color: colors.text, fontWeight: '600' },
  dhikrChipTextOn: { color: colors.white },
  card: {
    alignSelf: 'stretch',
    backgroundColor: colors.green,
    borderRadius: radius.lg,
    paddingVertical: 18,
    alignItems: 'center',
    ...shadow,
  },
  arabic: { color: colors.goldLight, fontSize: 34, lineHeight: 60 },
  en: { color: 'rgba(255,255,255,0.85)', marginTop: 2 },
  tapArea: { alignItems: 'center', marginTop: 6 },
  counter: {
    width: 230,
    height: 230,
    borderRadius: 115,
    backgroundColor: colors.sand,
    borderWidth: 6,
    borderColor: colors.gold,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadow,
  },
  counterInner: {
    width: 180,
    height: 180,
    borderRadius: 90,
    backgroundColor: colors.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  count: { fontSize: 64, fontWeight: '800', color: colors.green },
  of: { color: colors.muted, fontSize: 14 },
  hint: { color: colors.muted, fontSize: 12, marginTop: 10 },
  footer: { flexDirection: 'row', gap: 24 },
  stat: { color: colors.text, fontWeight: '700' },
  targets: { flexDirection: 'row', gap: 10 },
  target: {
    paddingHorizontal: 18,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.gold,
  },
  targetOn: { backgroundColor: colors.gold },
  targetText: { color: colors.gold, fontWeight: '800' },
  targetTextOn: { color: colors.white },
});
