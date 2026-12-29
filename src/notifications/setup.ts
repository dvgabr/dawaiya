import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import { AndroidImportance, AndroidNotificationVisibility } from 'expo-notifications';

import type { Lang } from '../domain/types';
import { t } from '../i18n/strings';

export const DOSE_CHANNEL_ID = 'doses';
export const DOSE_CATEGORY_ID = 'dose-reminder';
export const ACTION_TAKEN = 'TAKEN';
export const ACTION_SNOOZE = 'SNOOZE';
export const ACTION_SKIP = 'SKIP';

let handlerInstalled = false;

export function installNotificationHandler(): void {
  if (handlerInstalled) return;
  handlerInstalled = true;
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
}

/**
 * Channel (Android), the Taken / Snooze / Skip category, and the permission
 * request. Safe to call more than once; call it again when the language
 * changes so the buttons read in the right language.
 */
export async function configureNotifications(lang: Lang): Promise<void> {
  installNotificationHandler();

  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync(DOSE_CHANNEL_ID, {
      name: t(lang, 'appName'),
      importance: AndroidImportance.HIGH,
      sound: 'default',
      vibrationPattern: [0, 250, 200, 250],
      lockscreenVisibility: AndroidNotificationVisibility.PUBLIC,
      bypassDnd: false,
    });
  }

  await Notifications.setNotificationCategoryAsync(DOSE_CATEGORY_ID, [
    {
      identifier: ACTION_TAKEN,
      buttonTitle: t(lang, 'taken'),
      options: { opensAppToForeground: Platform.OS === 'ios' },
    },
    {
      identifier: ACTION_SNOOZE,
      buttonTitle: t(lang, 'snooze'),
      options: { opensAppToForeground: Platform.OS === 'ios' },
    },
    {
      identifier: ACTION_SKIP,
      buttonTitle: t(lang, 'skip'),
      options: { opensAppToForeground: Platform.OS === 'ios', isDestructive: true },
    },
  ]);
}

export async function getPermissionStatus(): Promise<Notifications.NotificationPermissionsStatus> {
  return Notifications.getPermissionsAsync();
}

export async function requestPermission(): Promise<boolean> {
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return true;
  if (!current.canAskAgain) return false;
  const next = await Notifications.requestPermissionsAsync({
    ios: { allowAlert: true, allowSound: true, allowBadge: false },
  });
  return next.granted;
}

export function permissionLabelKey(
  status: Notifications.NotificationPermissionsStatus | null,
): 'notificationsAllowed' | 'notificationsDenied' | 'notificationsUndetermined' {
  if (!status) return 'notificationsUndetermined';
  if (status.granted) return 'notificationsAllowed';
  if (status.canAskAgain) return 'notificationsUndetermined';
  return 'notificationsDenied';
}
