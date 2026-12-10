import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Easing,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import CompassHeading from 'react-native-compass-heading';
import Svg, {
  Circle,
  G,
  Line,
  Path,
  Rect,
  Text as SvgText,
} from 'react-native-svg';
import { useIsFocused } from '@react-navigation/native';
import { MapPin, Navigation, Ruler } from 'lucide-react-native';
import { isRtl, tr } from '../i18n';
import ScreenHeader from '../components/ScreenHeader';
import { detectPlace, keepKnownName } from '../location';
import { useSettings } from '../settings';
import { colors, radius } from '../theme';

const KAABA = { lat: 21.4225, lng: 39.8262 };
const DIAL = 290;
const rad = (d: number) => (d * Math.PI) / 180;
const deg = (r: number) => (r * 180) / Math.PI;

/** Initial great-circle bearing from a point to the Kaaba, degrees from true north. */
export function qiblaBearing(lat: number, lng: number) {
  const φ1 = rad(lat);
  const φ2 = rad(KAABA.lat);
  const Δλ = rad(KAABA.lng - lng);
  const y = Math.sin(Δλ) * Math.cos(φ2);
  const x =
    Math.cos(φ1) * Math.sin(φ2) - Math.sin(φ1) * Math.cos(φ2) * Math.cos(Δλ);
  return (deg(Math.atan2(y, x)) + 360) % 360;
}

function distanceKm(lat: number, lng: number) {
  const dφ = rad(KAABA.lat - lat);
  const dλ = rad(KAABA.lng - lng);
  const a =
    Math.sin(dφ / 2) ** 2 +
    Math.cos(rad(lat)) * Math.cos(rad(KAABA.lat)) * Math.sin(dλ / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

const norm180 = (d: number) => ((((d + 180) % 360) + 360) % 360) - 180;

function Dial({ qibla }: { qibla: number }) {
  const c = DIAL / 2;
  const ticks = Array.from({ length: 72 }, (_, i) => i * 5);
  const kx = c + (c - 34) * Math.sin(rad(qibla));
  const ky = c - (c - 34) * Math.cos(rad(qibla));
  return (
    <Svg width={DIAL} height={DIAL}>
      <Circle
        cx={c}
        cy={c}
        r={c - 2}
        fill="#0B1F1A"
        stroke={colors.gold}
        strokeWidth={2}
      />
      <Circle
        cx={c}
        cy={c}
        r={c - 40}
        fill="none"
        stroke="rgba(201,162,74,0.25)"
        strokeWidth={1}
      />
      {ticks.map(t => {
        const long = t % 30 === 0;
        const r1 = c - 6;
        const r2 = c - (long ? 20 : 12);
        return (
          <Line
            key={t}
            x1={c + r1 * Math.sin(rad(t))}
            y1={c - r1 * Math.cos(rad(t))}
            x2={c + r2 * Math.sin(rad(t))}
            y2={c - r2 * Math.cos(rad(t))}
            stroke={long ? colors.goldLight : 'rgba(255,255,255,0.35)'}
            strokeWidth={long ? 2 : 1}
          />
        );
      })}
      {(['N', 'E', 'S', 'W'] as const).map((l, i) => (
        <SvgText
          key={l}
          x={c + (c - 32) * Math.sin(rad(i * 90))}
          y={c - (c - 32) * Math.cos(rad(i * 90)) + 6}
          fill={l === 'N' ? '#E35D4F' : colors.white}
          fontSize={16}
          fontWeight="bold"
          textAnchor="middle"
        >
          {l}
        </SvgText>
      ))}
      {/* Qibla line and Kaaba marker */}
      <Line
        x1={c}
        y1={c}
        x2={kx}
        y2={ky}
        stroke="rgba(233,207,140,0.5)"
        strokeWidth={2}
        strokeDasharray="4 4"
      />
      <G x={kx - 11} y={ky - 11}>
        <Rect
          width={22}
          height={22}
          rx={3}
          fill="#111"
          stroke={colors.gold}
          strokeWidth={1.5}
        />
        <Rect y={6} width={22} height={4} fill={colors.gold} />
      </G>
    </Svg>
  );
}

export default function QiblaScreen() {
  const focused = useIsFocused();
  const { settings, update } = useSettings();
  const known =
    settings.locationSource === 'gps' &&
    settings.lat != null &&
    settings.lng != null
      ? { lat: settings.lat, lng: settings.lng }
      : null;
  const [loc, setLoc] = useState<{ lat: number; lng: number } | null>(known);
  const [error, setError] = useState<string | null>(null);
  const [heading, setHeading] = useState<number | null>(null);
  const [hasCompass, setHasCompass] = useState(true);
  const spin = useRef(new Animated.Value(0)).current;
  const shown = useRef(0); // unwrapped angle currently displayed

  const locate = useCallback(() => {
    setError(null);
    detectPlace().then(
      place => {
        setLoc(place);
        update({
          ...(settings.locationSource === 'gps'
            ? keepKnownName(place, settings)
            : place),
          locationSource: 'gps',
        });
      },
      e => setError(e.message),
    );
  }, [update, settings]);
  // Refresh the position once per visit (the saved one is shown meanwhile).
  useEffect(locate, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!focused) {
      return;
    }
    let active = true;
    CompassHeading.hasCompass().then(ok => active && setHasCompass(ok));
    CompassHeading.start(
      1,
      ({ heading: h }) => {
        // rotate the shortest way so the dial never spins all the way round
        const target = shown.current + norm180(-h - shown.current);
        shown.current = target;
        Animated.timing(spin, {
          toValue: target,
          duration: 120,
          easing: Easing.linear,
          useNativeDriver: true,
        }).start();
        setHeading(h);
      },
      { useTrueNorth: true, onError: () => setHasCompass(false) },
    ).catch(() => setHasCompass(false));
    return () => {
      active = false;
      CompassHeading.stop();
    };
  }, [focused, spin]);

  const qibla = loc ? qiblaBearing(loc.lat, loc.lng) : null;
  const diff =
    qibla != null && heading != null ? norm180(qibla - heading) : null;
  const facing = diff != null && Math.abs(diff) <= 3;
  const guidance =
    diff == null
      ? hasCompass
        ? tr('Hold your phone flat')
        : tr('No compass sensor on this device')
      : facing
      ? tr('You are facing the Qibla')
      : Math.abs(diff) < 20
      ? diff > 0
        ? tr('Turn slightly right')
        : tr('Turn slightly left')
      : diff > 0
      ? tr('Turn right')
      : tr('Turn left');

  return (
    <View style={styles.screen}>
      <ScreenHeader title={tr('Qibla Direction')} dark />
      {error ? (
        <View style={styles.center}>
          <MapPin size={40} color={colors.gold} />
          <Text style={styles.errText}>
            {tr('Your location is needed to find the Qibla.')}
            {'\n'}
            {error}
          </Text>
          <Pressable style={styles.btn} onPress={locate}>
            <Text style={styles.btnText}>{tr('Try again')}</Text>
          </Pressable>
        </View>
      ) : !loc || qibla == null ? (
        <View style={styles.center}>
          <ActivityIndicator color={colors.goldLight} size="large" />
          <Text style={styles.waiting}>{tr('Finding your location…')}</Text>
        </View>
      ) : (
        <View style={styles.body}>
          <View style={[styles.marker, facing && styles.markerOn]}>
            <Navigation
              size={22}
              color={facing ? colors.green : colors.goldLight}
              fill={facing ? colors.green : 'transparent'}
            />
          </View>
          <View style={styles.dialWrap}>
            <Animated.View
              style={{
                transform: [
                  {
                    rotate: spin.interpolate({
                      inputRange: [-360, 360],
                      outputRange: ['-360deg', '360deg'],
                      extrapolate: 'extend',
                    }),
                  },
                ],
              }}
            >
              <Dial qibla={qibla} />
            </Animated.View>
            {/* fixed needle: the direction the top of the phone points */}
            <Svg
              width={DIAL}
              height={DIAL}
              style={StyleSheet.absoluteFill}
              pointerEvents="none"
            >
              <Path
                d={`M${DIAL / 2} 46 L${DIAL / 2 + 10} ${DIAL / 2} L${
                  DIAL / 2
                } ${DIAL / 2 - 12} L${DIAL / 2 - 10} ${DIAL / 2} Z`}
                fill={facing ? '#4ADE80' : colors.goldLight}
              />
              <Circle cx={DIAL / 2} cy={DIAL / 2} r={9} fill={colors.gold} />
            </Svg>
          </View>

          <Text style={styles.degrees}>{qibla.toFixed(1)}°</Text>
          <View style={[styles.guide, facing && styles.guideOn]}>
            <Text style={[styles.guideText, facing && styles.guideTextOn]}>
              {guidance}
            </Text>
          </View>
          {!hasCompass && (
            <Text style={styles.hint}>
              {tr('Face true north, then turn {deg}° clockwise.', {
                deg: qibla.toFixed(0),
              })}
            </Text>
          )}

          <View style={styles.infoRow}>
            <View style={styles.info}>
              <View style={styles.infoLabelRow}>
                <MapPin size={12} color={colors.goldLight} />
                <Text style={[styles.infoLabel, isRtl() && styles.joined]}>
                  {tr('LOCATION')}
                </Text>
              </View>
              <Text style={styles.infoValue} numberOfLines={2}>
                {settings.locationSource === 'gps'
                  ? `${tr(settings.city)}${
                      settings.country ? `, ${settings.country}` : ''
                    }`
                  : `${loc.lat.toFixed(2)}°, ${loc.lng.toFixed(2)}°`}
              </Text>
            </View>
            <View style={styles.info}>
              <View style={styles.infoLabelRow}>
                <Ruler size={12} color={colors.goldLight} />
                <Text style={[styles.infoLabel, isRtl() && styles.joined]}>
                  {tr('DISTANCE')}
                </Text>
              </View>
              <Text style={styles.infoValue}>
                {Math.round(distanceKm(loc.lat, loc.lng)).toLocaleString()}{' '}
                {tr('km')}
              </Text>
            </View>
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#0E1B17' },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 32,
    gap: 14,
  },
  errText: { color: colors.white, textAlign: 'center', lineHeight: 21 },
  waiting: { color: 'rgba(255,255,255,0.7)' },
  btn: {
    backgroundColor: colors.gold,
    borderRadius: radius.sm,
    paddingHorizontal: 20,
    paddingVertical: 10,
  },
  btnText: { color: colors.white, fontWeight: '800' },
  body: {
    flex: 1,
    alignItems: 'center',
    paddingTop: 10,
    paddingBottom: 110,
    gap: 12,
  },
  marker: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 2,
    borderColor: colors.goldLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  markerOn: { backgroundColor: '#4ADE80', borderColor: '#4ADE80' },
  dialWrap: { width: DIAL, height: DIAL },
  degrees: { color: colors.goldLight, fontSize: 44, fontWeight: '800' },
  guide: {
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderRadius: 20,
    paddingHorizontal: 20,
    paddingVertical: 10,
  },
  guideOn: { backgroundColor: '#4ADE80' },
  guideText: { color: '#9FE3B5', fontWeight: '700', fontSize: 15 },
  guideTextOn: { color: '#0E1B17' },
  hint: { color: 'rgba(255,255,255,0.6)', fontSize: 12 },
  infoRow: {
    flexDirection: 'row',
    gap: 10,
    paddingHorizontal: 16,
    alignSelf: 'stretch',
  },
  info: {
    flex: 1,
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
    borderRadius: radius.md,
    padding: 12,
  },
  infoLabelRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  // wide spacing would pull joined Urdu/Arabic letters apart
  joined: { letterSpacing: 0 },
  infoLabel: {
    color: colors.goldLight,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1,
  },
  infoValue: {
    color: colors.white,
    fontSize: 16,
    fontWeight: '700',
    marginTop: 4,
  },
});
