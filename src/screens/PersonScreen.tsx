import React from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import type { Person } from '../domain/types';
import { isLowStock, medEndDateKey, normalizeTimes } from '../domain/schedule';
import {
  daysCountLabel,
  dosesStockLabel,
  foodTimingLabel,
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
  TimePill,
} from '../ui/components';
import { palette, radius, space } from '../ui/theme';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export function PersonScreen(props: {
  person: Person;
  onEditPerson: () => void;
  onAddMed: () => void;
  onEditMed: (medId: string) => void;
  onBack: () => void;
}) {
  const app = useApp();
  const { lang, rtl } = app;
  const insets = useSafeAreaInsets();
  const meds = app.meds.filter((med) => med.personId === props.person.id);

  return (
    <View style={styles.screen}>
      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: space(32) + insets.bottom }]}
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
                    {isLowStock(med) ? (
                      <View style={styles.badge}>
                        <AppText variant="tiny" color={palette.warn}>
                          {dosesStockLabel(lang, med.dosesLeft ?? 0)}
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
