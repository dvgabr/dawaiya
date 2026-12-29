import React from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { buildPersonDay } from '../domain/schedule';
import { medsCountLabel, missedCountLabel, peopleCountLabel, progressLabel, t } from '../i18n/strings';
import { useApp } from '../state/AppState';
import { AppText, Avatar, Button, Card, EmptyState, PageHeader, ProgressBar } from '../ui/components';
import { palette, space } from '../ui/theme';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export function PeopleScreen(props: {
  onOpenPerson: (personId: string) => void;
  onAddPerson: () => void;
}) {
  const app = useApp();
  const { lang, rtl } = app;
  const insets = useSafeAreaInsets();

  return (
    <View style={styles.screen}>
      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: space(32) + insets.bottom }]}
        showsVerticalScrollIndicator={false}
      >
        <PageHeader
          title={t(lang, 'people')}
          subtitle={peopleCountLabel(lang, app.people.length)}
          right={
            <Button
              label={t(lang, 'addPerson')}
              icon="add"
              compact
              onPress={props.onAddPerson}
            />
          }
        />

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
                style={({ pressed }) => [
                  { marginBottom: space(3) },
                  pressed && { opacity: 0.8 },
                ]}
              >
                <Card style={styles.personCard}>
                  <View style={[styles.row, { flexDirection: rtl ? 'row-reverse' : 'row' }]}>
                    <Avatar name={person.name} color={person.color} size={54} />
                    <View style={{ flex: 1 }}>
                      <AppText variant="headline" rtl={rtl}>
                        {person.name}
                      </AppText>
                      <AppText variant="caption" color={palette.muted} rtl={rtl}>
                        {medsCountLabel(lang, medCount)}
                      </AppText>
                    </View>
                    <View style={{ alignItems: rtl ? 'flex-start' : 'flex-end' }}>
                      <AppText variant="bodyStrong" rtl={rtl}>
                        {progressLabel(lang, day.counts.remaining, day.counts.total)}
                      </AppText>
                      {day.counts.missed > 0 ? (
                        <AppText variant="tiny" color={palette.danger} rtl={rtl}>
                          {missedCountLabel(lang, day.counts.missed)}
                        </AppText>
                      ) : null}
                    </View>
                    <Ionicons
                      name={rtl ? 'chevron-back' : 'chevron-forward'}
                      size={18}
                      color={palette.muted}
                    />
                  </View>
                  <View style={{ marginTop: space(4) }}>
                    <ProgressBar ratio={ratio} color={person.color} height={7} />
                  </View>
                </Card>
              </Pressable>
            );
          })
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: palette.bg },
  content: { padding: space(5), paddingBottom: space(32) },
  row: { alignItems: 'center', gap: space(3) },
  personCard: { padding: space(4) },
});
