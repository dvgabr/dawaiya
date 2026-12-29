import React, { useState } from 'react';
import { Alert, Linking, Platform, ScrollView, StyleSheet, View } from 'react-native';

import { formatMonthYear, formatTimeFromDate, t } from '../i18n/strings';
import { dateKeyOf } from '../domain/time';
import { permissionLabelKey } from '../notifications/setup';
import { sendTestNotification } from '../notifications/scheduler';
import { useApp } from '../state/AppState';
import { AppText, Button, Card, SectionLabel, Segmented, Stepper } from '../ui/components';
import { palette, space } from '../ui/theme';

export function SettingsScreen() {
  const app = useApp();
  const { lang, rtl, settings } = app;
  const [busy, setBusy] = useState(false);

  const permissionText = t(lang, permissionLabelKey(app.permission));

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <AppText variant="display" rtl={rtl} style={{ marginBottom: space(4) }}>
        {t(lang, 'settings')}
      </AppText>

      <SectionLabel rtl={rtl}>{t(lang, 'settingsLanguage')}</SectionLabel>
      <Segmented
        options={[
          { value: 'ar', label: t(lang, 'arabic') },
          { value: 'en', label: t(lang, 'english') },
        ]}
        value={settings.lang}
        onChange={(value) => void app.updateSettings({ lang: value })}
        rtl={rtl}
      />

      <SectionLabel rtl={rtl}>{t(lang, 'settingsSnooze')}</SectionLabel>
      <Stepper
        value={settings.snoozeMinutes}
        onChange={(value) => void app.updateSettings({ snoozeMinutes: value })}
        min={5}
        max={60}
        step={5}
        suffix={lang === 'ar' ? 'دقيقة' : 'min'}
        rtl={rtl}
      />

      <SectionLabel rtl={rtl}>{t(lang, 'settingsGrace')}</SectionLabel>
      <Stepper
        value={settings.graceMinutes}
        onChange={(value) => void app.updateSettings({ graceMinutes: value })}
        min={0}
        max={240}
        step={15}
        suffix={lang === 'ar' ? 'دقيقة' : 'min'}
        rtl={rtl}
      />
      <AppText variant="tiny" color={palette.muted} rtl={rtl} style={{ marginTop: space(2) }}>
        {t(lang, 'graceHint')}
      </AppText>

      <SectionLabel rtl={rtl}>{t(lang, 'settingsWindow')}</SectionLabel>
      <Stepper
        value={settings.windowDays}
        onChange={(value) => void app.updateSettings({ windowDays: value })}
        min={1}
        max={14}
        suffix={lang === 'ar' ? 'يوم' : 'days'}
        rtl={rtl}
      />
      <AppText variant="tiny" color={palette.muted} rtl={rtl} style={{ marginTop: space(2) }}>
        {t(lang, 'windowHint')}
      </AppText>

      <SectionLabel rtl={rtl}>{t(lang, 'notifications')}</SectionLabel>
      <Card>
        <AppText variant="strong" rtl={rtl}>
          {permissionText}
        </AppText>
        <AppText variant="small" color={palette.muted} rtl={rtl} style={{ marginTop: space(2) }}>
          {app.coverage
            ? t(lang, 'coverageLabel', {
                date: `${formatMonthYear(dateKeyOf(new Date(app.coverage)), lang)} · ${formatTimeFromDate(
                  new Date(app.coverage),
                  lang,
                )}`,
              })
            : t(lang, 'coverageNone')}
        </AppText>
        <AppText variant="tiny" color={palette.muted} rtl={rtl} style={{ marginTop: space(1) }}>
          {t(lang, 'scheduledNow', { n: app.scheduledCount })}
        </AppText>
        <View style={{ gap: space(2), marginTop: space(4) }}>
          {app.permission && !app.permission.granted ? (
            <Button
              label={t(lang, 'enableNotifications')}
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
              compact
            />
          ) : null}
          <Button
            label={t(lang, 'sendTest')}
            variant="soft"
            compact
            onPress={() => {
              void sendTestNotification(lang);
            }}
          />
          <Button
            label={t(lang, 'refreshSchedule')}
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

      <SectionLabel rtl={rtl}>{t(lang, 'about')}</SectionLabel>
      <Card>
        <AppText variant="strong" rtl={rtl}>
          {t(lang, 'appName')}
        </AppText>
        <AppText variant="small" color={palette.muted} rtl={rtl} style={{ marginTop: space(1) }}>
          {t(lang, 'aboutBody')}
        </AppText>
        <AppText variant="tiny" color={palette.muted} rtl={rtl} style={{ marginTop: space(2) }}>
          {`${t(lang, 'version', { v: '1.0.0' })} · ${Platform.OS}`}
        </AppText>
      </Card>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: palette.bg },
  content: { padding: space(4), paddingBottom: space(10), paddingTop: space(2) },
});
