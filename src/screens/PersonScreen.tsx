import React from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import type { Person } from '../domain/types';
import { isLowStock, medEndDateKey, normalizeTimes } from '../domain/schedule';
import { daysCountLabel, dosesStockLabel, formLabel, formatTimeLabel, t } from '../i18n/strings';
import { useApp } from '../state/AppState';
import { AppText, Button, Card, EmptyState, SectionLabel } from '../ui/components';
import { palette, radius, space } from '../ui/theme';

export function PersonScreen(props: {
  person: Person;
  onEditPerson: () => void;
  onAddMed: () => void;
  onEditMed: (medId: string) => void;
  onBack: () => void;
}) {
  const app = useApp();
  const { lang, rtl } = app;
  const meds = app.meds.filter((med) => med.personId === props.person.id);

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <View style={[styles.headerRow, { flexDirection: rtl ? 'row-reverse' : 'row' }]}>
        <Pressable onPress={props.onBack} style={styles.back} accessibilityRole="button">
          <AppText variant="h2" color={palette.muted}>
            {rtl ? '›' : '‹'}
          </AppText>
        </Pressable>
        <View style={[styles.headerTitle, { flexDirection: rtl ? 'row-reverse' : 'row' }]}>
          <View style={[styles.dot, { backgroundColor: props.person.color }]} />
          <AppText variant="display" rtl={rtl}>
            {props.person.name}
          </AppText>
        </View>
      </View>

      <View style={[styles.headerButtons, { flexDirection: rtl ? 'row-reverse' : 'row' }]}>
        <Button label={t(lang, 'addMed')} onPress={props.onAddMed} compact style={{ flex: 1 }} />
        <Button
          label={t(lang, 'editPerson')}
          onPress={props.onEditPerson}
          variant="ghost"
          compact
          style={{ flex: 1 }}
        />
      </View>

      <SectionLabel rtl={rtl}>{t(lang, 'medications')}</SectionLabel>

      {meds.length === 0 ? (
        <EmptyState
          title={t(lang, 'noMeds')}
          body={t(lang, 'noDosesScheduled')}
          actionLabel={t(lang, 'addMed')}
          onAction={props.onAddMed}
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
            >
              <Card style={{ marginBottom: space(3) }}>
                <View style={[styles.medHeader, { flexDirection: rtl ? 'row-reverse' : 'row' }]}>
                  <View style={{ flex: 1 }}>
                    <AppText variant="h2" rtl={rtl}>
                      {med.name}
                    </AppText>
                    <AppText variant="small" color={palette.muted} rtl={rtl}>
                      {[med.dose, formLabel(lang, med.form)]
                        .filter(Boolean)
                        .filter((part, index, all) => all.indexOf(part) === index)
                        .join(' · ')}
                    </AppText>
                  </View>
                  {isLowStock(med) ? (
                    <View style={styles.badge}>
                      <AppText variant="tiny" color={palette.warn}>
                        {dosesStockLabel(lang, med.dosesLeft ?? 0)}
                      </AppText>
                    </View>
                  ) : null}
                </View>

                <View style={[styles.timeRow, { flexDirection: rtl ? 'row-reverse' : 'row' }]}>
                  {times.map((time) => (
                    <View key={time} style={styles.timeChip}>
                      <AppText variant="small" color={palette.primary}>
                        {formatTimeLabel(time, lang)}
                      </AppText>
                    </View>
                  ))}
                </View>

                <AppText
                  variant="tiny"
                  color={palette.muted}
                  rtl={rtl}
                  style={{ marginTop: space(2) }}
                >
                  {end
                    ? `${t(lang, 'duration')}: ${daysCountLabel(lang, med.durationDays ?? 0)}`
                    : t(lang, 'ongoing')}
                  {med.dosesLeft !== null && !isLowStock(med)
                    ? ` · ${dosesStockLabel(lang, med.dosesLeft)}`
                    : ''}
                </AppText>
              </Card>
            </Pressable>
          );
        })
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: palette.bg },
  content: { padding: space(4), paddingBottom: space(10), paddingTop: space(3) },
  headerRow: { alignItems: 'center', gap: space(2) },
  headerTitle: { alignItems: 'center', gap: space(3), flex: 1 },
  back: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  headerButtons: { gap: space(2), marginTop: space(4) },
  medHeader: { alignItems: 'flex-start', gap: space(2) },
  badge: {
    backgroundColor: palette.softWarn,
    borderRadius: radius.pill,
    paddingHorizontal: space(2.5),
    paddingVertical: space(1),
  },
  timeRow: { flexWrap: 'wrap', gap: space(2), marginTop: space(3) },
  timeChip: {
    backgroundColor: palette.softPrimary,
    borderRadius: radius.pill,
    paddingHorizontal: space(3),
    paddingVertical: space(1.5),
  },
  dot: { width: 14, height: 14, borderRadius: 7 },
});
