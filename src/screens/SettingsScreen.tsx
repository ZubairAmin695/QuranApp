import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  AppState,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Bell, BellOff, Check, LocateFixed, MapPin } from 'lucide-react-native';
import { getLanguage, LANGUAGES, tr } from '../i18n';
import ScreenHeader from '../components/ScreenHeader';
import { defaultHanafi, detectPlace, keepKnownName } from '../location';
import {
  ALERT_PRAYERS,
  getNotificationStatus,
  NotificationStatus,
  openExactAlarmSettings,
  requestNotifications,
  sendTestNotification,
} from '../notifications';
import { Settings, useSettings } from '../settings';
import { to12h } from '../time';
import { colors, radius } from '../theme';

const ASR: { key: Settings['asr']; label: string }[] = [
  { key: 'auto', label: 'Auto' },
  { key: 'standard', label: 'Standard' },
  { key: 'hanafi', label: 'Hanafi' },
];

const AYAH_TIMES = ['06:00', '08:00', '13:00', '21:00'];

function useNotificationStatus() {
  const [status, setStatus] = useState<NotificationStatus | null>(null);
  const refresh = useCallback(() => {
    getNotificationStatus().then(setStatus, () => undefined);
  }, []);
  useEffect(() => {
    refresh();
    // pick up changes made in the system settings
    const sub = AppState.addEventListener('change', st => {
      if (st === 'active') {
        refresh();
      }
    });
    return () => sub.remove();
  }, [refresh]);
  return { status, refresh };
}

export default function SettingsScreen() {
  const { settings, update } = useSettings();
  const [city, setCity] = useState(
    settings.locationSource === 'manual' ? settings.city : '',
  );
  const [country, setCountry] = useState(
    settings.locationSource === 'manual' ? settings.country : '',
  );
  const [locating, setLocating] = useState(false);
  const [locError, setLocError] = useState<string | null>(null);
  const { status: notif, refresh: refreshNotif } = useNotificationStatus();
  const [testSent, setTestSent] = useState(false);
  const anyPrayer = ALERT_PRAYERS.some(p => settings.prayerAlerts[p]);
  const setAllPrayers = (on: boolean) =>
    update({
      prayerAlerts: { Fajr: on, Dhuhr: on, Asr: on, Maghrib: on, Isha: on },
    });
  const allowNotifications = () => requestNotifications().finally(refreshNotif);
  const test = () =>
    sendTestNotification(settings).then(
      () => setTestSent(true),
      () => undefined,
    );

  const useGps = () => {
    setLocating(true);
    setLocError(null);
    detectPlace()
      .then(place =>
        update({
          ...(settings.locationSource === 'gps'
            ? keepKnownName(place, settings)
            : place),
          locationSource: 'gps',
        }),
      )
      .catch(e => setLocError(e.message))
      .finally(() => setLocating(false));
  };
  const saveManual = () =>
    update({
      city: city.trim(),
      country: country.trim(),
      countryCode: '',
      lat: null,
      lng: null,
      locationSource: 'manual',
    });

  const source =
    settings.locationSource === 'gps'
      ? tr('From your device location')
      : settings.locationSource === 'manual'
      ? tr('Entered manually')
      : tr('Default — location not set yet');
  const autoAsr = defaultHanafi(settings.countryCode)
    ? tr('Hanafi')
    : tr('Standard');

  return (
    <View style={styles.screen}>
      <ScreenHeader title={tr('Settings')} />
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        <Text style={styles.section}>{tr('App language')}</Text>
        <View style={styles.card}>
          <View style={styles.chips}>
            {LANGUAGES.map(l => {
              const on = getLanguage() === l.code;
              return (
                <Pressable
                  key={l.code}
                  accessibilityRole="button"
                  accessibilityState={{ selected: on }}
                  onPress={() => update({ language: l.code })}
                  style={[styles.chip, on && styles.chipOn]}
                >
                  <Text style={[styles.chipText, on && styles.chipTextOn]}>
                    {l.name}
                  </Text>
                </Pressable>
              );
            })}
          </View>
          <Text style={styles.rowSub}>
            {tr(
              'Changes the app text only. The Quran, duas and hadith stay as they are.',
            )}
          </Text>
        </View>

        <Text style={styles.section}>{tr('Location')}</Text>
        <View style={styles.card}>
          <View style={styles.current}>
            <MapPin size={20} color={colors.green} />
            <View style={styles.flex}>
              <Text style={styles.rowTitle}>
                {tr(settings.city)}
                {settings.country ? `, ${settings.country}` : ''}
              </Text>
              <Text style={styles.rowSub}>{source}</Text>
            </View>
          </View>
          <Pressable style={styles.gpsBtn} onPress={useGps} disabled={locating}>
            {locating ? (
              <ActivityIndicator color={colors.white} />
            ) : (
              <>
                <LocateFixed size={18} color={colors.white} />
                <Text style={styles.btnText}>
                  {tr('Use my current location')}
                </Text>
              </>
            )}
          </Pressable>
          {locError && <Text style={styles.error}>{locError}</Text>}

          <Text style={styles.or}>{tr('or enter a city')}</Text>
          <TextInput
            style={styles.input}
            placeholder={tr('City (e.g. London)')}
            placeholderTextColor={colors.muted}
            value={city}
            onChangeText={setCity}
          />
          <TextInput
            style={styles.input}
            placeholder={tr('Country (e.g. United Kingdom)')}
            placeholderTextColor={colors.muted}
            value={country}
            onChangeText={setCountry}
          />
          <Pressable
            disabled={!city.trim() || !country.trim()}
            style={[
              styles.save,
              (!city.trim() || !country.trim()) && styles.disabled,
            ]}
            onPress={saveManual}
          >
            <Check size={16} color={colors.white} />
            <Text style={styles.btnText}>{tr('Save city')}</Text>
          </Pressable>
        </View>

        <Text style={styles.section}>{tr('Asr time')}</Text>
        <View style={styles.card}>
          <View style={styles.segment}>
            {ASR.map(a => (
              <Pressable
                key={a.key}
                onPress={() => update({ asr: a.key })}
                style={[styles.segItem, settings.asr === a.key && styles.segOn]}
              >
                <Text
                  style={[
                    styles.segText,
                    settings.asr === a.key && styles.segTextOn,
                  ]}
                >
                  {tr(a.label)}
                </Text>
              </Pressable>
            ))}
          </View>
          <Text style={styles.rowSub}>
            {tr(
              "Auto uses {method} for your country. Hanafi is common in Pakistan, India, Bangladesh and Turkey; Standard (Shafi'i, Maliki, Hanbali) elsewhere. The Fajr/Isha calculation method is chosen automatically for your location.",
              { method: autoAsr },
            )}
          </Text>
        </View>

        <Text style={styles.section}>{tr('Notifications')}</Text>
        <View style={styles.card}>
          {notif && !notif.allowed && (
            <View style={styles.notice}>
              <BellOff size={18} color={colors.danger} />
              <Text style={[styles.rowSub, styles.flex]}>
                {tr('Notifications are turned off for Noor ul Quran.')}
              </Text>
              <Pressable style={styles.smallBtn} onPress={allowNotifications}>
                <Text style={styles.btnText}>{tr('Allow')}</Text>
              </Pressable>
            </View>
          )}
          <View style={styles.switchRow}>
            <View style={styles.flex}>
              <Text style={styles.rowTitle}>{tr('Prayer time alerts')}</Text>
              <Text style={styles.rowSub}>
                {tr('When each prayer starts in {city}', {
                  city: tr(settings.city),
                })}
              </Text>
            </View>
            <Switch
              value={anyPrayer}
              onValueChange={setAllPrayers}
              trackColor={{ true: colors.sage, false: colors.border }}
            />
          </View>
          {anyPrayer && (
            <View style={styles.chips}>
              {ALERT_PRAYERS.map(p => {
                const on = settings.prayerAlerts[p];
                return (
                  <Pressable
                    key={p}
                    onPress={() =>
                      update({
                        prayerAlerts: { ...settings.prayerAlerts, [p]: !on },
                      })
                    }
                    style={[styles.chip, on && styles.chipOn]}
                  >
                    <Text style={[styles.chipText, on && styles.chipTextOn]}>
                      {tr(p)}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          )}
          <View style={styles.divider} />
          <View style={styles.switchRow}>
            <View style={styles.flex}>
              <Text style={styles.rowTitle}>{tr('Ayah of the Day')}</Text>
              <Text style={styles.rowSub}>
                {tr('A verse every day with your selected translations')}
              </Text>
            </View>
            <Switch
              value={settings.ayahAlert}
              onValueChange={v => update({ ayahAlert: v })}
              trackColor={{ true: colors.sage, false: colors.border }}
            />
          </View>
          {settings.ayahAlert && (
            <View style={styles.chips}>
              {AYAH_TIMES.map(t => {
                const on = settings.ayahTime === t;
                return (
                  <Pressable
                    key={t}
                    onPress={() => update({ ayahTime: t })}
                    style={[styles.chip, on && styles.chipOn]}
                  >
                    <Text style={[styles.chipText, on && styles.chipTextOn]}>
                      {to12h(t)}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          )}
          {notif?.allowed && !notif.exactAlarms && anyPrayer && (
            <Pressable onPress={openExactAlarmSettings}>
              <Text style={styles.hint}>
                {tr(
                  'Prayer alerts may arrive up to an hour late. Tap to allow alarms & reminders for on-time alerts.',
                )}
              </Text>
            </Pressable>
          )}
          {notif?.allowed && (
            <Pressable style={styles.testBtn} onPress={test}>
              <Bell size={16} color={colors.green} />
              <Text style={styles.testText}>
                {testSent
                  ? tr('Sent — check your notifications')
                  : tr('Send a test notification')}
              </Text>
            </Pressable>
          )}
        </View>

        <Text style={styles.section}>
          {tr('Translation of the Quran, duas and hadith')}
        </Text>
        <View style={styles.card}>
          <View style={styles.switchRow}>
            <View style={styles.flex}>
              <Text style={styles.rowTitle}>English</Text>
              <Text style={styles.rowSub}>
                Sahih International · Muhsin Khan (Hadith)
              </Text>
            </View>
            <Switch
              value={settings.showEnglish}
              onValueChange={v => update({ showEnglish: v })}
              trackColor={{ true: colors.sage, false: colors.border }}
            />
          </View>
          <View style={styles.divider} />
          <View style={styles.switchRow}>
            <View style={styles.flex}>
              <Text style={styles.rowTitle}>اردو · Urdu</Text>
              <Text style={styles.rowSub}>Fateh Muhammad Jalandhry</Text>
            </View>
            <Switch
              value={settings.showUrdu}
              onValueChange={v => update({ showUrdu: v })}
              trackColor={{ true: colors.sage, false: colors.border }}
            />
          </View>
        </View>

        <View style={styles.about}>
          <Image
            source={require('../../assets/images/app-icon.png')}
            style={styles.icon}
          />
          <Text style={styles.appName}>Noor ul Quran</Text>
          <Text style={styles.appTag}>{tr('Read · Listen · Reflect')}</Text>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.cream },
  content: { padding: 16, paddingBottom: 120, gap: 10 },
  flex: { flex: 1 },
  section: {
    fontSize: 14,
    fontWeight: '800',
    color: colors.muted,
    marginTop: 6,
  },
  card: {
    backgroundColor: colors.card,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 14,
    gap: 10,
  },
  current: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  gpsBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: colors.green,
    borderRadius: radius.sm,
    paddingVertical: 12,
    minHeight: 44,
  },
  error: { color: colors.danger, fontSize: 12 },
  or: { textAlign: 'center', color: colors.muted, fontSize: 12 },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.sm,
    padding: 10,
    color: colors.text,
    backgroundColor: colors.cream,
  },
  save: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: colors.sage,
    borderRadius: radius.sm,
    paddingVertical: 11,
  },
  disabled: { opacity: 0.4 },
  btnText: { color: colors.white, fontWeight: '700' },
  segment: {
    flexDirection: 'row',
    backgroundColor: colors.cream,
    borderRadius: radius.sm,
    padding: 3,
  },
  segItem: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 8,
    borderRadius: 8,
  },
  segOn: { backgroundColor: colors.green },
  segText: { fontWeight: '700', color: colors.text },
  segTextOn: { color: colors.white },
  switchRow: { flexDirection: 'row', alignItems: 'center' },
  rowTitle: { fontSize: 16, fontWeight: '700', color: colors.text },
  rowSub: { fontSize: 12, color: colors.muted, marginTop: 2, lineHeight: 17 },
  divider: { height: 1, backgroundColor: colors.border },
  notice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.cream,
    borderRadius: radius.sm,
    padding: 10,
  },
  smallBtn: {
    backgroundColor: colors.green,
    borderRadius: radius.sm,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.cream,
  },
  chipOn: { backgroundColor: colors.green, borderColor: colors.green },
  chipText: { fontSize: 13, fontWeight: '700', color: colors.text },
  chipTextOn: { color: colors.white },
  hint: { fontSize: 12, color: colors.gold, fontWeight: '600', lineHeight: 17 },
  testBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 8,
  },
  testText: { color: colors.green, fontWeight: '700' },
  about: { alignItems: 'center', marginTop: 16, gap: 4 },
  icon: { width: 84, height: 84, borderRadius: 20, marginBottom: 6 },
  appName: { fontSize: 20, fontWeight: '800', color: colors.green },
  appTag: { color: colors.gold, fontWeight: '600' },
});
