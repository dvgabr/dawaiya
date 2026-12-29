import React, { useState } from 'react';
import { Alert, Linking, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { dateKeyOf } from '../domain/time';
import { formatMonthYear, formatTimeFromDate, t } from '../i18n/strings';
import { permissionLabelKey } from '../notifications/setup';
import { sendTestNotification } from '../notifications/scheduler';
import { useApp } from '../state/AppState';
import { AppText, Button, Card, PageHeader, SectionTitle, Segmented, Stepper, type IconName } from '../ui/components';
import { palette, radius, space } from '../ui/theme';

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

export function SettingsScreen() {
  const app = useApp();
  const { lang, rtl, settings } = app;
  const insets = useSafeAreaInsets();
  const [busy, setBusy] = useState(false);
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
        </Card>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: palette.bg },
  content: { padding: space(5), paddingBottom: space(32) },
  row: { alignItems: 'center', gap: space(3) },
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
