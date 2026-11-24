import { Capacitor } from '@capacitor/core'
import { LocalNotifications } from '@capacitor/local-notifications'
import type { Task } from '../types'

/**
 * Reminders must actually ring on Android. On a device the Capacitor
 * LocalNotifications plugin schedules real OS alarms (they fire with the app
 * closed and survive a reboot); in a browser we fall back to the web
 * Notification API, which only fires while a tab is open.
 */

export const isNative = () => Capacitor.isNativePlatform()

/** LocalNotifications needs a stable 32-bit int id per reminder. */
function numericId(key: string): number {
  let hash = 0
  for (let i = 0; i < key.length; i += 1) {
    hash = (hash * 31 + key.charCodeAt(i)) | 0
  }
  return Math.abs(hash) % 2_000_000_000 + 1
}

export type PermissionState = 'granted' | 'denied' | 'unsupported'

export async function ensureNotificationPermission(): Promise<PermissionState> {
  if (isNative()) {
    try {
      let status = await LocalNotifications.checkPermissions()
      if (status.display !== 'granted') status = await LocalNotifications.requestPermissions()
      return status.display === 'granted' ? 'granted' : 'denied'
    } catch {
      return 'denied'
    }
  }
  if (typeof Notification === 'undefined') return 'unsupported'
  if (Notification.permission === 'granted') return 'granted'
  try {
    return (await Notification.requestPermission()) === 'granted' ? 'granted' : 'denied'
  } catch {
    return 'denied'
  }
}

export function notificationPermission(): PermissionState {
  if (isNative()) return 'granted'
  if (typeof Notification === 'undefined') return 'unsupported'
  return Notification.permission === 'granted'
    ? 'granted'
    : Notification.permission === 'denied'
      ? 'denied'
      : 'unsupported'
}

/** Shows a notification right now (used when a reminder comes due in-app). */
export async function fireNotification(title: string, body: string): Promise<boolean> {
  if (isNative()) {
    try {
      await ensureNotificationPermission()
      await LocalNotifications.schedule({
        notifications: [
          {
            id: numericId(`${title}-${Date.now()}`),
            title,
            body,
            smallIcon: 'ic_stat_sakura',
            iconColor: '#d98fa4',
          },
        ],
      })
      return true
    } catch {
      return false
    }
  }
  if (typeof window === 'undefined' || typeof Notification === 'undefined') return false
  if (Notification.permission !== 'granted') return false
  try {
    const n = new Notification(title, { body, tag: `sakura-${Date.now()}` })
    n.onclick = () => {
      window.focus()
      n.close()
    }
    return true
  } catch {
    return false
  }
}

/**
 * Mirrors the whole reminder set to the OS. Called whenever tasks change, so
 * edited and deleted reminders are cancelled and new ones are armed without
 * ever leaving a duplicate alarm behind.
 */
export async function syncReminderSchedule(tasks: Task[]): Promise<void> {
  if (!isNative()) return
  try {
    const pending = await LocalNotifications.getPending()
    if (pending.notifications.length > 0) {
      await LocalNotifications.cancel({
        notifications: pending.notifications.map((n) => ({ id: n.id })),
      })
    }

    const now = Date.now()
    const notifications = tasks
      .filter((t) => !t.completed)
      .flatMap((task) =>
        task.reminders
          .filter((r) => r.enabled && !r.firedAt && new Date(r.at).getTime() > now)
          .map((r) => ({
            id: numericId(r.id),
            title: `Sakura Garden — ${task.title}`,
            body: task.deadline
              ? `Deadline: ${new Date(task.deadline).toLocaleString()}`
              : 'A gentle nudge from your garden.',
            at: new Date(r.at),
            smallIcon: 'ic_stat_sakura',
            iconColor: '#d98fa4',
          })),
      )

    if (notifications.length === 0) return
    await ensureNotificationPermission()
    await LocalNotifications.schedule({ notifications })
  } catch {
    /* keeping the in-app reminder scheduler running is enough */
  }
}

/** Opens the OS settings the user needs for exact alarms on Android 12+. */
export async function exactAlarmStatus(): Promise<boolean> {
  if (!isNative()) return true
  try {
    const { exact_alarm } = await LocalNotifications.checkExactNotificationSetting()
    return exact_alarm === 'granted'
  } catch {
    return true
  }
}
