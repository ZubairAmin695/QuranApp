/**
 * Local notifications: an alert at each prayer time for the user's location
 * and a daily "Ayah of the Day". Everything is scheduled on the device for the
 * next few days and rescheduled whenever the app opens or settings change.
 */
import { Alert, Platform } from 'react-native';
import notifee, {
  AlarmType,
  AndroidImportance,
  AndroidNotificationSetting,
  AndroidStyle,
  AuthorizationStatus,
  Notification,
  TriggerType,
} from 'react-native-notify-kit';
import { isRtl, tr } from './i18n';
import { ayahDay, fetchAyahOfDay, fetchPrayerTimes, PrayerDay } from './api';
import type { AlertPrayer, Settings } from './settings';
import { colors } from './theme';
import { to12h, zonedTime } from './time';
import { placeFromSettings } from './usePrayerTimes';

/** iOS keeps at most 64 pending notifications: 5 prayers + 1 ayah per day. */
const DAYS = 7;
export const ALERT_PRAYERS: AlertPrayer[] = [
  'Fajr',
  'Dhuhr',
  'Asr',
  'Maghrib',
  'Isha',
];
const ARABIC_NAME: Record<AlertPrayer, string> = {
  Fajr: 'الفجر',
  Dhuhr: 'الظهر',
  Asr: 'العصر',
  Maghrib: 'المغرب',
  Isha: 'العشاء',
};

const PRAYER_CHANNEL = 'prayer-times';
const AYAH_CHANNEL = 'ayah-of-the-day';

export type OpenTarget =
  | { type: 'prayer' }
  | { type: 'ayah'; surah: number; ayah: number; title: string };

export type NotificationStatus = {
  /** user allowed notifications */
  allowed: boolean;
  /** the system prompt can still be shown (never asked yet) */
  canAsk: boolean;
  /** Android: exact alarms allowed (otherwise alerts may be a few minutes late) */
  exactAlarms: boolean;
};

export async function getNotificationStatus(): Promise<NotificationStatus> {
  const s = await notifee.getNotificationSettings();
  return {
    allowed: s.authorizationStatus >= AuthorizationStatus.AUTHORIZED,
    canAsk: s.authorizationStatus === AuthorizationStatus.NOT_DETERMINED,
    exactAlarms:
      Platform.OS !== 'android' ||
      s.android.alarm === AndroidNotificationSetting.ENABLED,
  };
}

/** Show the system prompt (or, once denied, the app's notification settings). */
export async function requestNotifications(): Promise<boolean> {
  const before = await notifee.getNotificationSettings();
  if (before.authorizationStatus >= AuthorizationStatus.AUTHORIZED) {
    return true;
  }
  const after = await notifee.requestPermission();
  if (after.authorizationStatus >= AuthorizationStatus.AUTHORIZED) {
    return true;
  }
  if (before.authorizationStatus === AuthorizationStatus.DENIED) {
    await notifee.openNotificationSettings();
  }
  return false;
}

export const openExactAlarmSettings = () =>
  notifee.openAlarmPermissionSettings();

/**
 * Android 12+: without "Alarms & reminders" access, alerts are batched and
 * can arrive up to an hour late, so explain and offer the setting.
 */
export function askExactAlarms() {
  Alert.alert(
    tr('On-time prayer alerts'),
    tr(
      'To be notified exactly when each prayer time begins, allow Noor ul Quran to set alarms & reminders.',
    ),
    [
      { text: tr('Not now'), style: 'cancel' },
      { text: tr('Allow'), onPress: () => openExactAlarmSettings() },
    ],
  );
}

let asking = false;
/** First launch: ask for notification permission once. */
export async function askNotificationsOnce(
  update: (patch: Partial<Settings>) => void,
) {
  if (asking) {
    return;
  }
  asking = true;
  try {
    await notifee.requestPermission();
    const status = await getNotificationStatus();
    if (status.allowed && !status.exactAlarms) {
      askExactAlarms();
    }
  } catch {
    // ignore: the user can enable notifications from Settings
  } finally {
    update({ notifyAsked: true });
    asking = false;
  }
}

async function ensureChannels() {
  if (Platform.OS !== 'android') {
    return;
  }
  await notifee.createChannel({
    id: PRAYER_CHANNEL,
    name: tr('Prayer times'),
    description: tr('An alert when each prayer time begins'),
    importance: AndroidImportance.HIGH,
    sound: 'default',
    vibration: true,
  });
  await notifee.createChannel({
    id: AYAH_CHANNEL,
    name: tr('Ayah of the Day'),
    description: tr('A verse of the Quran every day'),
    importance: AndroidImportance.DEFAULT,
    sound: 'default',
  });
}

const at = (base: Date, hhmm: string) => {
  const [h, m] = hhmm.split(':').map(Number);
  return new Date(base.getFullYear(), base.getMonth(), base.getDate(), h, m);
};
const dateKey = (d: Date) =>
  `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(
    d.getDate(),
  ).padStart(2, '0')}`;

type Planned = { id: string; timestamp: number; notification: Notification };

function prayerNotification(
  prayer: AlertPrayer,
  time: string,
  place: string,
): Notification {
  const text = tr("It's time for {prayer} in {place}", {
    prayer: tr(prayer),
    place: tr(place),
  });
  return {
    // Arabic last: mixed-direction text in the middle of a line reorders
    title: `${tr('{prayer} prayer', { prayer: tr(prayer) })} · ${to12h(time)}`,
    body: isRtl() ? text : `${text} · ${ARABIC_NAME[prayer]}`,
    data: { type: 'prayer' },
    android: {
      channelId: PRAYER_CHANNEL,
      smallIcon: 'ic_notification',
      color: colors.green,
      pressAction: { id: 'default' },
    },
    ios: { sound: 'default' },
  };
}

async function planPrayers(s: Settings, days: Date[]): Promise<Planned[]> {
  const enabled = ALERT_PRAYERS.filter(p => s.prayerAlerts[p]);
  if (!enabled.length) {
    return [];
  }
  const place = placeFromSettings(s);
  const now = Date.now();
  const results: PrayerDay[] = await Promise.all(
    days.map(d => fetchPrayerTimes(place, d)),
  );
  return results.flatMap((day, i) =>
    enabled.flatMap(p => {
      const time = day.timings[p];
      const timestamp = zonedTime(days[i], time, day.timezone);
      return timestamp > now + 30_000
        ? [
            {
              id: `prayer-${dateKey(days[i])}-${p}`,
              timestamp,
              notification: prayerNotification(p, time, s.city),
            },
          ]
        : [];
    }),
  );
}

async function ayahNotification(
  s: Settings,
  timestamp: number,
): Promise<Notification> {
  const a = await fetchAyahOfDay(ayahDay(timestamp));
  const parts = [
    a.arabic,
    s.showEnglish ? a.english : '',
    s.showUrdu ? a.urdu : '',
  ].filter(Boolean);
  const body = parts.join('\n\n');
  // Android renders notification text as HTML: newlines need <br>.
  const escape = (t: string) =>
    t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const androidText = parts.map(escape).join('<br><br>');
  return {
    title: `${tr('Ayah of the Day')} · ${a.surahName} ${a.surah}:${a.ayah}`,
    body,
    data: {
      type: 'ayah',
      surah: String(a.surah),
      ayah: String(a.ayah),
      title: a.surahName,
    },
    android: {
      channelId: AYAH_CHANNEL,
      smallIcon: 'ic_notification',
      color: colors.green,
      style: { type: AndroidStyle.BIGTEXT, text: androidText },
      pressAction: { id: 'default' },
    },
    ios: { sound: 'default' },
  };
}

async function planAyahs(s: Settings, days: Date[]): Promise<Planned[]> {
  if (!s.ayahAlert) {
    return [];
  }
  const now = Date.now();
  const times = days
    .map(d => ({ d, timestamp: at(d, s.ayahTime).getTime() }))
    .filter(t => t.timestamp > now + 30_000);
  return Promise.all(
    times.map(async ({ d, timestamp }) => ({
      id: `ayah-${dateKey(d)}`,
      timestamp,
      notification: await ayahNotification(s, timestamp),
    })),
  );
}

async function schedule(s: Settings) {
  const status = await notifee.getNotificationSettings();
  if (status.authorizationStatus < AuthorizationStatus.AUTHORIZED) {
    return;
  }
  await ensureChannels();
  const today = new Date();
  const days = Array.from(
    { length: DAYS },
    (_, i) =>
      new Date(today.getFullYear(), today.getMonth(), today.getDate() + i),
  );

  // Plan first; if a kind can't be loaded (offline, nothing cached), keep the
  // alerts of that kind that are already scheduled instead of dropping them.
  const [prayers, ayahs] = await Promise.allSettled([
    planPrayers(s, days),
    planAyahs(s, days),
  ]);
  const planned: Planned[] = [];
  const keepKinds: string[] = [];
  for (const [kind, r] of [
    ['prayer', prayers],
    ['ayah', ayahs],
  ] as const) {
    if (r.status === 'fulfilled') {
      planned.push(...r.value);
    } else {
      keepKinds.push(kind);
    }
  }

  const wanted = new Set(planned.map(p => p.id));
  const existing = await notifee.getTriggerNotificationIds();
  const stale = existing.filter(
    id => !wanted.has(id) && !keepKinds.some(k => id.startsWith(`${k}-`)),
  );
  if (stale.length) {
    await notifee.cancelTriggerNotifications(stale);
  }
  for (const p of planned) {
    await notifee.createTriggerNotification(
      { ...p.notification, id: p.id },
      {
        type: TriggerType.TIMESTAMP,
        timestamp: p.timestamp,
        // exact when allowed; the library falls back to an inexact alarm
        alarmManager: { type: AlarmType.SET_EXACT_AND_ALLOW_WHILE_IDLE },
      },
    );
  }
}

let queue: Promise<void> = Promise.resolve();
/** (Re)schedule all alerts for the coming days. Calls run one at a time. */
export function rescheduleNotifications(s: Settings): Promise<void> {
  queue = queue
    .then(() => schedule(s))
    .catch(e => console.warn('Scheduling notifications failed:', e));
  return queue;
}

/** Show today's ayah right away, so the user can see what alerts look like. */
export async function sendTestNotification(s: Settings) {
  await ensureChannels();
  const n = await ayahNotification(s, Date.now());
  await notifee.displayNotification({ ...n, id: 'ayah-test' });
}

/** Where to go when a notification is tapped. */
export function targetOf(n?: Notification): OpenTarget | null {
  const d = n?.data;
  if (d?.type === 'prayer') {
    return { type: 'prayer' };
  }
  if (d?.type === 'ayah') {
    return {
      type: 'ayah',
      surah: Number(d.surah),
      ayah: Number(d.ayah),
      title: String(d.title),
    };
  }
  return null;
}

/* Taps that arrive before the navigator is ready (cold start, background). */
let pendingOpen: OpenTarget | null = null;
let lastOpened = { id: '', at: 0 };

/**
 * Remember a tapped notification. The same tap can be reported twice (press
 * event and getInitialNotification), so repeats within a few seconds are
 * ignored.
 */
export function notePressed(n?: Notification) {
  const target = targetOf(n);
  if (!target) {
    return;
  }
  const id = n?.id ?? '';
  const now = Date.now();
  if (id && id === lastOpened.id && now - lastOpened.at < 5000) {
    return;
  }
  lastOpened = { id, at: now };
  pendingOpen = target;
}

export function takePendingOpen(): OpenTarget | null {
  const t = pendingOpen;
  pendingOpen = null;
  return t;
}
