import React from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { buildPersonDay } from '../domain/schedule';
import { t } from '../i18n/strings';
import { useApp } from '../state/AppState';
import { AppText, Button, Card, EmptyState } from '../ui/components';
import { palette, space } from '../ui/theme';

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
      <View style={styles.header}>
        <AppText variant="display" rtl={rtl}>
          {t(lang, 'people')}
        </AppText>
        <Button
          label={t(lang, 'addPerson')}
          onPress={props.onAddPerson}
          variant="soft"
          compact
          style={{ marginTop: space(3), alignSelf: rtl ? 'flex-end' : 'flex-start' }}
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
          return (
            <Pressable
              key={person.id}
              onPress={() => props.onOpenPerson(person.id)}
              accessibilityRole="button"
            >
              <Card accent={person.color} style={{ marginBottom: space(3) }}>
                <View style={[styles.row, { flexDirection: rtl ? 'row-reverse' : 'row' }]}>
                  <View style={[styles.dot, { backgroundColor: person.color }]} />
                  <View style={{ flex: 1 }}>
                    <AppText variant="title" rtl={rtl}>
                      {person.name}
                    </AppText>
                    <AppText variant="small" color={palette.muted} rtl={rtl}>
                      {`${medCount} ${t(lang, 'medications')}`}
                    </AppText>
                  </View>
                  <View style={{ alignItems: rtl ? 'flex-start' : 'flex-end' }}>
                    <AppText variant="strong" rtl={rtl}>
                      {t(lang, 'ofTotal', {
                        done: day.counts.taken + day.counts.skipped,
                        total: day.counts.total,
                      })}
                    </AppText>
                    {day.counts.missed > 0 ? (
                      <AppText variant="tiny" color={palette.danger} rtl={rtl}>
                        {t(lang, 'missed')}
                      </AppText>
                    ) : null}
                  </View>
                </View>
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
  content: { padding: space(4), paddingBottom: space(10) },
  header: { marginBottom: space(4), marginTop: space(2) },
  row: { alignItems: 'center', gap: space(3) },
  dot: { width: 14, height: 14, borderRadius: 7 },
});
