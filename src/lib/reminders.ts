import { Capacitor } from '@capacitor/core';
import { LocalNotifications } from '@capacitor/local-notifications';

export const DAILY_REMINDER_ID = 1001;

export interface ReminderSyncResult {
  enabled: boolean;
  permission: 'granted' | 'denied' | 'unsupported';
  native: boolean;
}

export function parseReminderTime(timeStr?: string): { hour: number; minute: number } {
  if (!timeStr || !/^\d{1,2}:\d{2}$/.test(timeStr)) {
    return { hour: 20, minute: 0 };
  }
  const [hStr, mStr] = timeStr.split(':');
  const hour = Math.min(23, Math.max(0, Number(hStr)));
  const minute = Math.min(59, Math.max(0, Number(mStr)));
  if (Number.isNaN(hour) || Number.isNaN(minute)) {
    return { hour: 20, minute: 0 };
  }
  return { hour, minute };
}

export async function syncDailyReminder(
  enabled: boolean,
  timeStr: string = '20:00'
): Promise<ReminderSyncResult> {
  const { hour, minute } = parseReminderTime(timeStr);

  if (Capacitor.isNativePlatform()) {
    try {
      await LocalNotifications.cancel({ notifications: [{ id: DAILY_REMINDER_ID }] }).catch(() => undefined);
      if (!enabled) {
        return { enabled: false, permission: 'granted', native: true };
      }

      let status = await LocalNotifications.checkPermissions();
      if (status.display !== 'granted') {
        status = await LocalNotifications.requestPermissions();
      }
      if (status.display !== 'granted') {
        return { enabled: false, permission: 'denied', native: true };
      }

      await LocalNotifications.schedule({
        notifications: [
          {
            id: DAILY_REMINDER_ID,
            title: 'PauseGrid',
            body: 'Time for a calm daily puzzle.',
            schedule: {
              on: { hour, minute },
              repeats: true,
              allowWhileIdle: true,
            },
            sound: undefined,
          },
        ],
      });

      return { enabled: true, permission: 'granted', native: true };
    } catch {
      return { enabled: false, permission: 'unsupported', native: true };
    }
  }

  // Browser fallback using Web Notification API
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return { enabled: enabled, permission: 'unsupported', native: false };
  }

  if (!enabled) {
    return { enabled: false, permission: Notification.permission === 'granted' ? 'granted' : 'denied', native: false };
  }

  try {
    const permission =
      Notification.permission === 'granted' ? 'granted' : await Notification.requestPermission();
    return {
      enabled: permission === 'granted',
      permission: permission === 'granted' ? 'granted' : 'denied',
      native: false,
    };
  } catch {
    return { enabled: false, permission: 'unsupported', native: false };
  }
}
