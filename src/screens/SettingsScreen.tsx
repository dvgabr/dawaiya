import React, { useState } from 'react';
import { Alert, Linking, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { backupFileName, countBackup, parseBackup } from '../domain/backup';
import { dateKeyOf } from '../domain/time';
import {
  backupCountsLabel,
  formatMonthYear,
  formatTimeFromDate,
  missingPhotosLabel,
  t,
} from '../i18n/strings';
import { permissionLabelKey } from '../notifications/setup';
import { sendTestNotification } from '../notifications/scheduler';
import { useApp } from '../state/AppState';
import { exportBackup, readNewestBackupFile, restoreBackup, saveBackupFile } from '../db/backup';
import { ConfirmSheet } from '../ui/ConfirmSheet';
import { AppText, Button, Card, PageHeader, SectionTitle, Segmented, Stepper, type IconName } from '../ui/components';
import { palette, radius, space } from '../ui/theme';
import { SCHEMA_VERSION } from '../db/db';

function SettingBlock(props: { icon: IconName; label: string; hint?: string; children: React.ReactNode }) {
  const { rtl } = useApp();
  return (
    <View style={{ marginBottom: space(5) }}>
      <View style={[styles.labelRow, { flexDirection: rtl ? 'row-reverse' : 'row' }]}>
        <Ionicons name={props.icon} size={16} color={palette.primary} />
        <AppText variant="caption" color={palette.inkSoft} rtl={rtl}>
          {props.label}
        </AppText>
      </View>
      {props.children}
      {props.hint ? (
        <AppText variant="tiny" color={palette.muted} rtl={rtl} style={{ marginTop: space(2) }}>
          {props.hint}
        </AppText>
      ) : null}
    </View>
  );
}

export function SettingsScreen(props: { onOpenInfo: (page: 'about' | 'privacy' | 'contact') => void }) {
  const app = useApp();
  const { lang, rtl, settings } = app;
  const insets = useSafeAreaInsets();
  const [busy, setBusy] = useState(false);
  const [backupBusy, setBackupBusy] = useState(false);
  const [backupNote, setBackupNote] = useState<string | null>(null);
  const [backupProblem, setBackupProblem] = useState<string | null>(null);
  const [pendingRestore, setPendingRestore] = useState<{ name: string; text: string; summary: string } | null>(
    null,
  );

  const counts = {
    people: app.people.length,
    medications: app.meds.length,
    labTests: app.labs.length,
    photos:
      app.labs.reduce((total, test) => total + test.photos.length, 0) +
      app.visits.reduce((total, visit) => total + visit.photos.length, 0),
  };

  const saveCopy = async () => {
    setBackupBusy(true);
    setBackupProblem(null);
    setBackupNote(null);
    try {
      const file = await exportBackup();
      const name = backupFileName(new Date());
      const outcome = await saveBackupFile(file, name);
      if (!outcome.ok) {
        setBackupProblem(t(lang, outcome.reason === 'unsupported' ? 'backupNotAndroid' : 'backupNoFolder'));
        return;
      }
      const missing = file.missingPhotos;
      setBackupNote(
        missing > 0
          ? `${t(lang, 'backupSaved', { name })} ${missingPhotosLabel(lang, missing)}.`
          : t(lang, 'backupSaved', { name }),
      );
    } catch {
      setBackupProblem(t(lang, 'backupFailed'));
    } finally {
      setBackupBusy(false);
    }
  };

  const askRestore = async () => {
    setBackupBusy(true);
    setBackupProblem(null);
    setBackupNote(null);
    try {
      const picked = await readNewestBackupFile();
      if (!picked.ok) {
        setBackupProblem(
          t(
            lang,
            picked.reason === 'empty'
              ? 'backupNotFound'
              : picked.reason === 'unsupported'
                ? 'backupNotAndroid'
                : 'backupNoFolder',
          ),
        );
        return;
      }
      const parsed = parseBackup(picked.text, SCHEMA_VERSION);
      if (!parsed.ok) {
        setBackupProblem(
          t(
            lang,
            parsed.reason === 'newer-app' || parsed.reason === 'newer-format'
              ? 'backupNewer'
              : 'backupNotOurs',
          ),
        );
        return;
      }
      setPendingRestore({
        name: picked.name,
        text: picked.text,
        summary: backupCountsLabel(lang, countBackup(parsed.file)),
      });
    } catch {
      setBackupProblem(t(lang, 'backupFailed'));
    } finally {
      setBackupBusy(false);
    }
  };

  const doRestore = async () => {
    const pending = pendingRestore;
    setPendingRestore(null);
    if (!pending) return;
    setBackupBusy(true);
    setBackupProblem(null);
    try {
      const parsed = parseBackup(pending.text, SCHEMA_VERSION);
      if (!parsed.ok) {
        setBackupProblem(t(lang, 'backupNotOurs'));
        return;
      }
      const result = await restoreBackup(parsed.file);
      await app.sync();
      setBackupNote(
        result.missingPhotos > 0
          ? `${t(lang, 'backupRestored', { summary: pending.summary })} ${missingPhotosLabel(lang, result.missingPhotos)}.`
          : t(lang, 'backupRestored', { summary: pending.summary }),
      );
    } catch {
      setBackupProblem(t(lang, 'backupFailed'));
    } finally {
      setBackupBusy(false);
    }
  };
  const permissionText = t(lang, permissionLabelKey(app.permission));
  const minuteSuffix = lang === 'ar' ? 'دقيقة' : 'min';

  return (
    <View style={styles.screen}>
      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: space(32) + insets.bottom }]}
        showsVerticalScrollIndicator={false}
      >
        <PageHeader title={t(lang, 'settings')} />

        <SectionTitle rtl={rtl} style={{ marginTop: 0 }}>
          {t(lang, 'general')}
        </SectionTitle>

        <Card style={{ marginBottom: space(3) }}>
          <View style={[styles.labelRow, { flexDirection: rtl ? 'row-reverse' : 'row', marginBottom: space(3) }]}>
            <Ionicons name="language-outline" size={16} color={palette.primary} />
            <AppText variant="caption" color={palette.inkSoft} rtl={rtl}>
              {t(lang, 'settingsLanguage')}
            </AppText>
          </View>
          <Segmented
            options={[
              { value: 'ar', label: t(lang, 'arabic') },
              { value: 'en', label: t(lang, 'english') },
            ]}
            value={settings.lang}
            onChange={(value) => void app.updateSettings({ lang: value })}
            rtl={rtl}
          />
        </Card>

        <Card style={{ marginBottom: space(3) }}>
          <SettingBlock icon="moon-outline" label={t(lang, 'settingsSnooze')}>
            <Stepper
              value={settings.snoozeMinutes}
              onChange={(value) => void app.updateSettings({ snoozeMinutes: value })}
              min={5}
              max={60}
              step={5}
              suffix={minuteSuffix}
              rtl={rtl}
            />
          </SettingBlock>

          <SettingBlock
            icon="time-outline"
            label={t(lang, 'settingsGrace')}
            hint={t(lang, 'graceHint')}
          >
            <Stepper
              value={settings.graceMinutes}
              onChange={(value) => void app.updateSettings({ graceMinutes: value })}
              min={0}
              max={240}
              step={15}
              suffix={minuteSuffix}
              rtl={rtl}
            />
          </SettingBlock>

          <View style={{ marginBottom: -space(5) }}>
            <SettingBlock
              icon="calendar-outline"
              label={t(lang, 'settingsWindow')}
              hint={t(lang, 'windowHint')}
            >
              <Stepper
                value={settings.windowDays}
                onChange={(value) => void app.updateSettings({ windowDays: value })}
                min={1}
                max={14}
                suffix={lang === 'ar' ? 'يوم' : 'days'}
                rtl={rtl}
              />
            </SettingBlock>
          </View>
        </Card>

        <SectionTitle rtl={rtl}>{t(lang, 'notifications')}</SectionTitle>

        <Card style={{ marginBottom: space(3) }}>
          <View style={[styles.row, { flexDirection: rtl ? 'row-reverse' : 'row' }]}>
            <View
              style={[
                styles.badgeIcon,
                {
                  backgroundColor: app.permission?.granted
                    ? palette.primaryTint
                    : palette.warnTint,
                },
              ]}
            >
              <Ionicons
                name={app.permission?.granted ? 'notifications' : 'notifications-off'}
                size={22}
                color={app.permission?.granted ? palette.primary : palette.warn}
              />
            </View>
            <View style={{ flex: 1 }}>
              <AppText variant="bodyStrong" rtl={rtl}>
                {permissionText}
              </AppText>
              <AppText variant="tiny" color={palette.muted} rtl={rtl} style={{ marginTop: space(1) }}>
                {app.coverage
                  ? t(lang, 'coverageLabel', {
                      date: `${formatMonthYear(dateKeyOf(new Date(app.coverage)), lang)} · ${formatTimeFromDate(
                        new Date(app.coverage),
                        lang,
                      )}`,
                    })
                  : t(lang, 'coverageNone')}
              </AppText>
              <AppText variant="tiny" color={palette.muted} rtl={rtl}>
                {t(lang, 'scheduledNow', { n: app.scheduledCount })}
              </AppText>
            </View>
          </View>

          <View style={{ gap: space(2), marginTop: space(4) }}>
            {app.permission && !app.permission.granted ? (
              <Button
                label={t(lang, 'enableNotifications')}
                icon="notifications-outline"
                variant="tonal"
                compact
                onPress={() => {
                  void (async () => {
                    const granted = await app.askPermission();
                    if (!granted) {
                      Alert.alert(t(lang, 'permissionTitle'), t(lang, 'permissionBody'), [
                        { text: t(lang, 'cancel'), style: 'cancel' },
                        {
                          text: t(lang, 'openSettings'),
                          onPress: () => {
                            void Linking.openSettings();
                          },
                        },
                      ]);
                    }
                  })();
                }}
              />
            ) : null}
            <Button
              label={t(lang, 'sendTest')}
              icon="paper-plane-outline"
              variant="ghost"
              compact
              onPress={() => {
                void sendTestNotification(lang);
              }}
            />
            <Button
              label={t(lang, 'refreshSchedule')}
              icon="refresh"
              variant="ghost"
              compact
              disabled={busy}
              onPress={() => {
                setBusy(true);
                void app
                  .rebuildReminders()
                  .then((count) => Alert.alert(t(lang, 'scheduleRefreshed', { n: count })))
                  .finally(() => setBusy(false));
              }}
            />
          </View>
        </Card>

        <SectionTitle rtl={rtl}>{t(lang, 'backup')}</SectionTitle>

        <Card style={{ marginBottom: space(3) }}>
          <AppText variant="tiny" color={palette.muted} rtl={rtl}>
            {t(lang, 'backupHint')}
          </AppText>
          <AppText variant="bodyStrong" rtl={rtl} style={{ marginTop: space(3) }}>
            {backupCountsLabel(lang, counts)}
          </AppText>
          <Button
            label={t(lang, 'backupSave')}
            icon="download-outline"
            variant="tonal"
            onPress={() => void saveCopy()}
            disabled={backupBusy}
            style={{ marginTop: space(3) }}
          />
          <Button
            label={t(lang, 'backupRestore')}
            icon="time-outline"
            variant="ghost"
            onPress={() => void askRestore()}
            disabled={backupBusy}
            style={{ marginTop: space(2) }}
          />
          {backupBusy ? (
            <AppText variant="tiny" color={palette.muted} rtl={rtl} style={{ marginTop: space(3) }}>
              {t(lang, 'backupBusy')}
            </AppText>
          ) : null}
          {backupNote ? (
            <AppText variant="tiny" color={palette.inkSoft} rtl={rtl} style={{ marginTop: space(3) }}>
              {backupNote}
            </AppText>
          ) : null}
          {backupProblem ? (
            <AppText variant="tiny" color={palette.danger} rtl={rtl} style={{ marginTop: space(3) }}>
              {backupProblem}
            </AppText>
          ) : null}
        </Card>

        <SectionTitle rtl={rtl}>{t(lang, 'about')}</SectionTitle>

        <Card>
          <View style={[styles.row, { flexDirection: rtl ? 'row-reverse' : 'row' }]}>
            <View style={styles.badgeIcon}>
              <Ionicons name="information-circle-outline" size={22} color={palette.primary} />
            </View>
            <View style={{ flex: 1 }}>
              <AppText variant="bodyStrong" rtl={rtl}>
                {t(lang, 'appName')}
              </AppText>
              <AppText variant="tiny" color={palette.muted} rtl={rtl} style={{ marginTop: space(1) }}>
                {t(lang, 'aboutBody')}
              </AppText>
              <AppText variant="tiny" color={palette.muted} rtl={rtl} style={{ marginTop: space(1) }}>
                {`${t(lang, 'version', { v: '1.0.0' })} · ${Platform.OS}`}
              </AppText>
            </View>
          </View>
          <View style={styles.aboutLinks}>
            {(
              [
                { page: 'about', label: t(lang, 'about'), icon: 'information-circle-outline' },
                { page: 'privacy', label: t(lang, 'privacy'), icon: 'lock-closed-outline' },
                { page: 'contact', label: t(lang, 'contactUs'), icon: 'chatbubbles-outline' },
              ] as { page: 'about' | 'privacy' | 'contact'; label: string; icon: IconName }[]
            ).map((item) => (
              <Pressable
                key={item.page}
                accessibilityRole="button"
                accessibilityLabel={item.label}
                onPress={() => props.onOpenInfo(item.page)}
                style={({ pressed }) => [
                  styles.linkRow,
                  { flexDirection: rtl ? 'row-reverse' : 'row', opacity: pressed ? 0.7 : 1 },
                ]}
              >
                <Ionicons name={item.icon} size={18} color={palette.primary} />
                <AppText variant="caption" rtl={rtl} style={{ flex: 1 }}>
                  {item.label}
                </AppText>
                <Ionicons
                  name={rtl ? 'chevron-back' : 'chevron-forward'}
                  size={16}
                  color={palette.muted}
                />
              </Pressable>
            ))}
          </View>
        </Card>
      </ScrollView>

      <ConfirmSheet
        visible={pendingRestore !== null}
        title={t(lang, 'backupRestoreTitle')}
        body={t(lang, 'backupRestoreBody', { summary: pendingRestore?.summary ?? '' })}
        confirmIcon="time-outline"
        confirmLabel={t(lang, 'backupRestoreConfirm')}
        cancelLabel={t(lang, 'keep')}
        onConfirm={() => void doRestore()}
        onClose={() => setPendingRestore(null)}
        rtl={rtl}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: palette.bg },
  content: { padding: space(5), paddingBottom: space(32) },
  row: { alignItems: 'center', gap: space(3) },
  aboutLinks: { marginTop: space(4) },
  linkRow: { alignItems: 'center', gap: space(3), paddingVertical: space(3) },
  labelRow: { alignItems: 'center', gap: space(2), marginBottom: space(2) },
  badgeIcon: {
    width: 48,
    height: 48,
    borderRadius: radius.small,
    backgroundColor: palette.primaryTint,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
