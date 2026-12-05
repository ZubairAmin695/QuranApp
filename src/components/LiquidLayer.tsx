import React, { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet } from 'react-native';

type Props = {
  /** 0 → surface below the screen, 1 → surface at `to` */
  progress: Animated.Value;
  /** surface y (px from top) when progress = 0 and 1 */
  from: number;
  to: number;
  size: number;
  screenWidth: number;
  color: string;
  periodMs: number;
  reverse?: boolean;
  opacity?: number;
};

/**
 * A liquid surface made from a very large, slowly rotating rounded square.
 * As it turns, its rounded corners sweep through the visible top edge and
 * produce a soft, sloshing wave. Only transforms are animated, so the whole
 * effect runs on the native thread.
 */
export default function LiquidLayer({
  progress,
  from,
  to,
  size,
  screenWidth,
  color,
  periodMs,
  reverse,
  opacity = 1,
}: Props) {
  const spin = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.timing(spin, {
        toValue: 1,
        duration: periodMs,
        easing: Easing.linear,
        useNativeDriver: true,
      }),
    );
    loop.start();
    return () => loop.stop();
  }, [periodMs, spin]);

  // The square's top edge sits ~0.52 * size above its centre on average.
  const offset = 0.02 * size;
  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.layer,
        {
          width: size,
          height: size,
          borderRadius: size * 0.42,
          left: (screenWidth - size) / 2,
          backgroundColor: color,
          opacity,
          transform: [
            {
              translateY: progress.interpolate({
                inputRange: [0, 1],
                outputRange: [from + offset, to + offset],
              }),
            },
            {
              rotate: spin.interpolate({
                inputRange: [0, 1],
                outputRange: ['0deg', reverse ? '-360deg' : '360deg'],
              }),
            },
          ],
        },
      ]}
    />
  );
}

const styles = StyleSheet.create({
  layer: { position: 'absolute', top: 0 },
});
