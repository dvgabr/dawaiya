import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import type { DoseItem, PersonDay } from '../domain/types';
import { buildDayPlan, canActOnDose, nextDose } from '../domain/schedule';
import {
  formatDateKeyLabel,
  formatTimeFromDate,
  formatTimeLabel,
  progressLabel,
  t,
} from '../i18n/strings';
import { useApp } from '../state/AppState';
import { AppText, Button, Card, EmptyState, StatusChip } from '../ui/components';
import { palette, radius, space } from '../ui/theme';

export function TodayScreen(props: {
  onOpenPerson: (personId: string) => void;
  onAddPerson: () => void;
}) {
  const app = useApp();
  const { lang, rtl } = app;
  const [openKey, setOpenKey] = useState<string | null>(null);

  const plan = buildDayPlan({
    people: app.people,
    meds: app.meds,
    log: app.log,
    dayKey: app.dayKey,
    now: app.now,
    graceMinutes: app.settings.graceMinutes,
  });
  const next = nextDose(plan, app.now);
  const hasDoses = plan.some((day) => day.doses.length > 0);
  const remaining = plan.reduce((sum, day) => sum + day.counts.remaining, 0);
  const total = plan.reduce((sum, day) => sum + day.counts.total, 0);

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.header}>
        <AppText variant="display" rtl={rtl}>
          {t(lang, 'todayTitle')}
        </AppText>
        <AppText variant="body" color={palette.muted} rtl={rtl} style={{ marginTop: space(1) }}>
          {formatDateKeyLabel(app.dayKey, lang)}
        </AppText>
      </View>

      {app.permission && !app.permission.granted ? (
        <View style={styles.banner}>
          <AppText variant="small" color={palette.warn} rtl={rtl}>
            {t(lang, 'notificationsDenied')}
          </AppText>
        </View>
      ) : null}

      {hasDoses ? (
        <View style={[styles.summary, { flexDirection: rtl ? 'row-reverse' : 'row' }]}>
          <View style={styles.summarySide}>
            <AppText variant="tiny" color={palette.muted} rtl={rtl}>
              {t(lang, 'today')}
            </AppText>
            <AppText variant="strong" rtl={rtl}>
              {remaining === 0
                ? t(lang, 'allDone')
                : progressLabel(lang, remaining, total)}
            </AppText>
          </View>
          <View style={styles.summaryDivider} />
          <View style={styles.summarySide}>
            <AppText variant="tiny" color={palette.muted} rtl={rtl}>
              {t(lang, 'nextDose')}
            </AppText>
            <AppText variant="strong" rtl={rtl} numberOfLines={2}>
              {next
                ? `${
                    next.status === 'snoozed' && next.entry?.snoozeUntil
                      ? formatTimeFromDate(new Date(next.entry.snoozeUntil), lang)
                      : formatTimeLabel(next.occurrence.timeKey, lang)
                  } · ${next.occurrence.medName}`
                : t(lang, 'nothingLeft')}
            </AppText>
          </View>
        </View>
      ) : null}

      {app.people.length === 0 ? (
        <EmptyState
          title={t(lang, 'noPeopleTitle')}
          body={t(lang, 'noPeopleBody')}
          actionLabel={t(lang, 'addFirstPerson')}
          onAction={props.onAddPerson}
          rtl={rtl}
        />
      ) : (
        plan.map((day) => (
          <PersonCard
            key={day.person.id}
            day={day}
            openKey={openKey}
            onToggle={(key) => setOpenKey((current) => (current === key ? null : key))}
            onOpenPerson={() => props.onOpenPerson(day.person.id)}
          />
        ))
      )}

      <AppText variant="tiny" color={palette.muted} rtl={rtl} style={styles.footer}>
        {t(lang, 'actionHint')}
      </AppText>
    </ScrollView>
  );
}

function PersonCard(props: {
  day: PersonDay;
  openKey: string | null;
  onToggle: (key: string) => void;
  onOpenPerson: () => void;
}) {
  const app = useApp();
  const { lang, rtl } = app;
  const { day } = props;

  return (
    <Card accent={day.person.color} style={{ marginBottom: space(3) }}>
      <Pressable onPress={props.onOpenPerson} accessibilityRole="button">
        <View style={[styles.personHeader, { flexDirection: rtl ? 'row-reverse' : 'row' }]}>
          <View style={[styles.dot, { backgroundColor: day.person.color }]} />
          <AppText variant="title" rtl={rtl} style={{ flex: 1 }}>
            {day.person.name}
          </AppText>
          <AppText variant="small" color={palette.muted} rtl={rtl}>
            {progressLabel(lang, day.counts.remaining, day.counts.total)}
          </AppText>
        </View>
      </Pressable>

      {day.doses.length === 0 ? (
        <AppText variant="small" color={palette.muted} rtl={rtl} style={{ marginTop: space(2) }}>
          {t(lang, 'personEmptyDay')}
        </AppText>
      ) : (
        day.doses.map((dose) => (
          <DoseRow
            key={dose.occurrence.key}
            dose={dose}
            open={props.openKey === dose.occurrence.key}
            onToggle={() => props.onToggle(dose.occurrence.key)}
          />
        ))
      )}
    </Card>
  );
}

function DoseRow(props: { dose: DoseItem; open: boolean; onToggle: () => void }) {
  const app = useApp();
  const { lang, rtl } = app;
  const { dose } = props;
  const interactive = canActOnDose(dose.status) || dose.entry !== null;
  const timeLabel =
    dose.status === 'snoozed' && dose.entry?.snoozeUntil
      ? formatTimeFromDate(new Date(dose.entry.snoozeUntil), lang)
      : formatTimeLabel(dose.occurrence.timeKey, lang);
  const actionable = dose.status === 'due' || dose.status === 'missed' || dose.status === 'snoozed';

  return (
    <View style={[styles.doseBlock, { borderTopColor: palette.line }]}>
      <Pressable
        onPress={interactive ? props.onToggle : undefined}
        accessibilityRole={interactive ? 'button' : undefined}
        style={[styles.doseRow, { flexDirection: rtl ? 'row-reverse' : 'row' }]}
      >
        <AppText variant="strong" rtl={rtl} style={styles.doseTime}>
          {timeLabel}
        </AppText>
        <View style={{ flex: 1 }}>
          <AppText variant="strong" rtl={rtl} numberOfLines={1}>
            {dose.occurrence.medName}
          </AppText>
          {dose.occurrence.dose ? (
            <AppText variant="tiny" color={palette.muted} rtl={rtl} numberOfLines={1}>
              {dose.occurrence.dose}
            </AppText>
          ) : null}
        </View>
        <StatusChip status={dose.status} lang={lang} snoozeUntil={dose.entry?.snoozeUntil ?? null} />
        {actionable ? (
          <Pressable
            onPress={() => void app.markDose(dose.occurrence, 'taken')}
            accessibilityRole="button"
            style={styles.primaryTap}
          >
            <AppText variant="small" color={palette.primaryInk} style={{ textAlign: 'center' }}>
              {t(lang, 'taken')}
            </AppText>
          </Pressable>
        ) : null}
        {interactive ? (
          <Pressable
            onPress={props.onToggle}
            accessibilityRole="button"
            accessibilityLabel={t(lang, 'moreActions')}
            style={styles.moreTap}
          >
            <AppText variant="strong" color={palette.muted}>
              {props.open ? '×' : '⋯'}
            </AppText>
          </Pressable>
        ) : null}
      </Pressable>

      {props.open && interactive ? (
        <View style={[styles.actions, { flexDirection: rtl ? 'row-reverse' : 'row' }]}>
          {actionable ? (
            <>
              <Button
                label={t(lang, 'snooze')}
                onPress={() => void app.markDose(dose.occurrence, 'snoozed')}
                variant="soft"
                compact
                style={styles.actionButton}
              />
              <Button
                label={t(lang, 'skip')}
                onPress={() => void app.markDose(dose.occurrence, 'skipped')}
                variant="ghost"
                compact
                style={styles.actionButton}
              />
            </>
          ) : null}
          {dose.entry ? (
            <Button
              label={t(lang, 'undo')}
              onPress={() => void app.undoDose(dose.occurrence)}
              variant="ghost"
              compact
              style={styles.actionButton}
            />
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: palette.bg },
  content: { padding: space(4), paddingBottom: space(10) },
  header: { marginBottom: space(3), marginTop: space(2) },
  banner: {
    backgroundColor: palette.softWarn,
    borderRadius: radius.md,
    paddingHorizontal: space(3),
    paddingVertical: space(2),
    marginBottom: space(3),
  },
  summary: {
    alignItems: 'center',
    gap: space(3),
    backgroundColor: palette.card,
    borderWidth: 1,
    borderColor: palette.line,
    borderRadius: radius.md,
    paddingHorizontal: space(4),
    paddingVertical: space(3),
    marginBottom: space(4),
  },
  summarySide: { flex: 1 },
  summaryDivider: { width: 1, alignSelf: 'stretch', backgroundColor: palette.line },
  personHeader: { alignItems: 'center', gap: space(2.5), minHeight: 32 },
  dot: { width: 12, height: 12, borderRadius: 6 },
  doseBlock: { borderTopWidth: 1, marginTop: space(2.5), paddingTop: space(2.5) },
  doseRow: { alignItems: 'center', gap: space(2.5), minHeight: 52 },
  doseTime: { width: 56 },
  primaryTap: {
    backgroundColor: palette.primary,
    borderRadius: radius.pill,
    minHeight: 40,
    paddingHorizontal: space(3),
    justifyContent: 'center',
  },
  moreTap: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  actions: { flexWrap: 'wrap', gap: space(2), marginTop: space(2) },
  actionButton: { flexGrow: 1, minWidth: 96 },
  footer: { textAlign: 'center', marginTop: space(3) },
});
