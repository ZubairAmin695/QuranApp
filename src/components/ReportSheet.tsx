import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { ChevronLeft, ChevronRight, FileText, X } from 'lucide-react-native';
import { tr } from '../i18n';
import { reportRange, ReportKind, ReportPeriod, shareReport } from '../report';
import { colors, radius } from '../theme';
import { addDays, useTracker } from '../tracker';

const KINDS: { key: ReportKind; label: string; ur: string }[] = [
  { key: 'namaz', label: 'Namaz', ur: 'نماز' },
  { key: 'quran', label: 'Quran', ur: 'قرآن' },
  { key: 'all', label: 'Complete', ur: 'مکمل' },
];
const PERIODS: { key: ReportPeriod; label: string }[] = [
  { key: 'day', label: 'Daily' },
  { key: 'week', label: 'Weekly' },
  { key: 'month', label: 'Monthly' },
];
const NAME_KEY = 'report:name';

/** Choose what goes in the PDF report for a parent or teacher, then share it. */
export default function ReportSheet({
  visible,
  onClose,
}: {
  visible: boolean;
  onClose: () => void;
}) {
  const t = useTracker();
  const [kind, setKind] = useState<ReportKind>('all');
  const [period, setPeriod] = useState<ReportPeriod>('week');
  const [anchor, setAnchor] = useState(() => new Date());
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem(NAME_KEY).then(v => v && setName(v));
  }, []);

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const step = (dir: 1 | -1) => {
    const d = new Date(anchor);
    if (period === 'day') {
      d.setDate(d.getDate() + dir);
    } else if (period === 'week') {
      d.setDate(d.getDate() + 7 * dir);
    } else {
      d.setDate(1);
      d.setMonth(d.getMonth() + dir);
    }
    setAnchor(d > today ? new Date() : d);
  };
  const atEnd =
    period === 'month'
      ? anchor.getFullYear() === today.getFullYear() &&
        anchor.getMonth() === today.getMonth()
      : addDays(anchor, 0) >= today;
  const { title } = reportRange(period, anchor);

  const create = async () => {
    setBusy(true);
    AsyncStorage.setItem(NAME_KEY, name.trim());
    try {
      await shareReport({
        kind,
        period,
        anchor,
        name,
        days: t.days,
        qaza: t.qaza,
        khatam: t.khatam,
        goals: t.goals,
      });
      onClose();
    } catch (e: any) {
      Alert.alert(tr('Could not create the report'), String(e?.message ?? e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <Pressable style={styles.backdrop} onPress={onClose} />
      <View style={styles.sheet}>
        <View style={styles.head}>
          <FileText size={20} color={colors.green} />
          <Text style={styles.title}>{tr('Progress report (PDF)')}</Text>
          <Pressable hitSlop={10} onPress={onClose}>
            <X size={22} color={colors.muted} />
          </Pressable>
        </View>
        <Text style={styles.sub}>
          {tr('Share with a parent, guardian or teacher on WhatsApp, email…')}
        </Text>

        <Text style={styles.label}>{tr('Report')}</Text>
        <View style={styles.row}>
          {KINDS.map(k => (
            <Pressable
              key={k.key}
              onPress={() => setKind(k.key)}
              style={[styles.chip, kind === k.key && styles.chipOn]}
            >
              <Text
                style={[styles.chipText, kind === k.key && styles.chipTextOn]}
              >
                {tr(k.label)}
              </Text>
              {tr(k.label) !== k.ur && (
                <Text
                  style={[styles.chipUr, kind === k.key && styles.chipTextOn]}
                >
                  {' '}
                  {k.ur}{' '}
                </Text>
              )}
            </Pressable>
          ))}
        </View>

        <Text style={styles.label}>{tr('Period')}</Text>
        <View style={styles.row}>
          {PERIODS.map(p => (
            <Pressable
              key={p.key}
              onPress={() => {
                setPeriod(p.key);
                setAnchor(new Date());
              }}
              style={[styles.chip, period === p.key && styles.chipOn]}
            >
              <Text
                style={[styles.chipText, period === p.key && styles.chipTextOn]}
              >
                {tr(p.label)}
              </Text>
            </Pressable>
          ))}
        </View>
        <View style={styles.range}>
          <Pressable hitSlop={10} onPress={() => step(-1)}>
            <ChevronLeft size={22} color={colors.green} />
          </Pressable>
          <Text style={styles.rangeText} numberOfLines={1}>
            {title.split(' · ')[1]}
          </Text>
          <Pressable hitSlop={10} onPress={() => step(1)} disabled={atEnd}>
            <ChevronRight
              size={22}
              color={atEnd ? colors.border : colors.green}
            />
          </Pressable>
        </View>

        <Text style={styles.label}>{tr('Name on the report (optional)')}</Text>
        <TextInput
          style={styles.input}
          value={name}
          onChangeText={setName}
          placeholder={tr('e.g. Ahmed Ali')}
          placeholderTextColor={colors.muted}
        />

        <Pressable
          style={[styles.btn, busy && styles.btnBusy]}
          onPress={create}
          disabled={busy}
        >
          {busy ? (
            <ActivityIndicator color={colors.white} />
          ) : (
            <Text style={styles.btnText}>{tr('Create PDF & share')}</Text>
          )}
        </Pressable>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.35)' },
  sheet: {
    backgroundColor: colors.cream,
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    padding: 20,
    paddingBottom: 34,
  },
  head: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  title: { flex: 1, fontSize: 18, fontWeight: '800', color: colors.green },
  sub: { color: colors.muted, marginTop: 4 },
  label: {
    color: colors.text,
    fontWeight: '700',
    marginTop: 16,
    marginBottom: 8,
  },
  row: { flexDirection: 'row', gap: 8 },
  chip: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 9,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
  },
  chipOn: { backgroundColor: colors.green, borderColor: colors.green },
  // full width: Android can cut off the last word of bold Urdu text that is
  // only as wide as it measures
  chipText: {
    alignSelf: 'stretch',
    textAlign: 'center',
    fontWeight: '700',
    color: colors.text,
  },
  chipUr: { color: colors.muted, fontSize: 13 },
  chipTextOn: { color: colors.white },
  range: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 10,
    backgroundColor: colors.card,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  rangeText: {
    flex: 1,
    textAlign: 'center',
    fontWeight: '700',
    color: colors.green,
  },
  input: {
    backgroundColor: colors.card,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 12,
    paddingVertical: 10,
    color: colors.text,
  },
  btn: {
    marginTop: 20,
    backgroundColor: colors.green,
    borderRadius: radius.md,
    paddingVertical: 14,
    alignItems: 'center',
  },
  btnBusy: { opacity: 0.7 },
  btnText: { color: colors.white, fontWeight: '800', fontSize: 16 },
});
