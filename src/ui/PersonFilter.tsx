import React from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import type { Person } from '../domain/types';
import { t } from '../i18n/strings';
import { useApp } from '../state/AppState';
import { AppText } from './components';
import { palette, radius, space, tint } from './theme';

/**
 * The person filter that sits on top of a log screen: "everyone" plus one chip
 * per person. The chips scroll from the reading side in Arabic and from the
 * left in English, and tapping the active person clears back to everyone.
 */
export function PersonFilter(props: {
  value: string | null;
  onChange: (personId: string | null) => void;
}) {
  const app = useApp();
  const { lang, rtl } = app;

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={[styles.row, { flexDirection: rtl ? 'row-reverse' : 'row' }]}
      style={styles.scroller}
    >
      <FilterChip
        label={t(lang, 'filterAll')}
        active={props.value === null}
        onPress={() => props.onChange(null)}
      />
      {app.people.map((person: Person) => (
        <FilterChip
          key={person.id}
          label={person.name}
          color={person.color}
          active={props.value === person.id}
          onPress={() => props.onChange(props.value === person.id ? null : person.id)}
        />
      ))}
    </ScrollView>
  );
}

function FilterChip(props: {
  label: string;
  active: boolean;
  color?: string;
  onPress: () => void;
}) {
  const accent = props.color ?? palette.primary;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: props.active }}
      onPress={props.onPress}
      style={({ pressed }) => [
        styles.chip,
        {
          backgroundColor: props.active ? accent : palette.surface,
          borderColor: props.active ? accent : palette.line,
          opacity: pressed ? 0.85 : 1,
        },
      ]}
    >
      {props.color ? (
        <View
          style={[
            styles.dot,
            { backgroundColor: props.active ? palette.white : tint(props.color, 0.9) },
          ]}
        />
      ) : null}
      <AppText variant="caption" color={props.active ? palette.white : palette.inkSoft}>
        {props.label}
      </AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  scroller: { marginHorizontal: -space(5) },
  row: { gap: space(2), paddingHorizontal: space(5), paddingVertical: space(1) },
  chip: {
    alignItems: 'center',
    borderRadius: radius.pill,
    borderWidth: 1,
    flexDirection: 'row',
    gap: space(1.5),
    paddingHorizontal: space(4),
    paddingVertical: space(2),
  },
  dot: { borderRadius: radius.pill, height: 8, width: 8 },
});
