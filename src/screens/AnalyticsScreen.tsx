import React, { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { DayStats, PersonStats, TimeBucket } from '../domain/analytics';
import { buildAnalytics } from '../domain/analytics';
import { formatDateKeyLabel, formatTimeParts, t } from '../i18n/strings';
import { useApp } from '../state/AppState';
import {
  MetaLine,
  AppText,
  Avatar,
  Button,
  Card,
  EmptyState,
  ProgressBar,
  ProgressRing,
  SectionTitle,
  PageHeader,
} from '../ui/components';
import { useRtl } from '../ui/direction';
import { DoctorReportSheet } from '../ui/DoctorReportSheet';
import { PersonFilter } from '../ui/PersonFilter';
import { gradients, palette, radius, shadows, space, tint } from '../ui/theme';

const BUCKET_KEYS: Record<TimeBucket, 'bucketMorning' | 'bucketAfternoon' | 'bucketEvening' | 'bucketNight'> = {
  morning: 'bucketMorning',
  afternoon: 'bucketAfternoon',
  evening: 'bucketEvening',
  night: 'bucketNight',
};

function percent(value: number): string {
  return `${Math.round(value * 100)}%`;
}

export function AnalyticsScreen() {
  const app = useApp();
  const { lang, rtl } = app;
  const insets = useSafeAreaInsets();
  const [reporting, setReporting] = useState(false);
  const [personId, setPersonId] = useState<string | null>(null);

  const selectedPerson = personId
    ? app.people.find((person) => person.id === personId) ?? null
    : null;
  const people = selectedPerson ? [selectedPerson] : app.people;
  const meds = selectedPerson
    ? app.meds.filter((med) => med.personId === selectedPerson.id)
    : app.meds;
  const personMedIds = new Set(meds.map((med) => med.id));
  const log = selectedPerson
    ? app.log.filter((entry) => personMedIds.has(entry.medicationId))
    : app.log;

  const report = buildAnalytics({
    people,
    meds,
    log,
    now: app.now,
    graceMinutes: app.settings.graceMinutes,
    days: 30,
  });

  const chart = report.daily.slice(0, 14).reverse();
  const maxTotal = Math.max(1, ...chart.map((day) => day.counts.taken + day.counts.missed));
  const totalMisses = report.buckets.reduce((sum, bucket) => sum + bucket.missed, 0);

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={[styles.content, { paddingBottom: space(32) + insets.bottom }]}
      showsVerticalScrollIndicator={false}
    >
      <PageHeader title={t(lang, 'analytics')} />

      {app.people.length > 1 ? (
        <View style={{ marginBottom: space(4) }}>
          <PersonFilter value={personId} onChange={setPersonId} />
        </View>
      ) : null}

      {report.hasHistory ? (
        <Button
          label={t(lang, 'doctorReport')}
          icon="document-text-outline"
          variant="tonal"
          onPress={() => setReporting(true)}
        />
      ) : null}

      {!report.hasHistory ? (
        <EmptyState
          icon="stats-chart-outline"
          title={t(lang, 'analyticsEmptyTitle')}
          body={t(lang, 'analyticsEmptyBody')}
          rtl={rtl}
        />
      ) : (
        <>
          <View style={styles.heroShadow}>
          <LinearGradient
            colors={gradients.primary}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.heroCard}
          >
            <View style={styles.heroOrb} pointerEvents="none" />
            <View style={[styles.heroTop, { flexDirection: rtl ? 'row-reverse' : 'row' }]}>
              <View style={{ flex: 1 }}>
                <AppText variant="caption" color={tint(palette.white, 0.8)} rtl={rtl}>
                  {t(lang, 'last7')}
                </AppText>
                <AppText variant="display" color={palette.white} rtl={rtl} style={styles.bigNumber}>
                  {percent(report.last7.adherence)}
                </AppText>
                <AppText variant="caption" color={tint(palette.white, 0.8)} rtl={rtl}>
                  {t(lang, 'adherence')}
                </AppText>
              </View>
              <ProgressRing
                progress={report.last7.adherence}
                size={92}
                strokeWidth={9}
                color={palette.white}
                trackColor={tint(palette.white, 0.24)}
              >
                <Ionicons name="trending-up" size={30} color={palette.white} />
              </ProgressRing>
            </View>
            <View style={[styles.statRow, { flexDirection: rtl ? 'row-reverse' : 'row' }]}>
              <Stat
                value={report.last7.counts.taken}
                label={t(lang, 'takenShort')}
                color={palette.white}
                bg={tint(palette.white, 0.14)}
                labelColor={tint(palette.white, 0.78)}
              />
              <Stat
                value={report.last7.counts.missed}
                label={t(lang, 'missedShort')}
                color={palette.white}
                bg={tint(palette.white, 0.14)}
                labelColor={tint(palette.white, 0.78)}
              />
              <Stat
                value={report.last7.counts.skipped}
                label={t(lang, 'skippedShort')}
                color={palette.white}
                bg={tint(palette.white, 0.14)}
                labelColor={tint(palette.white, 0.78)}
              />
            </View>
          </LinearGradient>
          </View>

          <View style={[styles.twoUp, { flexDirection: rtl ? 'row-reverse' : 'row' }]}>
            <Card style={styles.halfCard}>
              <AppText variant="caption" color={palette.muted} rtl={rtl}>
                {t(lang, 'today')}
              </AppText>
              <AppText variant="title" style={{ marginTop: space(1) }}>
                {percent(report.today.adherence)}
              </AppText>
              <AppText variant="tiny" color={palette.muted} rtl={rtl}>
                {`${report.today.counts.taken} ${t(lang, 'takenShort')} · ${report.today.counts.missed} ${t(lang, 'missedShort')}`}
              </AppText>
            </Card>
            <Card style={styles.halfCard}>
              <AppText variant="caption" color={palette.muted} rtl={rtl}>
                {t(lang, 'last30')}
              </AppText>
              <AppText variant="title" style={{ marginTop: space(1) }}>
                {percent(report.last30.adherence)}
              </AppText>
              <AppText variant="tiny" color={palette.muted} rtl={rtl}>
                {`${report.last30.counts.taken} ${t(lang, 'takenShort')} · ${report.last30.counts.missed} ${t(lang, 'missedShort')}`}
              </AppText>
            </Card>
          </View>

          <SectionTitle rtl={rtl}>{t(lang, 'last14')}</SectionTitle>
          <Card>
            {/* The chart follows the reading direction: in Arabic the timeline starts
                at the right with the oldest day and walks left towards today, so the
                bars read the same way the rest of the screen does. English keeps
                oldest on the left. */}
            <View style={[styles.chart, { flexDirection: rtl ? 'row-reverse' : 'row' }]}>
              {chart.map((day) => {
                const takenHeight = Math.round((day.counts.taken / maxTotal) * 96);
                const missedHeight = Math.round((day.counts.missed / maxTotal) * 96);
                return (
                  <View key={day.dateKey} style={styles.barColumn}>
                    <View style={styles.barTrack}>
                      <View
                        style={[
                          styles.barSegment,
                          { height: Math.max(missedHeight, day.counts.missed > 0 ? 3 : 0), backgroundColor: palette.danger },
                        ]}
                      />
                      <View
                        style={[
                          styles.barSegment,
                          { height: Math.max(takenHeight, day.counts.taken > 0 ? 3 : 0), backgroundColor: palette.primary },
                        ]}
                      />
                    </View>
                    <AppText variant="tiny" color={palette.muted} style={styles.barLabel}>
                      {day.dateKey.slice(8)}
                    </AppText>
                  </View>
                );
              })}
            </View>
            <View style={[styles.legend, { flexDirection: rtl ? 'row-reverse' : 'row' }]}>
              <Legend color={palette.primary} label={t(lang, 'takenShort')} />
              <Legend color={palette.danger} label={t(lang, 'missedShort')} />
            </View>
          </Card>

          {selectedPerson ? null : (
            <>
              <SectionTitle rtl={rtl}>{t(lang, 'perPerson')}</SectionTitle>
              <Card>
                {report.people.map((item, index) => (
                  <PersonRow
                    key={item.person.id}
                    item={item}
                    first={index === 0}
                    lang={lang}
                    rtl={rtl}
                  />
                ))}
              </Card>
            </>
          )}

          <SectionTitle rtl={rtl}>{t(lang, 'byTimeOfDay')}</SectionTitle>
          <Card>
            {totalMisses === 0 ? (
              <AppText variant="caption" color={palette.muted} rtl={rtl}>
                {t(lang, 'noMissesYet')}
              </AppText>
            ) : (
              report.buckets.map((bucket, index) => (
                <View
                  key={bucket.bucket}
                  style={[
                    styles.bucketRow,
                    index > 0 ? { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: palette.line } : null,
                  ]}
                >
                  <View style={[styles.bucketTop, { flexDirection: rtl ? 'row-reverse' : 'row' }]}>
                    <AppText variant="bodyStrong" rtl={rtl} style={{ flex: 1 }}>
                      {t(lang, BUCKET_KEYS[bucket.bucket])}
                    </AppText>
                    <AppText variant="caption" color={palette.muted} rtl={rtl}>
                      {t(lang, 'ofTotal', { done: bucket.missed, total: bucket.total })}
                    </AppText>
                  </View>
                  <View style={{ marginTop: space(2) }}>
                    <ProgressBar
                      ratio={bucket.total === 0 ? 0 : bucket.missed / bucket.total}
                      color={palette.danger}
                      height={7}
                    />
                  </View>
                </View>
              ))
            )}
          </Card>

          <SectionTitle rtl={rtl}>{t(lang, 'history')}</SectionTitle>
          {report.daily.map((day, index) => (
            <DayRow key={day.dateKey} day={day} first={index === 0} lang={lang} rtl={rtl} />
          ))}
        </>
      )}

      <DoctorReportSheet
        key={personId ?? 'everyone'}
        visible={reporting}
        personId={personId ?? undefined}
        onClose={() => setReporting(false)}
      />
    </ScrollView>
  );
}

function Stat(props: {
  value: number;
  label: string;
  color: string;
  bg: string;
  labelColor?: string;
}) {
  return (
    <View style={[styles.stat, { backgroundColor: props.bg }]}>
      <AppText variant="title" color={props.color} style={{ textAlign: 'center' }}>
        {props.value}
      </AppText>
      <AppText variant="tiny" color={props.labelColor ?? palette.muted} style={{ textAlign: 'center' }}>
        {props.label}
      </AppText>
    </View>
  );
}

function Legend(props: { color: string; label: string }) {
  const rtl = useRtl();
  return (
    <View style={[styles.legendItem, { flexDirection: rtl ? 'row-reverse' : 'row' }]}>
      <View style={[styles.legendDot, { backgroundColor: props.color }]} />
      <AppText variant="tiny" color={palette.muted}>
        {props.label}
      </AppText>
    </View>
  );
}

function PersonRow(props: {
  item: PersonStats;
  first: boolean;
  lang: 'ar' | 'en';
  rtl: boolean;
}) {
  const { item, lang, rtl } = props;
  return (
    <View
      style={[
        styles.personRow,
        !props.first ? { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: palette.line } : null,
      ]}
    >
      <View style={[styles.personTop, { flexDirection: rtl ? 'row-reverse' : 'row' }]}>
        <Avatar name={item.person.name} color={item.person.color} size={40} />
        <View style={{ flex: 1 }}>
          <AppText variant="bodyStrong" rtl={rtl}>
            {item.person.name}
          </AppText>
          <AppText variant="tiny" color={palette.muted} rtl={rtl}>
            {item.worstDay
              ? t(lang, 'worstDay', {
                  date: formatDateKeyLabel(item.worstDay.dateKey, lang),
                  n: item.worstDay.missed,
                })
              : t(lang, 'noWorstDay')}
          </AppText>
        </View>
        <AppText variant="title" color={item.person.color}>
          {percent(item.adherence)}
        </AppText>
      </View>
      <View style={{ marginTop: space(2.5) }}>
        <ProgressBar ratio={item.adherence} color={item.person.color} height={7} />
      </View>
    </View>
  );
}

function DayRow(props: { day: DayStats; first: boolean; lang: 'ar' | 'en'; rtl: boolean }) {
  const { day, lang, rtl } = props;
  return (
    <Card style={{ marginBottom: space(3), padding: space(4) }}>
      <View style={[styles.dayTop, { flexDirection: rtl ? 'row-reverse' : 'row' }]}>
        <AppText variant="bodyStrong" rtl={rtl} style={{ flex: 1 }}>
          {formatDateKeyLabel(day.dateKey, lang)}
        </AppText>
        <AppText variant="tiny" color={palette.success}>
          {`${day.counts.taken} ${t(lang, 'takenShort')}`}
        </AppText>
        <AppText variant="tiny" color={palette.danger}>
          {`${day.counts.missed} ${t(lang, 'missedShort')}`}
        </AppText>
        <AppText variant="tiny" color={palette.muted}>
          {`${day.counts.skipped} ${t(lang, 'skippedShort')}`}
        </AppText>
      </View>

      {day.missedDoses.length === 0 ? (
        <AppText variant="tiny" color={palette.muted} rtl={rtl} style={{ marginTop: space(2) }}>
          {t(lang, 'noMissesYet')}
        </AppText>
      ) : (
        <View style={{ marginTop: space(2), gap: space(1.5) }}>
          {day.missedDoses.slice(0, 4).map((missed) => {
            const parts = formatTimeParts(missed.timeKey, lang);
            return (
              <View
                key={`${missed.dateKey}-${missed.medName}-${missed.timeKey}`}
                style={[styles.missedRow, { flexDirection: rtl ? 'row-reverse' : 'row' }]}
              >
                <View style={[styles.missedDot, { backgroundColor: tint(missed.personColor, 0.5) }]} />
                <View style={{ flex: 1 }}>
                  <MetaLine
                    rtl={rtl}
                    variant="tiny"
                    color={palette.inkSoft}
                    parts={[missed.medName, missed.personName]}
                  />
                </View>
                <AppText variant="tiny" color={palette.muted}>
                  {`${parts.clock} ${parts.period}`}
                </AppText>
              </View>
            );
          })}
        </View>
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: palette.bg },
  content: { padding: space(5), paddingBottom: space(32) },
  heroShadow: {
    marginTop: space(5),
    borderRadius: radius.card,
    ...shadows.floating,
  },
  heroCard: {
    padding: space(5),
    borderRadius: radius.card,
    overflow: 'hidden',
  },
  heroOrb: {
    position: 'absolute',
    width: 190,
    height: 190,
    borderRadius: 95,
    backgroundColor: tint(palette.white, 0.08),
    top: -80,
    end: -50,
  },
  heroTop: { alignItems: 'center', gap: space(3) },
  bigNumber: { fontSize: 48, lineHeight: 56, marginTop: space(1) },
  statRow: { marginTop: space(5), gap: space(2) },
  stat: {
    flex: 1,
    alignItems: 'center',
    borderRadius: radius.small,
    paddingVertical: space(2.5),
    paddingHorizontal: space(1),
  },
  twoUp: { gap: space(3), marginTop: space(3) },
  halfCard: { flex: 1, padding: space(4) },
  chart: {
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: space(1),
  },
  barColumn: { flex: 1, alignItems: 'center' },
  barTrack: {
    height: 104,
    width: 14,
    justifyContent: 'flex-end',
    alignItems: 'center',
    gap: 2,
    borderRadius: 7,
    backgroundColor: palette.surfaceSoft,
    overflow: 'hidden',
    paddingBottom: 0,
  },
  barSegment: { width: 14, borderRadius: 0 },
  barLabel: { marginTop: space(2) },
  legend: { gap: space(4), marginTop: space(4) },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: space(1.5) },
  legendDot: { width: 8, height: 8, borderRadius: 4 },
  personRow: { paddingVertical: space(3) },
  personTop: { alignItems: 'center', gap: space(3) },
  bucketRow: { paddingVertical: space(3) },
  bucketTop: { alignItems: 'center' },
  dayTop: { alignItems: 'center', gap: space(2.5) },
  missedRow: { alignItems: 'center', gap: space(2) },
  missedDot: { width: 8, height: 8, borderRadius: 4 },
});
