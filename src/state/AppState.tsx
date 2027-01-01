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
  LabPhoto,
  LabTest,
  Lang,
  Medication,
  Occurrence,
  Person,
  Visit,
  VisitPhoto,
  VisitStatus,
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
import {
  addVisitPhoto,
  deleteVisit,
  deleteVisitPhoto,
  listVisits,
  saveVisit,
  setVisitStatus,
} from '../db/visits';
import {
  addLabPhoto,
  deleteLabPhoto,
  deleteLabTest,
  listLabTests,
  saveLabTest,
} from '../db/labs';
import { persistPhoto, removePhotoFile } from '../db/photos';
import {
  applyDoseAction,
  dismissNotificationsForOccurrence,
} from '../notifications/actions';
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
import { notifyStockChange } from '../notifications/stock';

interface AppContextValue {
  ready: boolean;
  settings: AppSettings;
  lang: Lang;
  rtl: boolean;
  people: Person[];
  meds: Medication[];
  visits: Visit[];
  labs: LabTest[];
  log: DoseLogEntry[];
  now: Date;
  dayKey: string;
  permission: Notifications.NotificationPermissionsStatus | null;
  scheduledCount: number;
  coverage: string | null;
  sync: () => Promise<void>;
  updateSettings: (patch: Partial<AppSettings>) => Promise<void>;
  markDose: (occurrence: Occurrence, status: DoseStatus) => Promise<void>;
  undoDose: (occurrence: Occurrence) => Promise<void>;
  upsertPerson: (person: Person) => Promise<void>;
  removePerson: (personId: string) => Promise<void>;
  upsertMedication: (med: Medication) => Promise<void>;
  removeMedication: (medId: string) => Promise<void>;
  upsertVisit: (visit: Visit) => Promise<void>;
  removeVisit: (visitId: string) => Promise<void>;
  changeVisitStatus: (visitId: string, status: VisitStatus) => Promise<void>;
  upsertLab: (test: LabTest) => Promise<void>;
  removeLab: (testId: string) => Promise<void>;
  addLabPhoto: (testId: string, sourceUri: string) => Promise<LabPhoto>;
  removeLabPhoto: (photoId: string, uri: string) => Promise<void>;
  addVisitPhoto: (visitId: string, sourceUri: string) => Promise<VisitPhoto>;
  removeVisitPhoto: (photoId: string, uri: string) => Promise<void>;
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
  const [visits, setVisits] = useState<Visit[]>([]);
  const [labs, setLabs] = useState<LabTest[]>([]);
  const [log, setLog] = useState<DoseLogEntry[]>([]);
  const [now, setNow] = useState(() => new Date());
  const [permission, setPermission] = useState<Notifications.NotificationPermissionsStatus | null>(
    null,
  );
  const [scheduledCount, setScheduledCount] = useState(0);
  const [coverage, setCoverage] = useState<string | null>(null);

  const settingsRef = useRef(settings);
  const syncSeq = useRef(0);
  // Notification responses and syncs share one queue: a foreground sync that
  // read the log just before a notification action wrote it must not rebuild
  // the reminder plan afterwards from the stale snapshot.
  const operationRef = useRef<Promise<unknown>>(Promise.resolve());
  const handledResponses = useRef<Set<string>>(new Set());

  useEffect(() => {
    settingsRef.current = settings;
  }, [settings]);

  const enqueue = useCallback(<T,>(task: () => Promise<T>): Promise<T> => {
    const run = operationRef.current.then(task, task);
    operationRef.current = run.then(
      () => undefined,
      () => undefined,
    );
    return run;
  }, []);

  const runSync = useCallback(async (at: Date = new Date()) => {
    const seq = ++syncSeq.current;
    const today = dateKeyOf(at);
    const [entries, medsList, visitList, labList] = await Promise.all([
      // 90 days back so the doctor report can cover three months.
      listLogForRange(addDaysToKey(today, -91), addDaysToKey(today, 1)),
      listMedications(),
      listVisits(),
      listLabTests(),
    ]);
    // A newer sync (e.g. one triggered after a photo is added) has already
    // published fresher data; never overwrite it with this older result.
    if (seq !== syncSeq.current) return;
    setLog(entries);
    setMeds(medsList);
    setVisits(visitList);
    setLabs(labList);
    setNow(at);
    try {
      const result = await refreshScheduledNotifications(settingsRef.current, at);
      setScheduledCount(result.scheduled);
      setCoverage(result.coverage ? result.coverage.toISOString() : null);
    } catch {
      setScheduledCount(0);
      setCoverage(null);
    }
  }, []);

  const sync = useCallback(
    (at?: Date) => enqueue(() => runSync(at)),
    [enqueue, runSync],
  );

  const handleNotificationResponse = useCallback(
    (response: Notifications.NotificationResponse) =>
      enqueue(async () => {
        const request = response.notification.request;
        // The same press reaches both the cold-start lookup and the live
        // listener; applying it once keeps the reminder plan consistent.
        const key = `${request.identifier}:${response.actionIdentifier}`;
        if (handledResponses.current.has(key)) return;
        handledResponses.current.add(key);
        try {
          const data = request.content.data as Record<string, unknown> | undefined;
          const outcome = await applyDoseAction({
            actionIdentifier: response.actionIdentifier,
            notificationId: request.identifier,
            data,
            settings: settingsRef.current,
          });
          if (outcome.handled) await runSync();
        } catch (error) {
          handledResponses.current.delete(key);
          throw error;
        }
      }),
    [enqueue, runSync],
  );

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
      if (last) {
        await handleNotificationResponse(last);
        // The press is spent: clearing it stops the next launch from applying
        // the same tap a second time.
        await Notifications.clearLastNotificationResponseAsync();
      }
    })().catch(() => {
      if (!cancelled) setReady(true);
    });
    return () => {
      cancelled = true;
    };
  }, [handleNotificationResponse, sync]);

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 30_000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!ready) return;
    const subscription = Notifications.addNotificationResponseReceivedListener((response) => {
      void handleNotificationResponse(response).catch(() => undefined);
    });
    return () => subscription.remove();
  }, [ready, handleNotificationResponse]);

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
      // A dose that has not arrived yet cannot be taken or skipped: doing that
      // would spend stock for a dose that never happened.
      if (new Date(occurrence.scheduledAt).getTime() > at.getTime() + 60_000) return;
      const snoozeUntil =
        status === 'snoozed' ? snoozeUntilFrom(at, settingsRef.current.snoozeMinutes) : null;
      const result = await recordDoseAction({ occurrence, status, source: 'app', now: at, snoozeUntil });
      // Marking a dose from the app must clear any reminder for it still in
      // the tray, or it stays behind looking unanswered.
      await dismissNotificationsForOccurrence(occurrence);
      if (status === 'taken') {
        await notifyStockChange({
          medicationId: occurrence.medicationId,
          stockBefore: result.stockBefore,
          stockAfter: result.stockAfter,
          lang: settingsRef.current.lang,
        });
      }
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

  const upsertVisit = useCallback(
    async (visit: Visit) => {
      await saveVisit(visit);
      await sync();
    },
    [sync],
  );

  const removeVisit = useCallback(
    async (visitId: string) => {
      const existing = visits.find((visit) => visit.id === visitId);
      await deleteVisit(visitId);
      if (existing) {
        await Promise.all(existing.photos.map((photo) => removePhotoFile(photo.uri)));
      }
      await sync();
    },
    [visits, sync],
  );

  const changeVisitStatus = useCallback(
    async (visitId: string, status: VisitStatus) => {
      await setVisitStatus(visitId, status);
      await sync();
    },
    [sync],
  );

  const upsertLab = useCallback(
    async (test: LabTest) => {
      await saveLabTest(test);
      await sync();
    },
    [sync],
  );

  const removeLab = useCallback(
    async (testId: string) => {
      const existing = labs.find((test) => test.id === testId);
      await deleteLabTest(testId);
      if (existing) {
        await Promise.all(existing.photos.map((photo) => removePhotoFile(photo.uri)));
      }
      await sync();
    },
    [labs, sync],
  );

  const addPhotoToLab = useCallback(
    async (testId: string, sourceUri: string): Promise<LabPhoto> => {
      const stored = await persistPhoto(sourceUri);
      const photo = await addLabPhoto(testId, stored);
      await sync();
      return photo;
    },
    [sync],
  );

  const removeLabPhotoFromTest = useCallback(
    async (photoId: string, uri: string) => {
      await deleteLabPhoto(photoId);
      await removePhotoFile(uri);
      await sync();
    },
    [sync],
  );

  const addPhotoToVisit = useCallback(
    async (visitId: string, sourceUri: string) => {
      const stored = await persistPhoto(sourceUri);
      const photo = await addVisitPhoto(visitId, stored);
      setVisits((prev) =>
        prev.map((visit) =>
          visit.id === visitId ? { ...visit, photos: [...visit.photos, photo] } : visit,
        ),
      );
      await sync();
      return photo;
    },
    [sync],
  );

  const removeVisitPhoto = useCallback(
    async (photoId: string, uri: string) => {
      await deleteVisitPhoto(photoId);
      await removePhotoFile(uri);
      setVisits((prev) =>
        prev.map((visit) => ({
          ...visit,
          photos: visit.photos.filter((photo) => photo.id !== photoId),
        })),
      );
      await sync();
    },
    [sync],
  );

  const askPermission = useCallback(async () => {
    const granted = await requestPermission();
    setPermission(await getPermissionStatus());
    return granted;
  }, []);

  const rebuildReminders = useCallback(
    () =>
      enqueue(async () => {
        const result = await refreshScheduledNotifications(settingsRef.current);
        setScheduledCount(result.scheduled);
        setCoverage(result.coverage ? result.coverage.toISOString() : null);
        return result.scheduled;
      }),
    [enqueue],
  );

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
      visits,
      labs,
      log,
      now,
      dayKey: dateKeyOf(now),
      permission,
      scheduledCount,
      coverage,
      sync,
      updateSettings,
      markDose,
      undoDose,
      upsertPerson,
      removePerson,
      upsertMedication,
      removeMedication,
      upsertVisit,
      removeVisit,
      changeVisitStatus,
      addVisitPhoto: addPhotoToVisit,
      removeVisitPhoto,
      upsertLab,
      removeLab,
      addLabPhoto: addPhotoToLab,
      removeLabPhoto: removeLabPhotoFromTest,
      askPermission,
      rebuildReminders,
    }),
    [
      ready,
      settings,
      people,
      meds,
      visits,
      labs,
      log,
      now,
      permission,
      scheduledCount,
      coverage,
      sync,
      updateSettings,
      markDose,
      undoDose,
      upsertPerson,
      removePerson,
      upsertMedication,
      removeMedication,
      upsertVisit,
      removeVisit,
      changeVisitStatus,
      addPhotoToVisit,
      removeVisitPhoto,
      upsertLab,
      removeLab,
      addPhotoToLab,
      removeLabPhotoFromTest,
      askPermission,
      rebuildReminders,
    ],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}
