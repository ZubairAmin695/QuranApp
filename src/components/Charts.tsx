/** Small SVG charts for the tracker: rings, stacked bars and a month heatmap. */
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, G, Rect } from 'react-native-svg';
import { weekdayLetter } from '../i18n';
import { colors } from '../theme';

/** A progress ring with optional content in the middle. */
export function Ring({
  size,
  stroke,
  progress,
  color,
  track = 'rgba(0,0,0,0.08)',
  children,
}: {
  size: number;
  stroke: number;
  progress: number;
  color: string;
  track?: string;
  children?: React.ReactNode;
}) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const p = Math.max(0, Math.min(1, progress));
  return (
    <View style={{ width: size, height: size }}>
      <Svg width={size} height={size}>
        <G rotation={-90} origin={`${size / 2}, ${size / 2}`}>
          <Circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            stroke={track}
            strokeWidth={stroke}
            fill="none"
          />
          {p > 0 && (
            <Circle
              cx={size / 2}
              cy={size / 2}
              r={r}
              stroke={color}
              strokeWidth={stroke}
              fill="none"
              strokeLinecap="round"
              strokeDasharray={`${c * p} ${c}`}
            />
          )}
        </G>
      </Svg>
      {children && <View style={styles.ringCenter}>{children}</View>}
    </View>
  );
}

/** Concentric rings (outermost first), like an activity summary. */
export function ActivityRings({
  size,
  rings,
}: {
  size: number;
  rings: { progress: number; color: string }[];
}) {
  const stroke = size / 9;
  const gap = 3;
  return (
    <View style={{ width: size, height: size }}>
      {rings.map((r, i) => {
        const s = size - i * 2 * (stroke + gap);
        return (
          <View key={i} style={[styles.abs, { top: (size - s) / 2 }]}>
            <Ring
              size={s}
              stroke={stroke}
              progress={r.progress}
              color={r.color}
              track={`${r.color}33`}
            />
          </View>
        );
      })}
    </View>
  );
}

export type BarSegment = { value: number; color: string };

/** Vertical stacked bars with a label under each. */
export function BarChart({
  data,
  max,
  height = 140,
  highlight,
  goal,
}: {
  data: { label: string; segments: BarSegment[] }[];
  max?: number;
  height?: number;
  /** index of the bar to emphasise (e.g. today) */
  highlight?: number;
  /** draws a dashed goal line */
  goal?: number;
}) {
  const totals = data.map(d => d.segments.reduce((a, s) => a + s.value, 0));
  const top = Math.max(1, max ?? 0, goal ?? 0, ...totals);
  const dense = data.length > 12;
  return (
    <View>
      <View style={[styles.bars, { height }]}>
        {goal ? (
          <View
            style={[styles.goalLine, { bottom: (goal / top) * height }]}
            pointerEvents="none"
          />
        ) : null}
        {data.map((d, i) => (
          <View key={i} style={styles.barCol}>
            <View
              style={[
                styles.barTrack,
                dense && styles.barTrackDense,
                i === highlight && styles.barTrackOn,
              ]}
            >
              {d.segments.map((s, j) =>
                s.value > 0 ? (
                  <View
                    key={j}
                    style={{
                      height: (s.value / top) * height,
                      backgroundColor: s.color,
                    }}
                  />
                ) : null,
              )}
            </View>
          </View>
        ))}
      </View>
      <View style={styles.labels}>
        {data.map((d, i) => (
          <Text
            key={i}
            style={[
              styles.label,
              i === highlight && styles.labelOn,
              dense && styles.labelDense,
            ]}
            numberOfLines={1}
          >
            {d.label}
          </Text>
        ))}
      </View>
    </View>
  );
}

/** A month grid coloured by a 0..1 level per day. */
export function MonthHeatmap({
  year,
  month,
  level,
  color,
  width,
  onPressDay,
}: {
  year: number;
  month: number;
  /** null = no data for that day */
  level: (d: Date) => number | null;
  color: string;
  width: number;
  onPressDay?: (d: Date) => void;
}) {
  const first = new Date(year, month, 1);
  const days = new Date(year, month + 1, 0).getDate();
  const lead = first.getDay();
  const cells = Math.ceil((lead + days) / 7) * 7;
  const gap = 5;
  const cell = (width - gap * 6) / 7;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const rows = cells / 7;
  return (
    <View>
      <View style={styles.weekHead}>
        {[0, 1, 2, 3, 4, 5, 6].map(i => (
          <Text key={i} style={[styles.weekDay, { width: cell }]}>
            {weekdayLetter(i)}
          </Text>
        ))}
      </View>
      <Svg width={width} height={rows * cell + (rows - 1) * gap + 2}>
        {Array.from({ length: cells }, (_, i) => {
          const dayN = i - lead + 1;
          if (dayN < 1 || dayN > days) {
            return null;
          }
          const d = new Date(year, month, dayN);
          const lv = d > today ? null : level(d);
          const x = (i % 7) * (cell + gap);
          const y = Math.floor(i / 7) * (cell + gap);
          const isToday = d.getTime() === today.getTime();
          return (
            <Rect
              key={i}
              x={x}
              y={y}
              width={cell}
              height={cell}
              rx={6}
              fill={lv === null ? '#EFE9DC' : color}
              fillOpacity={d > today ? 0.4 : lv === null ? 1 : 0.15 + 0.85 * lv}
              stroke={isToday ? colors.gold : 'none'}
              strokeWidth={isToday ? 2 : 0}
              onPress={onPressDay ? () => onPressDay(d) : undefined}
            />
          );
        })}
      </Svg>
    </View>
  );
}

/** A horizontal progress bar with a caption and value. */
export function HBar({
  label,
  value,
  progress,
  color,
  labelWidth = 62,
}: {
  label: string;
  value: string;
  progress: number;
  color: string;
  labelWidth?: number;
}) {
  return (
    <View style={styles.hRow}>
      <Text style={[styles.hLabel, { width: labelWidth }]} numberOfLines={1}>
        {label}
      </Text>
      <View style={styles.hTrack}>
        <View
          style={[
            styles.hFill,
            {
              width: `${Math.max(0, Math.min(1, progress)) * 100}%`,
              backgroundColor: color,
            },
          ]}
        />
      </View>
      <Text style={styles.hValue}>{value}</Text>
    </View>
  );
}

export function Legend({
  items,
}: {
  items: { label: string; color: string }[];
}) {
  return (
    <View style={styles.legend}>
      {items.map(it => (
        <View key={it.label} style={styles.legendItem}>
          <View style={[styles.legendDot, { backgroundColor: it.color }]} />
          <Text style={styles.legendText}>{it.label}</Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  abs: { position: 'absolute', left: 0, right: 0, alignItems: 'center' },
  ringCenter: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bars: { flexDirection: 'row', alignItems: 'flex-end', gap: 4 },
  barCol: { flex: 1, height: '100%', justifyContent: 'flex-end' },
  barTrack: {
    borderRadius: 6,
    overflow: 'hidden',
    flexDirection: 'column-reverse',
    minHeight: 4,
    backgroundColor: '#EFE9DC',
    marginHorizontal: 3,
  },
  barTrackDense: { marginHorizontal: 0, borderRadius: 3 },
  barTrackOn: { borderWidth: 1.5, borderColor: colors.gold },
  goalLine: {
    position: 'absolute',
    left: 0,
    right: 0,
    borderTopWidth: 1.5,
    borderColor: colors.gold,
    borderStyle: 'dashed',
  },
  labels: { flexDirection: 'row', gap: 4, marginTop: 6 },
  label: {
    flex: 1,
    textAlign: 'center',
    fontSize: 11,
    color: colors.muted,
    fontWeight: '600',
  },
  labelDense: { fontSize: 8 },
  labelOn: { color: colors.green, fontWeight: '800' },
  weekHead: { flexDirection: 'row', gap: 5, marginBottom: 6 },
  weekDay: {
    textAlign: 'center',
    fontSize: 11,
    color: colors.muted,
    fontWeight: '700',
  },
  hRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  hLabel: { fontSize: 13, color: colors.text, fontWeight: '600' },
  hTrack: {
    flex: 1,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#EFE9DC',
    overflow: 'hidden',
  },
  hFill: { height: '100%', borderRadius: 5 },
  hValue: {
    width: 44,
    textAlign: 'right',
    fontSize: 12,
    color: colors.muted,
    fontWeight: '700',
  },
  legend: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  legendDot: { width: 10, height: 10, borderRadius: 5 },
  legendText: { fontSize: 12, color: colors.muted },
});
