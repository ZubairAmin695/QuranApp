import React, { memo, useEffect, useRef, useState } from 'react';
import {
  Animated,
  I18nManager,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { AlarmClock } from 'lucide-react-native';
import { PrayerDay, PrayerName, PRAYERS } from '../api';
import { tr } from '../i18n';
import { colors, radius } from '../theme';
import { to12h } from '../time';
import Halo, { useReduceMotion } from './Halo';

const CIRCLE = 44;
/** how long the circle stays on a tapped prayer */
const HOVER_MS = 4000;

type Props = {
  timings?: PrayerDay['timings'];
  /** the prayer time it is now */
  slot: PrayerName | null;
};

/**
 * The day's prayer times. A round highlight sits on the current one, glides to
 * a prayer that is tapped (or hovered with a mouse) and then returns.
 */
function PrayerStrip({ timings, slot }: Props) {
  const reduce = useReduceMotion();
  const [picked, setPicked] = useState<PrayerName | null>(null);
  const [width, setWidth] = useState(0);
  const x = useRef(new Animated.Value(0)).current;
  const pop = useRef(new Animated.Value(1)).current;
  const placed = useRef(false);

  const target = picked ?? slot;
  const index = target ? PRAYERS.indexOf(target) : -1;
  const item = width / PRAYERS.length;

  useEffect(() => {
    if (!picked) {
      return;
    }
    const t = setTimeout(() => setPicked(null), HOVER_MS);
    return () => clearTimeout(t);
  }, [picked]);

  useEffect(() => {
    if (!item || index < 0) {
      return;
    }
    const to =
      (index * item + (item - CIRCLE) / 2) * (I18nManager.isRTL ? -1 : 1);
    if (!placed.current || reduce) {
      placed.current = true;
      x.setValue(to);
      return;
    }
    pop.setValue(0.6);
    const move = Animated.parallel([
      Animated.spring(x, {
        toValue: to,
        friction: 7,
        tension: 60,
        useNativeDriver: true,
      }),
      Animated.spring(pop, {
        toValue: 1,
        friction: 4,
        tension: 70,
        useNativeDriver: true,
      }),
    ]);
    move.start();
    return () => move.stop();
  }, [index, item, pop, reduce, x]);

  return (
    <View style={styles.strip}>
      <View
        style={styles.row}
        onLayout={e => setWidth(e.nativeEvent.layout.width)}
      >
        {width > 0 && index >= 0 && (
          <Animated.View
            pointerEvents="none"
            style={[
              styles.highlight,
              { transform: [{ translateX: x }, { scale: pop }] },
            ]}
          >
            <Halo size={CIRCLE} color={colors.green} />
          </Animated.View>
        )}
        {PRAYERS.map(p => {
          const on = target === p;
          return (
            <Pressable
              key={p}
              style={styles.item}
              accessibilityState={{ selected: slot === p }}
              onPress={() => setPicked(p)}
              onHoverIn={() => setPicked(p)}
            >
              <View style={styles.icon}>
                <AlarmClock
                  size={20}
                  color={on ? colors.goldLight : '#B58A3C'}
                  strokeWidth={1.8}
                />
              </View>
              <Text
                style={[styles.name, on && styles.textOn]}
                numberOfLines={1}
                adjustsFontSizeToFit
              >
                {tr(p)}
              </Text>
              <Text style={[styles.time, on && styles.textOn]}>
                {timings ? to12h(timings[p]).replace(' ', '\n') : '--'}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

// Home redraws every second for its clock; the strip need not
export default memo(PrayerStrip);

const styles = StyleSheet.create({
  strip: {
    backgroundColor: colors.sand,
    borderRadius: radius.lg,
    paddingHorizontal: 6,
    paddingVertical: 14,
    borderWidth: 1,
    borderColor: colors.sandDark,
  },
  row: { flexDirection: 'row' },
  highlight: { position: 'absolute', top: 0, left: 0 },
  item: { flex: 1, alignItems: 'center', gap: 5 },
  icon: {
    width: CIRCLE,
    height: CIRCLE,
    alignItems: 'center',
    justifyContent: 'center',
  },
  name: { fontSize: 11, color: '#8C7248', fontWeight: '600' },
  time: { fontSize: 11, color: '#8C7248', textAlign: 'center' },
  textOn: { color: colors.green, fontWeight: '800' },
});
