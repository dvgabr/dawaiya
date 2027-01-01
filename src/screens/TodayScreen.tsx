import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';

import type { DoseItem, PersonDay } from '../domain/types';
import { buildDayPlan, nextDose } from '../domain/schedule';
import { isLowStockAt } from '../domain/stock';
import { nextAppointment } from '../domain/visits';
import {
  dosesStockLabel,
  formatDateKeyLabel,
  formatTimeParts,
  missedCountLabel,
  progressLabel,
  t,
} from '../i18n/strings';
import { useApp } from '../state/AppState';
import {
  AppText,
  Avatar,
  Card,
  EmptyState,
  PhoneLine,
  ProgressRing,
  RoundCheck,
  StatusLabel,
  TimePill,
} from '../ui/components';
import { DoseActionsSheet } from '../ui/DoseActionsSheet';
import { gradients, palette, radius, shadows, space, tint } from '../ui/theme';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { PersonPickerSheet } from '../ui/PersonPickerSheet';

export function TodayScreen(props: {
  onOpenPerson: (personId: string) => void;
  onAddPerson: () => void;
  onQuickAdd: (personId: string) => void;
}) {
  const app = useApp();
  const { lang, rtl } = app;
  const insets = useSafeAreaInsets();
  const [selected, setSelected] = useState<DoseItem | null>(null);
  const [picking, setPicking] = useState(false);

  const plan = buildDayPlan({
    people: app.people,
    meds: app.meds,
    log: app.log,
    dayKey: app.dayKey,
    now: app.now,
    graceMinutes: app.settings.graceMinutes,
  });
  const next = nextDose(plan, app.now);
  const appointment = nextAppointment(app.visits, app.now);
  const appointmentPerson = appointment
    ? app.people.find((person) => person.id === appointment.personId)
    : undefined;
  const appointmentTime = appointment?.timeKey
    ? formatTimeParts(appointment.timeKey, lang)
    : null;
  const taken = plan.reduce((sum, day) => sum + day.counts.taken, 0);
  const missed = plan.reduce((sum, day) => sum + day.counts.missed, 0);
  const remaining = plan.reduce((sum, day) => sum + day.counts.remaining, 0);
  const total = plan.reduce((sum, day) => sum + day.counts.total, 0);
  const nextParts = next ? formatTimeParts(next.occurrence.timeKey, lang) : null;

  return (
    <View style={styles.screen}>
      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: space(32) + insets.bottom }]}
        showsVerticalScrollIndicator={false}
      >
        <View style={[styles.headerRow, { flexDirection: rtl ? 'row-reverse' : 'row' }]}>
          <View style={{ flex: 1 }}>
            <AppText variant="caption" color={palette.muted} rtl={rtl}>
              {formatDateKeyLabel(app.dayKey, lang)}
            </AppText>
            <AppText variant="display" rtl={rtl} style={{ marginTop: space(1) }}>
              {t(lang, 'todayTitle')}
            </AppText>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t(lang, 'quickAdd')}
            onPress={() => {
              if (app.people.length === 0) props.onAddPerson();
              else setPicking(true);
            }}
            style={({ pressed }) => [styles.addButton, { opacity: pressed ? 0.85 : 1 }]}
          >
            <LinearGradient
              colors={gradients.primary}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.addButtonInner}
            >
              <Ionicons name="add" size={28} color={palette.white} />
            </LinearGradient>
          </Pressable>
        </View>

        {app.permission && !app.permission.granted ? (
          <View style={[styles.banner, { flexDirection: rtl ? 'row-reverse' : 'row' }]}>
            <Ionicons name="notifications-off-outline" size={20} color={palette.warn} />
            <AppText variant="caption" color={palette.warn} rtl={rtl} style={{ flex: 1 }}>
              {t(lang, 'notificationsDenied')}
            </AppText>
          </View>
        ) : null}

        {total > 0 ? (
          <View style={styles.heroShadow}>
          <LinearGradient
            colors={gradients.primary}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.hero}
          >
            <View style={styles.heroOrbBig} pointerEvents="none" />
            <View style={styles.heroOrbSmall} pointerEvents="none" />
            <View style={[styles.heroTop, { flexDirection: rtl ? 'row-reverse' : 'row' }]}>
              <View style={{ flex: 1 }}>
                <AppText variant="caption" color={tint(palette.white, 0.8)} rtl={rtl}>
                  {t(lang, 'takenToday')}
                </AppText>
                <View style={[styles.heroCountRow, { flexDirection: rtl ? 'row-reverse' : 'row' }]}>
                  <AppText variant="display" color={palette.white} rtl={rtl} style={styles.heroNumber}>
                    {taken}
                  </AppText>
                  <View style={styles.heroTotal}>
                    <AppText
                      variant="caption"
                      color={tint(palette.white, 0.72)}
                      rtl={rtl}
                    >
                      {t(lang, 'dosesTotal', { n: total })}
                    </AppText>
                    <AppText
                      variant="tiny"
                      color={missed > 0 ? '#FFE0E0' : tint(palette.white, 0.72)}
                      rtl={rtl}
                    >
                      {missedCountLabel(lang, missed)}
                    </AppText>
                  </View>
                </View>
              </View>
              <ProgressRing
                progress={total === 0 ? 0 : taken / total}
                size={86}
                strokeWidth={8}
                color={palette.white}
                trackColor={tint(palette.white, 0.24)}
              >
                <View style={styles.heroRingInner}>
                  <Ionicons
                    name={remaining === 0 ? 'checkmark-done' : 'medkit'}
                    size={26}
                    color={palette.white}
                  />
                </View>
              </ProgressRing>
            </View>
            <View style={[styles.heroNext, { flexDirection: rtl ? 'row-reverse' : 'row' }]}>
              <View style={styles.heroNextIcon}>
                <Ionicons
                  name={next ? 'alarm-outline' : 'checkmark-done-outline'}
                  size={18}
                  color={palette.white}
                />
              </View>
              {next && nextParts ? (
                <View style={{ flex: 1 }}>
                  <AppText variant="tiny" color={tint(palette.white, 0.78)} rtl={rtl}>
                    {`${t(lang, 'nextDose')} · ${nextParts.clock} ${nextParts.period}`}
                  </AppText>
                  <AppText
                    variant="bodyStrong"
                    color={palette.white}
                    rtl={rtl}
                    numberOfLines={2}
                  >
                    {next.occurrence.medName}
                  </AppText>
                </View>
              ) : (
                <AppText variant="bodyStrong" color={palette.white} rtl={rtl} style={{ flex: 1 }}>
                  {t(lang, 'nothingLeft')}
                </AppText>
              )}
            </View>
          </LinearGradient>
          </View>
        ) : null}

        {appointment ? (
          <Pressable
            onPress={() => props.onOpenPerson(appointment.personId)}
            accessibilityRole="button"
            style={{ marginTop: space(3) }}
          >
            <Card style={styles.appointmentCard}>
              <View style={[styles.appointmentRow, { flexDirection: rtl ? 'row-reverse' : 'row' }]}>
                <View style={styles.appointmentIcon}>
                  <Ionicons name="calendar" size={20} color={palette.primary} />
                </View>
                <View style={{ flex: 1 }}>
                  <AppText variant="tiny" color={palette.muted} rtl={rtl}>
                    {t(lang, 'nextAppointmentLabel')}
                  </AppText>
                  <AppText variant="bodyStrong" rtl={rtl} numberOfLines={2}>
                    {[appointmentPerson?.name, appointment.doctor || appointment.specialty]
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
                  <AppText
                    variant="tiny"
                    color={palette.muted}
                    rtl={rtl}
                    style={{ marginTop: space(0.5) }}
                  >
                    {[
                      formatDateKeyLabel(appointment.dateKey, lang),
                      appointmentTime ? `${appointmentTime.clock} ${appointmentTime.period}` : null,
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </AppText>
                </View>
                <Ionicons
                  name={rtl ? 'chevron-back' : 'chevron-forward'}
                  size={18}
                  color={palette.muted}
                />
              </View>
            </Card>
          </Pressable>
        ) : null}

        {app.people.length === 0 ? (
          <EmptyState
            icon="people-outline"
            title={t(lang, 'noPeopleTitle')}
            body={t(lang, 'noPeopleBody')}
            actionLabel={t(lang, 'addFirstPerson')}
            onAction={props.onAddPerson}
            rtl={rtl}
          />
        ) : (
          plan.map((day) => (
            <PersonSection
              key={day.person.id}
              day={day}
              onOpenPerson={() => props.onOpenPerson(day.person.id)}
              onSelectDose={setSelected}
            />
          ))
        )}

        <AppText
          variant="tiny"
          color={palette.muted}
          rtl={rtl}
          style={{ marginTop: space(6), textAlign: 'center' }}
        >
          {t(lang, 'actionHint')}
        </AppText>
      </ScrollView>

      <DoseActionsSheet dose={selected} onClose={() => setSelected(null)} />
      <PersonPickerSheet
        visible={picking}
        onClose={() => setPicking(false)}
        onPick={(personId) => props.onQuickAdd(personId)}
      />
    </View>
  );
}

function PersonSection(props: {
  day: PersonDay;
  onOpenPerson: () => void;
  onSelectDose: (dose: DoseItem) => void;
}) {
  const app = useApp();
  const { lang, rtl } = app;
  const { day } = props;

  return (
    <View style={{ marginTop: space(6) }}>
      <Pressable
        onPress={props.onOpenPerson}
        accessibilityRole="button"
        style={[
          styles.personHeader,
          { flexDirection: rtl ? 'row-reverse' : 'row' },
        ]}
      >
        <Avatar name={day.person.name} color={day.person.color} size={42} />
        <View style={{ flex: 1 }}>
          <AppText variant="headline" rtl={rtl}>
            {day.person.name}
          </AppText>
          <AppText variant="caption" color={palette.muted} rtl={rtl}>
            {progressLabel(lang, day.counts.remaining, day.counts.total)}
          </AppText>
        </View>
        <View style={styles.personChevron}>
          <Ionicons
            name={rtl ? 'chevron-back' : 'chevron-forward'}
            size={18}
            color={palette.muted}
          />
        </View>
      </Pressable>

      <Card style={styles.doseCard}>
        {day.doses.length === 0 ? (
          <AppText variant="caption" color={palette.muted} rtl={rtl} style={{ padding: space(3) }}>
            {t(lang, 'personEmptyDay')}
          </AppText>
        ) : (
          day.doses.map((dose, index) => (
            <DoseRow
              key={dose.occurrence.key}
              dose={dose}
              color={day.person.color}
              first={index === 0}
              // The stock belongs to the medication, so it is shown once per
              // medication: on its first dose of the day.
              showStock={
                day.doses.findIndex(
                  (item) => item.occurrence.medicationId === dose.occurrence.medicationId,
                ) === index
              }
              onPress={() => props.onSelectDose(dose)}
            />
          ))
        )}
      </Card>
    </View>
  );
}

function DoseRow(props: {
  dose: DoseItem;
  color: string;
  first: boolean;
  showStock: boolean;
  onPress: () => void;
}) {
  const app = useApp();
  const { lang, rtl } = app;
  const { dose } = props;

  const actionable =
    dose.status === 'due' ||
    dose.status === 'missed' ||
    dose.status === 'snoozed';

  const upcoming = dose.status === 'upcoming';
  const med = app.meds.find((item) => item.id === dose.occurrence.medicationId);
  const stockLeft = med && med.dosesLeft !== null && med.dosesLeft !== undefined ? med.dosesLeft : null;
  const low = med ? isLowStockAt(med) : false;

  return (
    <Pressable
      onPress={props.onPress}
      accessibilityRole="button"
      style={({ pressed }) => [
        styles.doseRow,
        !props.first && styles.doseDivider,
        { flexDirection: rtl ? 'row-reverse' : 'row' },
        pressed && { opacity: 0.75 },
      ]}
    >
      {/* TIME AND STATUS */}
      <View style={styles.doseSide}>
        <TimePill
          timeKey={dose.occurrence.timeKey}
          lang={lang}
          color={props.color}
        />

        <StatusLabel
          status={dose.status}
          lang={lang}
          snoozeUntil={dose.entry?.snoozeUntil ?? null}
        />
      </View>

      {/* MEDICATION INFO */}
      <View style={styles.doseBody}>
        <AppText
          variant="bodyStrong"
          rtl={rtl}
          numberOfLines={2}
        >
          {dose.occurrence.medName}
        </AppText>

        {dose.occurrence.dose ? (
          <AppText
            variant="tiny"
            color={palette.muted}
            rtl={rtl}
            numberOfLines={1}
          >
            {dose.occurrence.dose}
          </AppText>
        ) : null}

        {props.showStock && stockLeft !== null ? (
          <View style={{ alignItems: rtl ? 'flex-end' : 'flex-start', marginTop: space(1) }}>
            <View
              style={[
                styles.stockChip,
                {
                  backgroundColor:
                    stockLeft === 0
                      ? palette.dangerTint
                      : low
                        ? palette.warnTint
                        : palette.neutralTint,
                },
              ]}
            >
              <AppText
                variant="tiny"
                color={stockLeft === 0 ? palette.danger : low ? palette.warn : palette.muted}
              >
                {stockLeft === 0 ? t(lang, 'stockEmptyBadge') : dosesStockLabel(lang, stockLeft)}
              </AppText>
            </View>
          </View>
        ) : null}
      </View>

      {/* ACTION BUTTON */}
      {actionable ? (
        <View style={styles.doseAction}>
          <RoundCheck
            label={t(lang, 'taken')}
            onPress={() =>
              void app.markDose(dose.occurrence, 'taken')
            }
          />
        </View>
      ) : upcoming ? (
        <View style={styles.doseAction}>
          <View style={styles.actionMuted}>
            <Ionicons name="time-outline" size={20} color={palette.muted} />
          </View>
        </View>
      ) : dose.status === 'taken' ? (
        <View style={styles.doseAction}>
          <Ionicons
            name="checkmark-circle"
            size={28}
            color={palette.success}
          />
        </View>
      ) : (
        <View style={styles.doseAction}>
          <Ionicons
            name="ellipse-outline"
            size={24}
            color={palette.muted}
          />
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: palette.bg },
  content: { padding: space(5), paddingBottom: space(32) },
  headerRow: { alignItems: 'center', gap: space(3) },
  appointmentCard: { padding: space(4) },
  appointmentRow: { alignItems: 'center', gap: space(3) },
  appointmentIcon: {
    width: 44,
    height: 44,
    borderRadius: radius.small,
    backgroundColor: palette.primaryTint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addButton: {
    width: 52,
    height: 52,
    borderRadius: radius.control,
    ...shadows.floating,
  },
  addButtonInner: {
    flex: 1,
    borderRadius: radius.control,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  banner: {
    alignItems: 'center',
    gap: space(2),
    marginTop: space(4),
    padding: space(3),
    borderRadius: radius.control,
    backgroundColor: palette.warnTint,
  },
  heroShadow: {
    marginTop: space(5),
    borderRadius: radius.card,
    ...shadows.floating,
  },
  hero: {
    padding: space(5),
    borderRadius: radius.card,
    overflow: 'hidden',
  },
  heroOrbBig: {
    position: 'absolute',
    width: 190,
    height: 190,
    borderRadius: 95,
    backgroundColor: tint(palette.white, 0.08),
    top: -80,
    end: -50,
  },
  heroOrbSmall: {
    position: 'absolute',
    width: 110,
    height: 110,
    borderRadius: 55,
    backgroundColor: tint(palette.white, 0.07),
    bottom: -50,
    start: -30,
  },
  heroTop: { alignItems: 'flex-start', gap: space(2) },
  heroCountRow: { alignItems: 'flex-end', gap: space(2), marginTop: space(1) },
  heroNumber: { fontSize: 54, lineHeight: 62 },
  heroTotal: { marginBottom: space(3), alignItems: 'flex-start' },
  heroRingInner: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroNext: {
    alignItems: 'center',
    gap: space(2.5),
    marginTop: space(4),
    padding: space(3),
    borderRadius: radius.control,
    backgroundColor: tint(palette.white, 0.14),
  },
  heroNextIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: tint(palette.white, 0.16),
    alignItems: 'center',
    justifyContent: 'center',
  },
  personHeader: { alignItems: 'center', gap: space(2.5), marginBottom: space(3) },
  personChevron: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: palette.surface,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: palette.line,
  },
  doseCard: { padding: space(1.5) },
  doseRow: {
    alignItems: 'center',
    gap: space(3),
    paddingVertical: space(3),
    paddingHorizontal: space(2.5),
    minHeight: 84,
  },
  doseDivider: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: palette.line,
  },
  doseSide: {
    width: 80,
    alignItems: 'center',
    justifyContent: 'center',
    gap: space(1.5),
  },
  doseBody: {
    flex: 1,
    justifyContent: 'center',
    gap: space(0.5),
  },
  doseAction: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionMuted: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: palette.surfaceSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stockChip: {
    borderRadius: radius.pill,
    paddingHorizontal: space(2),
    paddingVertical: space(0.5),
  },
});
