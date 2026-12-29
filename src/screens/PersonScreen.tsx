import React from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import type { Person } from '../domain/types';
import { medEndDateKey, normalizeTimes } from '../domain/schedule';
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
  TimePill,
} from '../ui/components';
import { VisitStatusChip, VisitsSection } from '../ui/VisitsSection';
import { palette, radius, space } from '../ui/theme';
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
}) {
  const app = useApp();
  const { lang, rtl } = app;
  const insets = useSafeAreaInsets();
  const meds = app.meds.filter((med) => med.personId === props.person.id);
  const appointment = nextAppointment(
    app.visits.filter((visit) => visit.personId === props.person.id),
    app.now,
  );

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

        <View style={styles.profile}>
          <Avatar name={props.person.name} color={props.person.color} size={76} />
          <AppText variant="title" rtl={rtl} style={{ marginTop: space(3) }}>
            {props.person.name}
          </AppText>
          <AppText variant="caption" color={palette.muted} rtl={rtl}>
            {medsCountLabel(lang, meds.length)}
          </AppText>
        </View>

        {appointment ? (
          <Card style={{ marginBottom: space(3) }}>
            <View style={[styles.appointmentRow, { flexDirection: rtl ? 'row-reverse' : 'row' }]}>
              <Ionicons name="calendar" size={20} color={palette.primary} />
              <View style={{ flex: 1 }}>
                <AppText variant="caption" color={palette.muted} rtl={rtl}>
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
          meds.map((med) => {
            const times = normalizeTimes(med.times);
            const end = medEndDateKey(med);
            return (
              <Pressable
                key={med.id}
                onPress={() => props.onEditMed(med.id)}
                accessibilityRole="button"
                style={{ marginBottom: space(3) }}
              >
                <Card>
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
                        med.dosesLeft !== null && !isLowStock(med)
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
          })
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
  topBar: { alignItems: 'center' },
  profile: { alignItems: 'center', marginTop: space(2), marginBottom: space(6) },
  medTop: { alignItems: 'flex-start', gap: space(2) },
  badge: {
    backgroundColor: palette.warnTint,
    borderRadius: radius.pill,
    paddingHorizontal: space(3),
    paddingVertical: space(1),
  },
  times: { flexWrap: 'wrap', gap: space(2), marginTop: space(4) },
  meta: { alignItems: 'center', gap: space(1.5), marginTop: space(4) },
  appointmentRow: { alignItems: 'center', gap: space(3) },
  footer: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    padding: space(5),
    paddingBottom: space(8),
    backgroundColor: palette.bg,
  },
});
