import React, { useState } from 'react';
import { Share, StyleSheet, View } from 'react-native';

import { REPORT_PERIODS, buildDoctorReport } from '../domain/report';
import { t } from '../i18n/strings';
import { useApp } from '../state/AppState';
import { AppText, Button, Card, Segmented, Sheet } from './components';
import { palette, space } from './theme';

type PeriodValue = '7' | '30' | '90';

const PERIOD_KEYS: Record<PeriodValue, 'last7' | 'last30' | 'last90'> = {
  '7': 'last7',
  '30': 'last30',
  '90': 'last90',
};

/**
 * The report as the doctor will receive it: the same text that goes out on
 * Share, so what he reads on screen is exactly what he sends.
 */
export function DoctorReportSheet(props: {
  visible: boolean;
  onClose: () => void;
  /** Restricts the report to one person; every person when omitted. */
  personId?: string;
}) {
  const app = useApp();
  const { lang, rtl } = app;
  const [period, setPeriod] = useState<PeriodValue>('30');

  const people = props.personId
    ? app.people.filter((person) => person.id === props.personId)
    : app.people;

  const report = buildDoctorReport({
    lang,
    days: Number(period),
    now: app.now,
    people,
    meds: app.meds,
    log: app.log,
    visits: app.visits,
    graceMinutes: app.settings.graceMinutes,
  });

  const share = () => {
    void Share.share({ message: report }).catch(() => undefined);
  };

  return (
    <Sheet
      visible={props.visible}
      onClose={props.onClose}
      title={t(lang, 'doctorReport')}
      rtl={rtl}
      footer={<Button label={t(lang, 'reportShare')} icon="share-outline" onPress={share} />}
    >
      <Segmented
        options={REPORT_PERIODS.map((days) => ({
          value: String(days) as PeriodValue,
          label: t(lang, PERIOD_KEYS[String(days) as PeriodValue]),
        }))}
        value={period}
        onChange={setPeriod}
        rtl={rtl}
      />
      <Card soft style={styles.preview}>
        <AppText variant="caption" color={palette.inkSoft} rtl={rtl} style={styles.text}>
          {report}
        </AppText>
      </Card>
      <View style={{ height: space(2) }} />
    </Sheet>
  );
}

const styles = StyleSheet.create({
  preview: { marginTop: space(4), padding: space(4) },
  text: { lineHeight: 24 },
});
