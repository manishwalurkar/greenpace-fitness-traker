/**
 * Local daily reminder helper using the Web Notifications API.
 * Gracefully degrades when notifications are unsupported or blocked (e.g., sandboxed iframe).
 * In Expo/React Native, replace with `expo-notifications` scheduled local triggers.
 */

export type NotificationPermissionState = 'granted' | 'denied' | 'default' | 'unsupported';

export function getNotificationPermission(): NotificationPermissionState {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  return Notification.permission;
}

export async function requestNotificationPermission(): Promise<NotificationPermissionState> {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  try {
    return await Notification.requestPermission();
  } catch {
    return 'denied';
  }
}

export function showLocalReminder(title: string, body: string): boolean {
  if (getNotificationPermission() !== 'granted') return false;
  try {
    new Notification(title, { body });
    return true;
  } catch {
    return false;
  }
}

/** Returns a friendly string describing when the next daily reminder fires. */
export function getNextReminderLabel(timeHHMM: string): string {
  const [hStr, mStr] = timeHHMM.split(':');
  const h = Number(hStr) || 0;
  const m = Number(mStr) || 0;
  const now = new Date();
  const candidate = new Date();
  candidate.setHours(h, m, 0, 0);

  const isTomorrow = candidate <= now;
  const formattedTime = candidate.toLocaleTimeString(undefined, {
    hour: 'numeric',
    minute: '2-digit',
  });
  return isTomorrow ? `Tomorrow at ${formattedTime}` : `Today at ${formattedTime}`;
}
