import React, { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { Person } from '../domain/types';
import { adherenceStreak, buildAnalytics, type TimeBucket } from '../domain/analytics';
import { formatDateKeyLabel, t } from '../i18n/strings';
import { useApp } from '../state/AppState';
import {
  AppText,
  Avatar,
  Button,
  Card,
  EmptyState,
  IconButton,
  ProgressBar,
  ProgressRing,
  SectionTitle,
} from '../ui/components';
import { DoctorReportSheet } from '../ui/DoctorReportSheet';
import { palette, radius, space, tint } from '../ui/theme';

const BUCKET_KEYS: Record<TimeBucket, 'bucketMorning' | 'bucketAfternoon' | 'bucketEvening' | 'bucketNight'> = {
  morning: 'bucketMorning',
  afternoon: 'bucketAfternoon',
  evening: 'bucketEvening',
  night: 'bucketNight',
};

export function PersonAnalyticsScreen(props: { person: Person; onBack: () => void }) {
  const app = useApp();
  const { lang, rtl } = app;
  const insets = useSafeAreaInsets();
  const [reporting, setReporting] = useState(false);

  const report = buildAnalytics({
    people: [props.person],
    meds: app.meds,
    log: app.log,
    now: app.now,
    graceMinutes: app.settings.graceMinutes,
    days: 30,
  });
  const streak = adherenceStreak(report.daily);
  const visits = app.visits.filter((visit) => visit.personId === props.person.id);
  const totalMisses = report.buckets.reduce((sum, bucket) => sum + bucket.missed, 0);

  return (
    <View style={styles.screen}>
      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: space(32) + insets.bottom }]}
        showsVerticalScrollIndicator={false}
      >
        <View style={[styles.topBar, { flexDirection: rtl ? 'row-reverse' : 'row' }]}>
          <IconButton
            name={rtl ? 'chevron-forward' : 'chevron-back'}
            tone="soft"
            onPress={props.onBack}
            accessibilityLabel={t(lang, 'backToPerson')}
          />
        </View>

        <View style={styles.profile}>
          <View style={[styles.avatarHalo, { backgroundColor: tint(props.person.color, 0.12) }]}>
            <Avatar name={props.person.name} color={props.person.color} size={64} />
          </View>
          <AppText variant="title" rtl={rtl} style={{ marginTop: space(3), textAlign: 'center' }}>
            {t(lang, 'personAnalytics', { name: props.person.name })}
          </AppText>
        </View>

        {report.hasHistory ? (
          <Button
            label={t(lang, 'doctorReport')}
            icon="document-text-outline"
            variant="tonal"
            onPress={() => setReporting(true)}
            style={{ marginBottom: space(5) }}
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
            <View style={[styles.twoUp, { flexDirection: rtl ? 'row-reverse' : 'row' }]}>
              <Card style={styles.halfCard}>
                <AppText variant="caption" color={palette.muted} rtl={rtl}>
                  {t(lang, 'last7')}
                </AppText>
                <View style={[styles.ringRow, { flexDirection: rtl ? 'row-reverse' : 'row' }]}>
                  <ProgressRing
                    progress={report.last7.adherence}
                    size={54}
                    strokeWidth={6}
                    color={props.person.color}
                  >
                    <Ionicons name="checkmark" size={20} color={props.person.color} />
                  </ProgressRing>
                  <AppText variant="title">
                    {`${Math.round(report.last7.adherence * 100)}%`}
                  </AppText>
                </View>
              </Card>
              <Card style={styles.halfCard}>
                <AppText variant="caption" color={palette.muted} rtl={rtl}>
                  {t(lang, 'last30')}
                </AppText>
                <View style={[styles.ringRow, { flexDirection: rtl ? 'row-reverse' : 'row' }]}>
                  <ProgressRing
                    progress={report.last30.adherence}
                    size={54}
                    strokeWidth={6}
                    color={props.person.color}
                  >
                    <Ionicons name="calendar" size={18} color={props.person.color} />
                  </ProgressRing>
                  <AppText variant="title">
                    {`${Math.round(report.last30.adherence * 100)}%`}
                  </AppText>
                </View>
              </Card>
            </View>

            <View style={[styles.twoUp, { flexDirection: rtl ? 'row-reverse' : 'row' }]}>
              <Card style={styles.halfCard}>
                <View style={[styles.statRow, { flexDirection: rtl ? 'row-reverse' : 'row' }]}>
                  <View style={[styles.statIcon, { backgroundColor: palette.warnTint }]}>
                    <Ionicons name="flame-outline" size={18} color={palette.warn} />
                  </View>
                  <AppText variant="caption" color={palette.muted} rtl={rtl}>
                    {t(lang, 'streak')}
                  </AppText>
                </View>
                <AppText variant="title" style={{ marginTop: space(2) }}>
                  {streak === 1 ? t(lang, 'oneDay') : t(lang, 'daysShort', { n: streak })}
                </AppText>
              </Card>
              <Card style={styles.halfCard}>
                <View style={[styles.statRow, { flexDirection: rtl ? 'row-reverse' : 'row' }]}>
                  <View style={styles.statIcon}>
                    <Ionicons name="document-text-outline" size={18} color={palette.primary} />
                  </View>
                  <AppText variant="caption" color={palette.muted} rtl={rtl}>
                    {t(lang, 'visitsCountLabel')}
                  </AppText>
                </View>
                <AppText variant="title" style={{ marginTop: space(2) }}>
                  {visits.length}
                </AppText>
              </Card>
            </View>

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
            {report.daily.slice(0, 7).map((day) => (
              <Card key={day.dateKey} style={{ marginBottom: space(3), padding: space(4) }}>
                <View style={[styles.bucketTop, { flexDirection: rtl ? 'row-reverse' : 'row' }]}>
                  <AppText variant="bodyStrong" rtl={rtl} style={{ flex: 1 }}>
                    {formatDateKeyLabel(day.dateKey, lang)}
                  </AppText>
                  <AppText variant="tiny" color={palette.success}>
                    {`${day.counts.taken} ${t(lang, 'takenShort')}`}
                  </AppText>
                  <AppText variant="tiny" color={palette.danger}>
                    {`${day.counts.missed} ${t(lang, 'missedShort')}`}
                  </AppText>
                </View>
              </Card>
            ))}
          </>
        )}
      </ScrollView>

      <DoctorReportSheet
        visible={reporting}
        onClose={() => setReporting(false)}
        personId={props.person.id}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: palette.bg },
  content: { padding: space(5), paddingBottom: space(32) },
  topBar: { alignItems: 'center' },
  profile: { alignItems: 'center', marginBottom: space(5) },
  avatarHalo: { width: 88, height: 88, borderRadius: 44, alignItems: 'center', justifyContent: 'center' },
  twoUp: { gap: space(3), marginBottom: space(3) },
  halfCard: { flex: 1, padding: space(4) },
  ringRow: { alignItems: 'center', gap: space(2.5), marginTop: space(3) },
  statRow: { alignItems: 'center', gap: space(2) },
  statIcon: {
    width: 32,
    height: 32,
    borderRadius: radius.small,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: palette.primaryTint,
  },
  bucketRow: { paddingVertical: space(3) },
  bucketTop: { alignItems: 'center', gap: space(2.5) },
});
