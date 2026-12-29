import * as Notifications from 'expo-notifications';

import type { Lang } from '../domain/types';
import { stockAlertFor, type StockAlert } from '../domain/stock';
import { getMedication } from '../db/db';
import { t } from '../i18n/strings';

/**
 * Sends the "order more" reminder right after a dose spends the stock.
 *
 * This is a local notification, not a scheduled reminder: it fires the moment
 * the dose is recorded, from a screen tap or from the notification button
 * alike. A refused permission throws inside expo-notifications, so the call is
 * wrapped: recording the dose matters more than the reminder.
 */
export async function notifyStockChange(args: {
  medicationId: string;
  stockBefore: number | null;
  stockAfter: number | null;
  lang: Lang;
}): Promise<StockAlert | null> {
  const { medicationId, stockBefore, stockAfter, lang } = args;
  if (stockBefore === null || stockAfter === null) return null;

  let med;
  try {
    med = await getMedication(medicationId);
  } catch {
    return null;
  }
  if (!med) return null;

  const alert = stockAlertFor({ before: stockBefore, after: stockAfter, refillAt: med.refillAt });
  if (!alert) return null;

  const title =
    alert === 'empty' ? t(lang, 'stockEmptyTitle', { med: med.name }) : t(lang, 'refillTitle');
  const body =
    alert === 'empty'
      ? t(lang, 'stockEmptyBody', { med: med.name })
      : t(lang, 'refillBody', { n: stockAfter, med: med.name });

  try {
    await Notifications.scheduleNotificationAsync({
      content: {
        title,
        body,
        sound: 'default',
        data: {
          kind: 'stock',
          level: alert,
          medicationId,
          personId: med.personId,
          left: stockAfter,
        },
      },
      trigger: null,
    });
  } catch {
    // No permission, or the platform refused: the dose is still recorded.
  }

  return alert;
}
