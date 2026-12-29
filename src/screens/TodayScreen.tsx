import React from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import type { DoseItem, DoseStatus, PersonDay } from '../domain/types';
import { buildDayPlan, nextDose } from '../domain/schedule';
import { formatDateKeyLabel, formatTimeFromDate, formatTimeLabel, t } from '../i18n/strings';
import { useApp } from '../state/AppState';
import { AppText, Button, Card, EmptyState, StatusChip } from '../ui/components';
import { palette, space } from '../ui/theme';

export function TodayScreen(props: {
  onOpenPerson: (personId: string) => void;
  onAddPerson: () => void;
}) {
  const app = useApp();
  const { lang, rtl } = app;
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
        <Card style={{ marginBottom: space(4), borderColor: palette.softWarn }}>
          <AppText variant="strong" color={palette.warn} rtl={rtl}>
            {t(lang, 'notificationsDenied')}
          </AppText>
          <AppText variant="small" color={palette.muted} rtl={rtl} style={{ marginTop: space(1) }}>
            {t(lang, 'permissionBody')}
          </AppText>
        </Card>
      ) : null}

      {next ? (
        <Card accent={palette.primary} style={{ marginBottom: space(5) }}>
          <AppText variant="label" color={palette.muted} rtl={rtl}>
            {t(lang, 'nextDose')}
          </AppText>
          <View style={[styles.nextRow, { flexDirection: rtl ? 'row-reverse' : 'row' }]}>
            <View style={[styles.dot, { backgroundColor: personColor(plan, next.occurrence.personId) }]} />
            <View style={{ flex: 1 }}>
              <AppText variant="title" rtl={rtl}>
                {next.occurrence.medName}
              </AppText>
              <AppText variant="body" color={palette.inkSoft} rtl={rtl}>
                {`${personName(plan, next.occurrence.personId)} · ${next.occurrence.dose}`}
              </AppText>
            </View>
            <AppText variant="h2" rtl={rtl}>
              {next.status === 'snoozed' && next.entry?.snoozeUntil
                ? formatTimeFromDate(new Date(next.entry.snoozeUntil), lang)
                : formatTimeLabel(next.occurrence.timeKey, lang)}
            </AppText>
          </View>
          <DoseActions dose={next} />
        </Card>
      ) : hasDoses ? (
        <Card style={{ marginBottom: space(5) }}>
          <AppText variant="strong" color={palette.primary} rtl={rtl}>
            {t(lang, 'allDone')}
          </AppText>
        </Card>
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
          <PersonCard key={day.person.id} day={day} onOpen={() => props.onOpenPerson(day.person.id)} />
        ))
      )}

      <AppText variant="tiny" color={palette.muted} rtl={rtl} style={styles.footer}>
        {t(lang, 'actionHint')}
      </AppText>
    </ScrollView>
  );
}

function personColor(plan: readonly PersonDay[], personId: string): string {
  return plan.find((day) => day.person.id === personId)?.person.color ?? palette.primary;
}

function personName(plan: readonly PersonDay[], personId: string): string {
  return plan.find((day) => day.person.id === personId)?.person.name ?? '';
}

function PersonCard(props: { day: PersonDay; onOpen: () => void }) {
  const app = useApp();
  const { lang, rtl } = app;
  const { day } = props;

  return (
    <Card accent={day.person.color} style={{ marginBottom: space(4) }}>
      <Pressable onPress={props.onOpen} accessibilityRole="button">
        <View style={[styles.personHeader, { flexDirection: rtl ? 'row-reverse' : 'row' }]}>
          <View style={[styles.dot, { backgroundColor: day.person.color }]} />
          <AppText variant="title" rtl={rtl} style={{ flex: 1 }}>
            {day.person.name}
          </AppText>
          <AppText variant="small" color={palette.muted} rtl={rtl}>
            {t(lang, 'ofTotal', { done: day.counts.taken + day.counts.skipped, total: day.counts.total })}
          </AppText>
        </View>
      </Pressable>

      {day.doses.length === 0 ? (
        <AppText variant="body" color={palette.muted} rtl={rtl} style={{ marginTop: space(3) }}>
          {t(lang, 'personEmptyDay')}
        </AppText>
      ) : (
        day.doses.map((dose) => <DoseRow key={dose.occurrence.key} dose={dose} />)
      )}
    </Card>
  );
}

function DoseRow(props: { dose: DoseItem }) {
  const app = useApp();
  const { lang, rtl } = app;
  const { dose } = props;
  const timeLabel =
    dose.status === 'snoozed' && dose.entry?.snoozeUntil
      ? formatTimeFromDate(new Date(dose.entry.snoozeUntil), lang)
      : formatTimeLabel(dose.occurrence.timeKey, lang);

  return (
    <View style={[styles.doseRow, { borderTopColor: palette.line }]}>
      <View style={[styles.doseTop, { flexDirection: rtl ? 'row-reverse' : 'row' }]}>
        <AppText variant="strong" rtl={rtl} style={{ width: 92 }}>
          {timeLabel}
        </AppText>
        <View style={{ flex: 1 }}>
          <AppText variant="strong" rtl={rtl}>
            {dose.occurrence.medName}
          </AppText>
          {dose.occurrence.dose ? (
            <AppText variant="small" color={palette.muted} rtl={rtl}>
              {dose.occurrence.dose}
            </AppText>
          ) : null}
        </View>
        <StatusChip status={dose.status} lang={lang} snoozeUntil={dose.entry?.snoozeUntil ?? null} />
      </View>
      <DoseActions dose={dose} />
    </View>
  );
}

function DoseActions(props: { dose: DoseItem }) {
  const app = useApp();
  const { lang, rtl } = app;
  const { dose } = props;
  const canMark = dose.status !== 'taken' && dose.status !== 'skipped';

  const mark = (status: DoseStatus) => {
    void app.markDose(dose.occurrence, status);
  };

  return (
    <View style={[styles.actions, { flexDirection: rtl ? 'row-reverse' : 'row' }]}>
      {canMark ? (
        <>
          <Button
            label={t(lang, 'taken')}
            onPress={() => mark('taken')}
            compact
            style={styles.actionButton}
          />
          <Button
            label={t(lang, 'snooze')}
            onPress={() => mark('snoozed')}
            variant="soft"
            compact
            style={styles.actionButton}
          />
          <Button
            label={t(lang, 'skip')}
            onPress={() => mark('skipped')}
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
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: palette.bg },
  content: { padding: space(4), paddingBottom: space(10) },
  header: { marginBottom: space(4), marginTop: space(2) },
  nextRow: { alignItems: 'center', gap: space(3), marginTop: space(2), marginBottom: space(1) },
  dot: { width: 14, height: 14, borderRadius: 7 },
  personHeader: { alignItems: 'center', gap: space(3) },
  doseRow: { borderTopWidth: 1, paddingTop: space(3), marginTop: space(3) },
  doseTop: { alignItems: 'center', gap: space(2) },
  actions: { flexWrap: 'wrap', gap: space(2), marginTop: space(2.5) },
  actionButton: { flexGrow: 1, minWidth: 88 },
  footer: { textAlign: 'center', marginTop: space(4) },
});
