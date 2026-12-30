import React, { useState } from 'react';
import { Pressable, Share, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Clipboard from 'expo-clipboard';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';

import { REPORT_PERIODS, buildDoctorReport } from '../domain/report';
import { buildReportHtml } from '../domain/reportHtml';
import { formatDateKeyLabel, t } from '../i18n/strings';
import { dateKeyOf } from '../domain/time';
import { useApp } from '../state/AppState';
import { AppText, Button, Card, Segmented, Sheet } from './components';
import { OptionSheet } from './OptionSheet';
import { palette, radius, space } from './theme';

type PeriodValue = '7' | '30' | '90';

const PERIOD_KEYS: Record<PeriodValue, 'last7' | 'last30' | 'last90'> = {
  '7': 'last7',
  '30': 'last30',
  '90': 'last90',
};

/** Everyone in the app, chosen on purpose. */
const EVERYONE = 'everyone';

/**
 * The report as the doctor will receive it: the same text that goes out on
 * Share, so what he reads on screen is exactly what he sends.
 *
 * It opens on one person - the one he was looking at, or the first one - because
 * a doctor's report is about one patient, and sending a file that quietly holds
 * the whole household is the mistake that matters here. "Everyone" is still
 * there, but it is a choice he makes, and the sheet says so while it is chosen.
 */
export function DoctorReportSheet(props: {
  visible: boolean;
  onClose: () => void;
  /** Opens on this person; every person when omitted and nobody is on file. */
  personId?: string;
}) {
  const app = useApp();
  const { lang, rtl } = app;
  const [period, setPeriod] = useState<PeriodValue>('30');
  const [picking, setPicking] = useState(false);
  const [selection, setSelection] = useState<string>(
    props.personId ?? app.people[0]?.id ?? EVERYONE,
  );
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const [problem, setProblem] = useState<string | null>(null);

  const chosen = app.people.find((person) => person.id === selection) ?? null;
  const people = chosen ? [chosen] : app.people;
  const periodLabel = t(lang, PERIOD_KEYS[period]);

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

  const subject = `${chosen ? chosen.name : t(lang, 'reportEveryone')} · ${periodLabel}`;

  const share = () => {
    void Share.share({ message: report }).catch(() => undefined);
  };

  const sharePdf = async () => {
    setBusy(true);
    setProblem(null);
    setNote(null);
    try {
      const html = buildReportHtml({
        lang,
        appName: t(lang, 'appName'),
        title: t(lang, 'doctorReport'),
        subject,
        body: report,
        footer: `${t(lang, 'appName')} · ${formatDateKeyLabel(dateKeyOf(app.now), lang)}`,
      });
      const file = await Print.printToFileAsync({ html });
      await Sharing.shareAsync(file.uri, {
        mimeType: 'application/pdf',
        UTI: 'com.adobe.pdf',
        dialogTitle: t(lang, 'reportSharePdf'),
      });
    } catch {
      setProblem(t(lang, 'reportPdfFailed'));
    } finally {
      setBusy(false);
    }
  };

  const copy = async () => {
    setProblem(null);
    try {
      await Clipboard.setStringAsync(report);
      setNote(t(lang, 'reportCopied'));
    } catch {
      setProblem(t(lang, 'reportCopyFailed'));
    }
  };

  return (
    <Sheet
      visible={props.visible}
      onClose={props.onClose}
      title={t(lang, 'doctorReport')}
      rtl={rtl}
      footer={
        <View>
          <Button
            label={t(lang, 'reportSharePdf')}
            icon="document-text-outline"
            onPress={() => void sharePdf()}
            disabled={busy}
          />
          <View style={[styles.footerRow, { flexDirection: rtl ? 'row-reverse' : 'row' }]}>
            <Button
              label={t(lang, 'reportCopy')}
              icon="copy-outline"
              variant="tonal"
              compact
              onPress={() => void copy()}
              style={{ flex: 1 }}
            />
            <Button
              label={t(lang, 'reportShareText')}
              icon="share-outline"
              variant="ghost"
              compact
              onPress={share}
              style={{ flex: 1 }}
            />
          </View>
        </View>
      }
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t(lang, 'reportFor')}
        onPress={() => setPicking(true)}
        style={({ pressed }) => [
          styles.personRow,
          { flexDirection: rtl ? 'row-reverse' : 'row', opacity: pressed ? 0.75 : 1 },
        ]}
      >
        <Ionicons
          name={chosen ? 'person-outline' : 'people-outline'}
          size={18}
          color={chosen ? palette.primary : palette.danger}
        />
        <AppText variant="caption" color={palette.muted} rtl={rtl}>
          {t(lang, 'reportFor')}
        </AppText>
        <AppText
          variant="bodyStrong"
          color={chosen ? palette.ink : palette.danger}
          rtl={rtl}
          style={{ flex: 1 }}
          numberOfLines={1}
        >
          {chosen ? chosen.name : t(lang, 'reportEveryone')}
        </AppText>
        <Ionicons name={rtl ? 'chevron-back' : 'chevron-forward'} size={16} color={palette.muted} />
      </Pressable>

      {chosen ? null : (
        <View style={[styles.warning, { flexDirection: rtl ? 'row-reverse' : 'row' }]}>
          <Ionicons name="alert-circle" size={16} color={palette.danger} />
          <AppText variant="tiny" color={palette.danger} rtl={rtl} style={{ flex: 1 }}>
            {t(lang, 'reportEveryoneWarning')}
          </AppText>
        </View>
      )}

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
      {note ? (
        <AppText variant="tiny" color={palette.primary} rtl={rtl} style={{ marginTop: space(3) }}>
          {note}
        </AppText>
      ) : null}
      {problem ? (
        <AppText variant="tiny" color={palette.danger} rtl={rtl} style={{ marginTop: space(3) }}>
          {problem}
        </AppText>
      ) : null}
      <View style={{ height: space(2) }} />

      <OptionSheet
        visible={picking}
        title={t(lang, 'reportFor')}
        onClose={() => setPicking(false)}
        rtl={rtl}
        options={[
          {
            key: EVERYONE,
            label: t(lang, 'reportEveryone'),
            hint: t(lang, 'reportEveryoneHint'),
            icon: 'people-outline',
            onPress: () => setSelection(EVERYONE),
          },
          ...app.people.map((person) => ({
            key: person.id,
            label: person.name,
            icon: 'person-outline' as const,
            onPress: () => setSelection(person.id),
          })),
        ]}
      />
    </Sheet>
  );
}

const styles = StyleSheet.create({
  preview: { marginTop: space(4), padding: space(4) },
  text: { lineHeight: 24 },
  footerRow: { gap: space(2), marginTop: space(2) },
  personRow: {
    alignItems: 'center',
    backgroundColor: palette.surfaceSoft,
    borderRadius: radius.control,
    gap: space(2),
    marginBottom: space(3),
    paddingHorizontal: space(4),
    paddingVertical: space(3.5),
  },
  warning: {
    alignItems: 'center',
    backgroundColor: palette.dangerTint,
    borderRadius: radius.control,
    gap: space(2),
    marginBottom: space(3),
    paddingHorizontal: space(3),
    paddingVertical: space(2),
  },
});
