import React from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { buildPersonDay } from '../domain/schedule';
import {
  medsCountLabel,
  missedCountLabel,
  peopleCountLabel,
  progressLabel,
  t,
} from '../i18n/strings';
import { useApp } from '../state/AppState';
import { AppText, Button, Card, EmptyState } from '../ui/components';
import { palette, radius, space } from '../ui/theme';

export function PeopleScreen(props: {
  onOpenPerson: (personId: string) => void;
  onAddPerson: () => void;
}) {
  const app = useApp();
  const { lang, rtl } = app;

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <View style={[styles.header, { flexDirection: rtl ? 'row-reverse' : 'row' }]}>
        <AppText variant="display" rtl={rtl} style={{ flex: 1 }}>
          {t(lang, 'people')}
        </AppText>
        <Button
          label={t(lang, 'addPerson')}
          onPress={props.onAddPerson}
          variant="soft"
          compact
        />
      </View>

      {app.people.length === 0 ? (
        <EmptyState
          title={t(lang, 'noPeopleTitle')}
          body={t(lang, 'noPeopleBody')}
          actionLabel={t(lang, 'addFirstPerson')}
          onAction={props.onAddPerson}
          rtl={rtl}
        />
      ) : (
        app.people.map((person) => {
          const day = buildPersonDay({
            person,
            meds: app.meds,
            log: app.log,
            dayKey: app.dayKey,
            now: app.now,
            graceMinutes: app.settings.graceMinutes,
          });
          const medCount = app.meds.filter((med) => med.personId === person.id).length;
          const done = day.counts.taken + day.counts.skipped;
          const ratio = day.counts.total === 0 ? 0 : done / day.counts.total;

          return (
            <Pressable
              key={person.id}
              onPress={() => props.onOpenPerson(person.id)}
              accessibilityRole="button"
            >
              <Card accent={person.color} style={{ marginBottom: space(3) }}>
                <View style={[styles.row, { flexDirection: rtl ? 'row-reverse' : 'row' }]}>
                  <View style={{ flex: 1 }}>
                    <AppText variant="title" rtl={rtl}>
                      {person.name}
                    </AppText>
                    <AppText variant="small" color={palette.muted} rtl={rtl}>
                      {medsCountLabel(lang, medCount)}
                    </AppText>
                  </View>
                  <View style={{ alignItems: rtl ? 'flex-start' : 'flex-end' }}>
                    <AppText variant="strong" rtl={rtl}>
                      {progressLabel(lang, day.counts.remaining, day.counts.total)}
                    </AppText>
                    {day.counts.missed > 0 ? (
                      <AppText variant="tiny" color={palette.danger} rtl={rtl}>
                        {missedCountLabel(lang, day.counts.missed)}
                      </AppText>
                    ) : null}
                  </View>
                </View>
                <View style={[styles.track, { flexDirection: rtl ? 'row-reverse' : 'row' }]}>
                  <View
                    style={[
                      styles.fill,
                      { width: `${Math.round(ratio * 100)}%`, backgroundColor: person.color },
                    ]}
                  />
                </View>
              </Card>
            </Pressable>
          );
        })
      )}

      {app.people.length > 0 ? (
        <AppText variant="tiny" color={palette.muted} rtl={rtl} style={styles.footer}>
          {`${peopleCountLabel(lang, app.people.length)} · ${medsCountLabel(lang, app.meds.length)}`}
        </AppText>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: palette.bg },
  content: { padding: space(4), paddingBottom: space(10), paddingTop: space(2) },
  header: { alignItems: 'center', marginBottom: space(4) },
  row: { alignItems: 'center', gap: space(3), marginBottom: space(3) },
  track: {
    height: 6,
    borderRadius: radius.pill,
    backgroundColor: palette.softNeutral,
    overflow: 'hidden',
  },
  fill: { height: 6, borderRadius: radius.pill },
  footer: { textAlign: 'center', marginTop: space(2) },
});
