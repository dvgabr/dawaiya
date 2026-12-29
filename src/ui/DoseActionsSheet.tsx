import React from 'react';
import { StyleSheet, View } from 'react-native';

import type { DoseItem, DoseStatus } from '../domain/types';
import { canActOnDose } from '../domain/schedule';
import { foodTimingLabel, formatTimeParts, t } from '../i18n/strings';
import { useApp } from '../state/AppState';
import { AppText, Button, Sheet, StatusLabel, TimePill } from './components';
import { palette, radius, space } from './theme';

export function DoseActionsSheet(props: { dose: DoseItem | null; onClose: () => void }) {
  const app = useApp();
  const { lang, rtl } = app;
  const dose = props.dose;

  if (!dose) return null;

  const parts = formatTimeParts(dose.occurrence.timeKey, lang);
  const med = app.meds.find((item) => item.id === dose.occurrence.medicationId);
  const person = app.people.find((item) =>
    item.id === med?.personId,
  );
  const food = foodTimingLabel(lang, med?.foodTiming);
  const actionable = canActOnDose(dose.status);
  const mark = (status: DoseStatus) => {
    void app.markDose(dose.occurrence, status);
    props.onClose();
  };

  return (
    <Sheet visible title={dose.occurrence.medName} onClose={props.onClose} rtl={rtl}>
      <View style={[styles.summary, { flexDirection: rtl ? 'row-reverse' : 'row' }]}>
        <TimePill
          timeKey={dose.occurrence.timeKey}
          lang={lang}
          color={person?.color ?? palette.primary}
        />
        <View style={{ flex: 1, gap: space(1) }}>
          <AppText variant="caption" color={palette.inkSoft} rtl={rtl}>
            {[`${parts.clock} ${parts.period}`, dose.occurrence.dose, food]
              .filter(Boolean)
              .join(' · ')}
          </AppText>
          <View style={{ alignItems: rtl ? 'flex-end' : 'flex-start' }}>
            <StatusLabel
              status={dose.status}
              lang={lang}
              snoozeUntil={dose.entry?.snoozeUntil ?? null}
            />
          </View>
        </View>
      </View>

      <View style={{ gap: space(3) }}>
        {actionable ? (
          <Button label={t(lang, 'taken')} icon="checkmark-circle" onPress={() => mark('taken')} />
        ) : null}
        {actionable ? (
          <Button
            label={t(lang, 'snooze')}
            icon="moon"
            variant="tonal"
            onPress={() => mark('snoozed')}
          />
        ) : null}
        {actionable ? (
          <Button
            label={t(lang, 'skip')}
            icon="play-skip-forward"
            variant="ghost"
            onPress={() => mark('skipped')}
          />
        ) : null}
        {dose.entry ? (
          <Button
            label={t(lang, 'undo')}
            icon="arrow-undo"
            variant="ghost"
            onPress={() => {
              void app.undoDose(dose.occurrence);
              props.onClose();
            }}
          />
        ) : null}
        {!actionable && !dose.entry ? (
          <AppText variant="caption" color={palette.muted} rtl={rtl}>
            {t(lang, 'futureDose')}
          </AppText>
        ) : null}
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  summary: {
    alignItems: 'center',
    gap: space(3),
    marginBottom: space(5),
    padding: space(3.5),
    borderRadius: radius.control,
    backgroundColor: palette.surfaceSoft,
  },
});
