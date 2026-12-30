import React from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';

import type { Person } from '../domain/types';
import { buildPersonDay, medEndDateKey, normalizeTimes } from '../domain/schedule';
import { isLowStockAt } from '../domain/stock';
import { nextAppointment } from '../domain/visits';
import {
  daysCountLabel,
  dosesStockLabel,
  formatDateKeyLabel,
  foodTimingLabel,
  formatTimeParts,
  formLabel,
  medsCountLabel,
  progressLabel,
  t,
} from '../i18n/strings';
import { useApp } from '../state/AppState';
import {
  AppText,
  Avatar,
  Button,
  Card,
  EmptyState,
  IconButton,
  PhoneLine,
  ProgressBar,
  SectionTitle,
  TimePill,
} from '../ui/components';
import { VisitStatusChip, VisitsSection } from '../ui/VisitsSection';
import { palette, radius, shadows, space, tint } from '../ui/theme';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export function PersonScreen(props: {
  person: Person;
  onEditPerson: () => void;
  onAddMed: () => void;
  onEditMed: (medId: string) => void;
  onBack: () => void;
  onAddVisit: () => void;
  onEditVisit: (visitId: string) => void;
  onOpenAnalytics: () => void;
  onOpenVisits: () => void;
  onOpenLabs: () => void;
}) {
  const app = useApp();
  const { lang, rtl } = app;
  const insets = useSafeAreaInsets();
  const meds = app.meds.filter((med) => med.personId === props.person.id);
  const appointment = nextAppointment(
    app.visits.filter((visit) => visit.personId === props.person.id),
    app.now,
  );
  const todayDay = buildPersonDay({
    person: props.person,
    meds: app.meds,
    log: app.log,
    dayKey: app.dayKey,
    now: app.now,
    graceMinutes: app.settings.graceMinutes,
  });
  const doneToday = todayDay.counts.taken + todayDay.counts.skipped;
  const todayRatio =
    todayDay.counts.total === 0 ? 0 : doneToday / todayDay.counts.total;

  return (
    <View style={styles.screen}>
      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: space(44) + insets.bottom }]}
        showsVerticalScrollIndicator={false}
      >
        <View style={[styles.topBar, { flexDirection: rtl ? 'row-reverse' : 'row' }]}>
          <IconButton
            name={rtl ? 'chevron-forward' : 'chevron-back'}
            onPress={props.onBack}
            tone="soft"
            accessibilityLabel={t(lang, 'cancel')}
          />
          <View style={{ flex: 1 }} />
          <IconButton
            name="stats-chart-outline"
            onPress={props.onOpenAnalytics}
            tone="soft"
            accessibilityLabel={t(lang, 'analytics')}
          />
          <IconButton
            name="create-outline"
            onPress={props.onEditPerson}
            tone="soft"
            accessibilityLabel={t(lang, 'editPerson')}
          />
        </View>

        <LinearGradient
          colors={[tint(props.person.color, 0.22), tint(props.person.color, 0.04)]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.profileCard}
        >
          <View style={[styles.profileRow, { flexDirection: rtl ? 'row-reverse' : 'row' }]}>
            <View style={styles.avatarHalo}>
              <Avatar name={props.person.name} color={props.person.color} size={68} />
            </View>
            <View style={{ flex: 1 }}>
              <AppText variant="title" rtl={rtl}>
                {props.person.name}
              </AppText>
              <AppText variant="caption" color={palette.inkSoft} rtl={rtl}>
                {medsCountLabel(lang, meds.length)}
              </AppText>
            </View>
          </View>
          {todayDay.counts.total > 0 ? (
            <View style={{ marginTop: space(4) }}>
              <View style={[styles.todayRow, { flexDirection: rtl ? 'row-reverse' : 'row' }]}>
                <AppText variant="caption" color={palette.inkSoft} rtl={rtl} style={{ flex: 1 }}>
                  {t(lang, 'todayTitle')}
                </AppText>
                <AppText variant="bodyStrong" rtl={rtl}>
                  {progressLabel(lang, todayDay.counts.remaining, todayDay.counts.total)}
                </AppText>
              </View>
              <View style={{ marginTop: space(2) }}>
                <ProgressBar
                  ratio={todayRatio}
                  color={props.person.color}
                  trackColor={tint(palette.white, 0.7)}
                  height={7}
                />
              </View>
            </View>
          ) : null}
        </LinearGradient>

        <Card style={{ marginBottom: space(3), padding: 0 }}>
          <Pressable
            accessibilityRole="button"
            onPress={props.onOpenLabs}
            style={[styles.recordRow, { flexDirection: rtl ? 'row-reverse' : 'row' }]}
          >
            <View style={styles.appointmentIcon}>
              <Ionicons name="flask-outline" size={20} color={palette.primary} />
            </View>
            <View style={{ flex: 1 }}>
              <AppText variant="bodyStrong" rtl={rtl}>
                {t(lang, 'labs')}
              </AppText>
              <AppText variant="tiny" color={palette.muted} rtl={rtl} style={{ marginTop: space(0.5) }}>
                {t(lang, 'labsEntryHint')}
              </AppText>
            </View>
            <Ionicons
              name={rtl ? 'chevron-back' : 'chevron-forward'}
              size={18}
              color={palette.muted}
            />
          </Pressable>
        </Card>

        <Card style={{ marginBottom: space(3), padding: 0 }}>
          <Pressable
            accessibilityRole="button"
            onPress={props.onOpenVisits}
            style={[styles.recordRow, { flexDirection: rtl ? 'row-reverse' : 'row' }]}
          >
            <View style={styles.appointmentIcon}>
              <Ionicons name="calendar-outline" size={20} color={palette.primary} />
            </View>
            <View style={{ flex: 1 }}>
              <AppText variant="bodyStrong" rtl={rtl}>
                {t(lang, 'visits')}
              </AppText>
              <AppText variant="tiny" color={palette.muted} rtl={rtl} style={{ marginTop: space(0.5) }}>
                {t(lang, 'visitsEntryHint')}
              </AppText>
            </View>
            <Ionicons
              name={rtl ? 'chevron-back' : 'chevron-forward'}
              size={18}
              color={palette.muted}
            />
          </Pressable>
        </Card>

        {appointment ? (
          <Card style={{ marginBottom: space(3), padding: space(4) }}>
            <View style={[styles.appointmentRow, { flexDirection: rtl ? 'row-reverse' : 'row' }]}>
              <View style={styles.appointmentIcon}>
                <Ionicons name="calendar" size={20} color={palette.primary} />
              </View>
              <View style={{ flex: 1 }}>
                <AppText variant="tiny" color={palette.muted} rtl={rtl}>
                  {t(lang, 'nextAppointmentLabel')}
                </AppText>
                <AppText variant="bodyStrong" rtl={rtl} numberOfLines={2}>
                  {appointment.doctor || appointment.specialty || t(lang, 'appointmentTitle')}
                </AppText>
                <AppText
                  variant="caption"
                  color={palette.muted}
                  rtl={rtl}
                  style={{ marginTop: space(0.5) }}
                >
                  {[
                    formatDateKeyLabel(appointment.dateKey, lang),
                    appointment.timeKey
                      ? `${formatTimeParts(appointment.timeKey, lang).clock} ${
                          formatTimeParts(appointment.timeKey, lang).period
                        }`
                      : null,
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </AppText>
                {appointment.phone ? (
                  <PhoneLine
                    phone={appointment.phone}
                    lang={lang}
                    rtl={rtl}
                    style={{ marginTop: space(1) }}
                  />
                ) : null}
              </View>
              <VisitStatusChip status={appointment.status} lang={lang} />
            </View>
          </Card>
        ) : null}

        {meds.length === 0 ? (
          <EmptyState
            icon="medkit-outline"
            title={t(lang, 'noMeds')}
            body={t(lang, 'noDosesScheduled')}
            rtl={rtl}
          />
        ) : (
          <>
            <SectionTitle rtl={rtl}>{t(lang, 'medications')}</SectionTitle>
            {meds.map((med) => {
              const times = normalizeTimes(med.times);
              const end = medEndDateKey(med);
              return (
                <Pressable
                  key={med.id}
                  onPress={() => props.onEditMed(med.id)}
                  accessibilityRole="button"
                  style={({ pressed }) => [
                    { marginBottom: space(3) },
                    pressed && { opacity: 0.8 },
                  ]}
                >
                  <Card style={styles.medCard}>
                    <View style={[styles.medTop, { flexDirection: rtl ? 'row-reverse' : 'row' }]}>
                      <View style={{ flex: 1 }}>
                        <AppText variant="headline" rtl={rtl}>
                          {med.name}
                        </AppText>
                        <AppText variant="caption" color={palette.muted} rtl={rtl}>
                          {[med.dose, formLabel(lang, med.form)]
                            .filter(Boolean)
                            .filter((part, index, all) => all.indexOf(part) === index)
                            .join(' · ')}
                        </AppText>
                      </View>
                      {med.dosesLeft !== null && isLowStockAt(med) ? (
                        <View
                          style={[
                            styles.badge,
                            {
                              backgroundColor:
                                med.dosesLeft === 0 ? palette.dangerTint : palette.warnTint,
                            },
                          ]}
                        >
                          <AppText
                            variant="tiny"
                            color={med.dosesLeft === 0 ? palette.danger : palette.warn}
                          >
                            {med.dosesLeft === 0
                              ? t(lang, 'stockEmptyBadge')
                              : dosesStockLabel(lang, med.dosesLeft)}
                          </AppText>
                        </View>
                      ) : null}
                    </View>

                    <View style={[styles.times, { flexDirection: rtl ? 'row-reverse' : 'row' }]}>
                      {times.map((time) => (
                        <TimePill key={time} timeKey={time} lang={lang} color={props.person.color} />
                      ))}
                    </View>

                    <View style={[styles.meta, { flexDirection: rtl ? 'row-reverse' : 'row' }]}>
                      <Ionicons name="calendar-outline" size={16} color={palette.muted} />
                      <AppText variant="tiny" color={palette.muted} rtl={rtl}>
                        {[
                          end ? daysCountLabel(lang, med.durationDays ?? 0) : t(lang, 'ongoing'),
                          foodTimingLabel(lang, med.foodTiming),
                          med.dosesLeft !== null && !isLowStockAt(med)
                            ? dosesStockLabel(lang, med.dosesLeft)
                            : null,
                        ]
                          .filter(Boolean)
                          .join(' · ')}
                      </AppText>
                    </View>
                  </Card>
                </Pressable>
              );
            })}
          </>
        )}

        <VisitsSection
          personId={props.person.id}
          onAdd={props.onAddVisit}
          onEdit={props.onEditVisit}
        />
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: space(4) + insets.bottom }]}>
        <Button label={t(lang, 'addMed')} icon="add" onPress={props.onAddMed} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: palette.bg },
  content: { padding: space(5), paddingBottom: space(32) },
  topBar: { alignItems: 'center', gap: space(2) },
  profileCard: {
    marginTop: space(2),
    marginBottom: space(5),
    padding: space(5),
    borderRadius: radius.card,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: palette.line,
  },
  profileRow: { alignItems: 'center', gap: space(4) },
  avatarHalo: {
    width: 84,
    height: 84,
    borderRadius: 42,
    backgroundColor: tint(palette.white, 0.6),
    alignItems: 'center',
    justifyContent: 'center',
  },
  todayRow: { alignItems: 'center', gap: space(2) },
  appointmentIcon: {
    width: 44,
    height: 44,
    borderRadius: radius.small,
    backgroundColor: palette.primaryTint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  medCard: { padding: space(4) },
  medTop: { alignItems: 'flex-start', gap: space(2) },
  badge: {
    borderRadius: radius.pill,
    paddingHorizontal: space(3),
    paddingVertical: space(1),
  },
  times: { flexWrap: 'wrap', gap: space(2), marginTop: space(3.5) },
  meta: { alignItems: 'center', gap: space(1.5), marginTop: space(3.5) },
  appointmentRow: { alignItems: 'center', gap: space(3) },
  recordRow: { alignItems: 'center', gap: space(3), padding: space(4) },
  footer: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: space(5),
    paddingTop: space(4),
    backgroundColor: palette.bg,
    ...shadows.card,
    shadowOffset: { width: 0, height: -4 },
  },
});
