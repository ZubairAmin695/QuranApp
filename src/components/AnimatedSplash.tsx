import React, { useEffect, useRef } from 'react';
import {
  Animated,
  Easing,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';
import { fetchSurahList, pruneOldCaches } from '../api';
import { colors } from '../theme';
import LiquidLayer from './LiquidLayer';

const EMBLEM = 180; // must match the native launch screens for a seamless hand-off
const MIN_DURATION = 2600;
const MAX_WAIT = 4000;

type Props = { onFinish: () => void };

/**
 * Picks up exactly where the native launch screen leaves off (deep green,
 * centred emblem). A glowing "noor" liquid rises behind the emblem while the
 * name fades in; then a cream liquid floods the screen and dissolves into the
 * app, whose background is the same cream.
 */
export default function AnimatedSplash({ onFinish }: Props) {
  const { width: W, height: H } = useWindowDimensions();
  const D = Math.max(W * 2.4, H * 1.25); // liquid "square" size
  const below = H + D * 0.06; // surface position fully off-screen

  const noor = useRef(new Animated.Value(0)).current;
  const flood = useRef(new Animated.Value(0)).current;
  const lift = useRef(new Animated.Value(0)).current;
  const float = useRef(new Animated.Value(0)).current;
  const glow = useRef(new Animated.Value(0)).current;
  const title = useRef(new Animated.Value(0)).current;
  const subtitle = useRef(new Animated.Value(0)).current;
  const fadeOut = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    const ease = Easing.out(Easing.cubic);
    const t = (
      v: Animated.Value,
      toValue: number,
      duration: number,
      delay = 0,
      easing = ease,
    ) =>
      Animated.timing(v, {
        toValue,
        duration,
        delay,
        easing,
        useNativeDriver: true,
      });

    const floatLoop = Animated.loop(
      Animated.sequence([
        t(float, 1, 1400, 0, Easing.inOut(Easing.sin)),
        t(float, 0, 1400, 0, Easing.inOut(Easing.sin)),
      ]),
    );
    floatLoop.start();

    const intro = Animated.parallel([
      t(noor, 1, 1800, 0, Easing.out(Easing.quad)),
      t(glow, 1, 1200, 200),
      t(lift, 1, 900, 500),
      t(title, 1, 800, 800),
      t(subtitle, 1, 800, 1100),
    ]);

    const introDone = new Promise<void>(resolve =>
      intro.start(() => resolve()),
    );
    const minTime = new Promise<void>(resolve =>
      setTimeout(() => resolve(), MIN_DURATION),
    );
    pruneOldCaches().catch(() => undefined);
    const preload = Promise.race([
      fetchSurahList().catch(() => undefined),
      new Promise<void>(resolve => setTimeout(() => resolve(), MAX_WAIT)),
    ]);

    let cancelled = false;
    Promise.all([introDone, minTime, preload]).then(() => {
      if (cancelled) {
        return;
      }
      Animated.sequence([
        t(flood, 1, 1100, 0, Easing.inOut(Easing.cubic)),
        t(fadeOut, 0, 250, 0, Easing.linear),
      ]).start(() => {
        floatLoop.stop();
        onFinish();
      });
    });

    return () => {
      cancelled = true;
      floatLoop.stop();
    };
  }, [fadeOut, float, flood, glow, lift, noor, onFinish, subtitle, title]);

  const emblemY = Animated.add(
    lift.interpolate({ inputRange: [0, 1], outputRange: [0, -70] }),
    float.interpolate({ inputRange: [0, 1], outputRange: [0, -8] }),
  );
  const slideIn = (v: Animated.Value, from: number) => ({
    opacity: v,
    transform: [
      {
        translateY: v.interpolate({
          inputRange: [0, 1],
          outputRange: [from, 0],
        }),
      },
    ],
  });
  const common = { size: D, screenWidth: W, from: below };

  return (
    <Animated.View
      pointerEvents="none"
      style={[styles.container, { opacity: fadeOut }]}
    >
      {/* rising "noor" liquid behind the emblem */}
      <LiquidLayer
        {...common}
        progress={noor}
        to={H * 0.58}
        color="#16624A"
        periodMs={9000}
      />
      <LiquidLayer
        {...common}
        progress={noor}
        to={H * 0.64}
        color="#1F7556"
        periodMs={6500}
        reverse
        opacity={0.9}
      />

      <View style={styles.center}>
        {/* soft halo: stacked translucent rings read as a glow */}
        {[1.9, 1.55, 1.25].map(k => (
          <Animated.View
            key={k}
            style={[
              styles.glow,
              {
                width: EMBLEM * k,
                height: EMBLEM * k,
                borderRadius: (EMBLEM * k) / 2,
                opacity: glow.interpolate({
                  inputRange: [0, 1],
                  outputRange: [0, 0.1],
                }),
                transform: [
                  { translateY: emblemY },
                  {
                    scale: glow.interpolate({
                      inputRange: [0, 1],
                      outputRange: [0.6, 1],
                    }),
                  },
                ],
              },
            ]}
          />
        ))}
        <Animated.Image
          source={require('../../assets/images/emblem.png')}
          style={[styles.emblem, { transform: [{ translateY: emblemY }] }]}
        />
        <View style={styles.textBlock}>
          <Animated.Text style={[styles.title, slideIn(title, 20)]}>
            Noor ul Quran
          </Animated.Text>
          <Animated.Text style={[styles.arabic, slideIn(title, 20)]}>
            نور القرآن
          </Animated.Text>
          <Animated.Text style={[styles.tagline, slideIn(subtitle, 14)]}>
            Read · Listen · Reflect
          </Animated.Text>
        </View>
      </View>

      {/* cream flood that hands over to the app */}
      <LiquidLayer
        {...common}
        progress={flood}
        to={-D * 0.12}
        color={colors.sand}
        periodMs={5000}
      />
      <LiquidLayer
        {...common}
        progress={flood}
        to={-D * 0.08}
        color={colors.cream}
        periodMs={7000}
        reverse
      />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    ...StyleSheet.absoluteFill,
    backgroundColor: colors.green,
    zIndex: 10,
    overflow: 'hidden',
  },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  glow: { position: 'absolute', backgroundColor: colors.goldLight },
  emblem: { width: EMBLEM, height: EMBLEM },
  textBlock: {
    position: 'absolute',
    top: '50%',
    marginTop: 40,
    alignItems: 'center',
  },
  title: {
    fontSize: 34,
    fontWeight: '800',
    color: colors.goldLight,
    letterSpacing: 0.5,
  },
  arabic: {
    fontSize: 26,
    color: colors.white,
    marginTop: 2,
    writingDirection: 'rtl',
  },
  tagline: {
    marginTop: 10,
    fontSize: 13,
    letterSpacing: 3,
    color: 'rgba(255,255,255,0.8)',
  },
});
