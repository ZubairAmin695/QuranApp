import React, { useEffect, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  Animated,
  Easing,
  StyleSheet,
  View,
} from 'react-native';
import { colors } from '../theme';

/** whether the phone asks apps to keep animation to a minimum */
export function useReduceMotion() {
  const [reduce, setReduce] = useState(false);
  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then(setReduce, () => undefined);
    const sub = AccessibilityInfo.addEventListener(
      'reduceMotionChanged',
      setReduce,
    );
    return () => sub.remove();
  }, []);
  return reduce;
}

type Props = { size: number; color: string; children?: React.ReactNode };

/**
 * A round highlight: a disc with rings rippling out of it and a gold bead
 * circling its edge. Only transforms and opacity move, on the native thread.
 */
export default function Halo({ size, color, children }: Props) {
  const reduce = useReduceMotion();
  const ripple = useRef(new Animated.Value(0)).current;
  const spin = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (reduce) {
      ripple.setValue(0);
      spin.setValue(0);
      return;
    }
    const loops = Animated.parallel([
      Animated.loop(
        Animated.timing(ripple, {
          toValue: 1,
          duration: 2400,
          easing: Easing.linear,
          useNativeDriver: true,
        }),
      ),
      Animated.loop(
        Animated.timing(spin, {
          toValue: 1,
          duration: 4000,
          easing: Easing.linear,
          useNativeDriver: true,
        }),
      ),
    ]);
    loops.start();
    return () => loops.stop();
  }, [reduce, ripple, spin]);

  const circle = { width: size, height: size, borderRadius: size / 2 };
  const ring = (opacity: number[], scale: number[], inputRange: number[]) => ({
    opacity: ripple.interpolate({ inputRange, outputRange: opacity }),
    transform: [
      { scale: ripple.interpolate({ inputRange, outputRange: scale }) },
    ],
  });

  return (
    <View style={circle} pointerEvents="none">
      {!reduce && (
        <>
          <Animated.View
            style={[
              styles.fill,
              circle,
              { backgroundColor: color },
              ring([0.4, 0], [1, 1.5], [0, 1]),
            ]}
          />
          {/* the second ring, half a beat behind the first */}
          <Animated.View
            style={[
              styles.fill,
              circle,
              { backgroundColor: color },
              ring(
                [0.2, 0, 0.4, 0.2],
                [1.25, 1.5, 1, 1.25],
                [0, 0.5, 0.501, 1],
              ),
            ]}
          />
        </>
      )}
      <View style={[styles.disc, circle, { backgroundColor: color }]}>
        {children}
      </View>
      <Animated.View
        style={[
          styles.fill,
          circle,
          {
            transform: [
              {
                rotate: spin.interpolate({
                  inputRange: [0, 1],
                  outputRange: ['0deg', '360deg'],
                }),
              },
            ],
          },
        ]}
      >
        <View style={styles.bead} />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { position: 'absolute', top: 0, left: 0 },
  disc: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: colors.goldLight,
  },
  bead: {
    alignSelf: 'center',
    marginTop: -3,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.orange,
  },
});
