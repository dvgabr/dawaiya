import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { AppState as RNAppState } from 'react-native';
import * as Notifications from 'expo-notifications';

import type {
  AppSettings,
  DoseLogEntry,
  DoseStatus,
  Lang,
  Medication,
  Occurrence,
  Person,
} from '../domain/types';
import { snoozeUntilFrom } from '../domain/schedule';
import { addDaysToKey, dateKeyOf } from '../domain/time';
import {
  DEFAULT_SETTINGS,
  clearDoseAction,
  deleteMedication,
  deletePerson,
  getSettings,
  listLogForRange,
  listMedications,
  listPeople,
  recordDoseAction,
  saveMedication,
  savePerson,
  saveSettings,
} from '../db/db';
import { applyDoseAction } from '../notifications/actions';
import {
  configureNotifications,
  getPermissionStatus,
  installNotificationHandler,
  requestPermission,
} from '../notifications/setup';
import {
  pendingNotificationCount,
  refreshScheduledNotifications,
} from '../notifications/scheduler';

interface AppContextValue {
  ready: boolean;
  settings: AppSettings;
  lang: Lang;
  rtl: boolean;
  people: Person[];
  meds: Medication[];
  log: DoseLogEntry[];
  now: Date;
  dayKey: string;
  permission: Notifications.NotificationPermissionsStatus | null;
  scheduledCount: number;
  sync: () => Promise<void>;
  updateSettings: (patch: Partial<AppSettings>) => Promise<void>;
  markDose: (occurrence: Occurrence, status: DoseStatus) => Promise<void>;
  undoDose: (occurrence: Occurrence) => Promise<void>;
  upsertPerson: (person: Person) => Promise<void>;
  removePerson: (personId: string) => Promise<void>;
  upsertMedication: (med: Medication) => Promise<void>;
  removeMedication: (medId: string) => Promise<void>;
  askPermission: () => Promise<boolean>;
  rebuildReminders: () => Promise<number>;
}

const AppContext = createContext<AppContextValue | null>(null);

export function useApp(): AppContextValue {
  const value = useContext(AppContext);
  if (!value) throw new Error('useApp must be used inside AppProvider');
  return value;
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [people, setPeople] = useState<Person[]>([]);
  const [meds, setMeds] = useState<Medication[]>([]);
  const [log, setLog] = useState<DoseLogEntry[]>([]);
  const [now, setNow] = useState(() => new Date());
  const [permission, setPermission] = useState<Notifications.NotificationPermissionsStatus | null>(
    null,
  );
  const [scheduledCount, setScheduledCount] = useState(0);

  const settingsRef = useRef(settings);

  useEffect(() => {
    settingsRef.current = settings;
  }, [settings]);

  const sync = useCallback(async (at: Date = new Date()) => {
    const today = dateKeyOf(at);
    const [entries, medsList] = await Promise.all([
      listLogForRange(addDaysToKey(today, -1), addDaysToKey(today, 1)),
      listMedications(),
    ]);
    setLog(entries);
    setMeds(medsList);
    setNow(at);
    try {
      const count = await refreshScheduledNotifications(settingsRef.current, at);
      setScheduledCount(count);
    } catch {
      setScheduledCount(0);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      installNotificationHandler();
      const stored = await getSettings();
      if (cancelled) return;
      settingsRef.current = stored;
      setSettings(stored);
      const peopleList = await listPeople();
      if (cancelled) return;
      setPeople(peopleList);
      await sync();
      if (cancelled) return;
      setReady(true);
      await configureNotifications(stored.lang);
      let current = await getPermissionStatus();
      if (!current.granted && current.canAskAgain) {
        await requestPermission();
        current = await getPermissionStatus();
      }
      if (!cancelled) setPermission(current);
      const last = await Notifications.getLastNotificationResponseAsync();
      const data = last?.notification.request.content.data as Record<string, unknown> | undefined;
      if (last && data) {
        const outcome = await applyDoseAction({
          actionIdentifier: last.actionIdentifier,
          data,
          settings: settingsRef.current,
        });
        if (outcome.handled) await sync();
      }
    })().catch(() => {
      if (!cancelled) setReady(true);
    });
    return () => {
      cancelled = true;
    };
  }, [sync]);

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 30_000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const subscription = Notifications.addNotificationResponseReceivedListener((response) => {
      const data = response.notification.request.content.data as Record<string, unknown> | undefined;
      void (async () => {
        const outcome = await applyDoseAction({
          actionIdentifier: response.actionIdentifier,
          data,
          settings: settingsRef.current,
        });
        if (outcome.handled) await sync();
      })();
    });
    return () => subscription.remove();
  }, [sync]);

  useEffect(() => {
    const subscription = RNAppState.addEventListener('change', (state) => {
      if (state === 'active') void sync();
    });
    return () => subscription.remove();
  }, [sync]);

  const updateSettings = useCallback(
    async (patch: Partial<AppSettings>) => {
      const next = { ...settingsRef.current, ...patch };
      settingsRef.current = next;
      setSettings(next);
      await saveSettings(next);
      await configureNotifications(next.lang);
      await sync();
    },
    [sync],
  );

  const markDose = useCallback(
    async (occurrence: Occurrence, status: DoseStatus) => {
      const at = new Date();
      const snoozeUntil =
        status === 'snoozed' ? snoozeUntilFrom(at, settingsRef.current.snoozeMinutes) : null;
      await recordDoseAction({ occurrence, status, source: 'app', now: at, snoozeUntil });
      await sync(at);
    },
    [sync],
  );

  const undoDose = useCallback(
    async (occurrence: Occurrence) => {
      await clearDoseAction(occurrence);
      await sync();
    },
    [sync],
  );

  const upsertPerson = useCallback(
    async (person: Person) => {
      await savePerson(person);
      setPeople(await listPeople());
      await sync();
    },
    [sync],
  );

  const removePerson = useCallback(
    async (personId: string) => {
      await deletePerson(personId);
      setPeople(await listPeople());
      await sync();
    },
    [sync],
  );

  const upsertMedication = useCallback(
    async (med: Medication) => {
      await saveMedication(med);
      setMeds(await listMedications());
      await sync();
    },
    [sync],
  );

  const removeMedication = useCallback(
    async (medId: string) => {
      await deleteMedication(medId);
      setMeds(await listMedications());
      await sync();
    },
    [sync],
  );

  const askPermission = useCallback(async () => {
    const granted = await requestPermission();
    setPermission(await getPermissionStatus());
    return granted;
  }, []);

  const rebuildReminders = useCallback(async () => {
    const count = await refreshScheduledNotifications(settingsRef.current);
    setScheduledCount(count);
    return count;
  }, []);

  useEffect(() => {
    void pendingNotificationCount()
      .then(setScheduledCount)
      .catch(() => undefined);
  }, []);

  const value = useMemo<AppContextValue>(
    () => ({
      ready,
      settings,
      lang: settings.lang,
      rtl: settings.lang === 'ar',
      people,
      meds,
      log,
      now,
      dayKey: dateKeyOf(now),
      permission,
      scheduledCount,
      sync,
      updateSettings,
      markDose,
      undoDose,
      upsertPerson,
      removePerson,
      upsertMedication,
      removeMedication,
      askPermission,
      rebuildReminders,
    }),
    [
      ready,
      settings,
      people,
      meds,
      log,
      now,
      permission,
      scheduledCount,
      sync,
      updateSettings,
      markDose,
      undoDose,
      upsertPerson,
      removePerson,
      upsertMedication,
      removeMedication,
      askPermission,
      rebuildReminders,
    ],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}
