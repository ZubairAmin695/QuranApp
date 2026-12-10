import { useEffect, useMemo } from 'react';
import { AppState } from 'react-native';
import type { NavigationContainerRefWithCurrent } from '@react-navigation/native';
import notifee, { EventType } from 'react-native-notify-kit';
import type { RootStackParamList } from '../navigation';
import {
  askNotificationsOnce,
  notePressed,
  OpenTarget,
  rescheduleNotifications,
  takePendingOpen,
} from '../notifications';
import { useSettings } from '../settings';

type Props = {
  navRef: NavigationContainerRefWithCurrent<RootStackParamList>;
  /** bumps when the navigator becomes ready */
  navReady: boolean;
};

function open(navRef: Props['navRef'], t: OpenTarget) {
  if (t.type === 'prayer') {
    navRef.navigate('Tabs', { screen: 'Prayers' });
  } else {
    navRef.navigate('Reader', { surah: t.surah, title: t.title, ayah: t.ayah });
  }
}

/**
 * Keeps prayer-time and daily-ayah notifications scheduled for the current
 * settings, and opens the right screen when one is tapped.
 */
export default function NotificationManager({ navRef, navReady }: Props) {
  const { settings: s, update, ready } = useSettings();

  // Ask once on first launch, right after the location prompt has finished.
  useEffect(() => {
    if (ready && !s.notifyAsked && s.locationSource !== 'default') {
      askNotificationsOnce(update);
    }
  }, [ready, s.notifyAsked, s.locationSource, update]);

  // Everything the scheduled alerts depend on.
  const key = useMemo(
    () =>
      JSON.stringify([
        s.language,
        s.city,
        s.country,
        s.countryCode,
        s.lat,
        s.lng,
        s.asr,
        s.prayerAlerts,
        s.ayahAlert,
        s.ayahTime,
        s.showEnglish,
        s.showUrdu,
        s.notifyAsked,
      ]),
    [s],
  );
  useEffect(() => {
    if (!ready) {
      return;
    }
    rescheduleNotifications(s);
    // Top up the coming days each time the app comes back to the foreground.
    const sub = AppState.addEventListener('change', state => {
      if (state === 'active') {
        rescheduleNotifications(s);
      }
    });
    return () => sub.remove();
    // `key` captures the fields of `s` that matter
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, key]);

  // Taps: while open, from the background, and on a cold start.
  useEffect(() => {
    if (!navReady) {
      return;
    }
    const flush = () => {
      const t = takePendingOpen();
      if (t) {
        open(navRef, t);
      }
    };
    const checkInitial = () =>
      notifee.getInitialNotification().then(initial => {
        notePressed(initial?.notification);
        flush();
      });
    checkInitial();
    const unsubscribe = notifee.onForegroundEvent(({ type, detail }) => {
      if (type === EventType.PRESS) {
        notePressed(detail.notification);
        flush();
      }
    });
    const sub = AppState.addEventListener('change', state => {
      if (state === 'active') {
        checkInitial();
      }
    });
    return () => {
      unsubscribe();
      sub.remove();
    };
  }, [navReady, navRef]);

  return null;
}
