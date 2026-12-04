import React, { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import { fetchSurahList } from '../api';
import { colors } from '../theme';

const LOGO_SIZE = 160; // must match the native launch screens for a seamless hand-off
const MIN_DURATION = 2200;
const MAX_WAIT = 4000;

type Props = { onFinish: () => void };

/**
 * Starts exactly where the native launch screen leaves off (green background,
 * centred logo), plays an intro animation, preloads the surah list, then
 * fades out to reveal the app rendered underneath.
 */
export default function AnimatedSplash({ onFinish }: Props) {
  const logoScale = useRef(new Animated.Value(1)).current;
  const logoLift = useRef(new Animated.Value(0)).current;
  const titleIn = useRef(new Animated.Value(0)).current;
  const subtitleIn = useRef(new Animated.Value(0)).current;
  const ripple1 = useRef(new Animated.Value(0)).current;
  const ripple2 = useRef(new Animated.Value(0)).current;
  const dots = useRef([0, 1, 2].map(() => new Animated.Value(0.3))).current;
  const exit = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const ease = Easing.out(Easing.cubic);

    // Soft gold ripples expanding from behind the logo, forever.
    const rippleLoop = (v: Animated.Value, delay: number) =>
      Animated.loop(
        Animated.sequence([
          Animated.delay(delay),
          Animated.timing(v, {
            toValue: 1,
            duration: 2000,
            easing: Easing.out(Easing.quad),
            useNativeDriver: true,
          }),
          Animated.timing(v, {
            toValue: 0,
            duration: 0,
            useNativeDriver: true,
          }),
        ]),
      );
    const ripples = Animated.parallel([
      rippleLoop(ripple1, 0),
      rippleLoop(ripple2, 1000),
    ]);

    const dotsLoop = Animated.loop(
      Animated.stagger(
        180,
        dots.map(d =>
          Animated.sequence([
            Animated.timing(d, {
              toValue: 1,
              duration: 360,
              useNativeDriver: true,
            }),
            Animated.timing(d, {
              toValue: 0.3,
              duration: 360,
              useNativeDriver: true,
            }),
          ]),
        ),
      ),
    );

    const intro = Animated.sequence([
      // gentle "breath" of the logo
      Animated.spring(logoScale, {
        toValue: 1.12,
        friction: 4,
        tension: 60,
        useNativeDriver: true,
      }),
      Animated.parallel([
        Animated.timing(logoScale, {
          toValue: 0.9,
          duration: 600,
          easing: ease,
          useNativeDriver: true,
        }),
        Animated.timing(logoLift, {
          toValue: -70,
          duration: 600,
          easing: ease,
          useNativeDriver: true,
        }),
        Animated.timing(titleIn, {
          toValue: 1,
          duration: 700,
          delay: 200,
          easing: ease,
          useNativeDriver: true,
        }),
        Animated.timing(subtitleIn, {
          toValue: 1,
          duration: 700,
          delay: 450,
          easing: ease,
          useNativeDriver: true,
        }),
      ]),
    ]);

    ripples.start();
    dotsLoop.start();

    const introDone = new Promise<void>(resolve =>
      intro.start(() => resolve()),
    );
    const minTime = new Promise<void>(resolve =>
      setTimeout(resolve, MIN_DURATION),
    );
    // Warm the cache so the first screen appears already populated.
    const preload = Promise.race([
      fetchSurahList().catch(() => undefined),
      new Promise<void>(resolve => setTimeout(() => resolve(), MAX_WAIT)),
    ]);

    let cancelled = false;
    Promise.all([introDone, minTime, preload]).then(() => {
      if (cancelled) {
        return;
      }
      Animated.timing(exit, {
        toValue: 1,
        duration: 550,
        easing: Easing.inOut(Easing.cubic),
        useNativeDriver: true,
      }).start(() => {
        ripples.stop();
        dotsLoop.stop();
        onFinish();
      });
    });

    return () => {
      cancelled = true;
      ripples.stop();
      dotsLoop.stop();
    };
  }, [
    dots,
    exit,
    logoLift,
    logoScale,
    onFinish,
    ripple1,
    ripple2,
    subtitleIn,
    titleIn,
  ]);

  const rippleStyle = (v: Animated.Value) => ({
    opacity: v.interpolate({
      inputRange: [0, 0.2, 1],
      outputRange: [0, 0.5, 0],
    }),
    transform: [
      { translateY: logoLift },
      { scale: v.interpolate({ inputRange: [0, 1], outputRange: [0.9, 2.2] }) },
    ],
  });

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

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.container,
        {
          opacity: exit.interpolate({
            inputRange: [0, 1],
            outputRange: [1, 0],
          }),
          transform: [
            {
              scale: exit.interpolate({
                inputRange: [0, 1],
                outputRange: [1, 1.15],
              }),
            },
          ],
        },
      ]}
    >
      <View style={styles.center}>
        <Animated.View style={[styles.ripple, rippleStyle(ripple1)]} />
        <Animated.View style={[styles.ripple, rippleStyle(ripple2)]} />
        <Animated.Image
          source={require('../../assets/images/logo.png')}
          style={[
            styles.logo,
            { transform: [{ translateY: logoLift }, { scale: logoScale }] },
          ]}
        />
        <View style={styles.textBlock}>
          <Animated.Text style={[styles.arabic, slideIn(titleIn, 24)]}>
            القرآن الكريم
          </Animated.Text>
          <Animated.Text style={[styles.subtitle, slideIn(subtitleIn, 16)]}>
            Read · Listen · Reflect
          </Animated.Text>
        </View>
      </View>
      <View style={styles.dots}>
        {dots.map((d, i) => (
          <Animated.View key={i} style={[styles.dot, { opacity: d }]} />
        ))}
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    ...StyleSheet.absoluteFill,
    backgroundColor: colors.primary,
    zIndex: 10,
  },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  logo: { width: LOGO_SIZE, height: LOGO_SIZE },
  ripple: {
    position: 'absolute',
    width: LOGO_SIZE,
    height: LOGO_SIZE,
    borderRadius: LOGO_SIZE / 2,
    borderWidth: 2,
    borderColor: '#D4AF37',
  },
  textBlock: {
    position: 'absolute',
    top: '50%',
    marginTop: 30,
    alignItems: 'center',
  },
  arabic: {
    fontSize: 40,
    lineHeight: 64,
    color: '#D4AF37',
    fontWeight: '600',
    writingDirection: 'rtl',
  },
  subtitle: {
    marginTop: 4,
    fontSize: 15,
    letterSpacing: 3,
    color: 'rgba(255,255,255,0.85)',
  },
  dots: {
    position: 'absolute',
    bottom: 70,
    alignSelf: 'center',
    flexDirection: 'row',
    gap: 10,
  },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#D4AF37' },
});
