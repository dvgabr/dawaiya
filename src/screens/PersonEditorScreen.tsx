import React, { useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { Person } from '../domain/types';
import { t } from '../i18n/strings';
import { newId, nextPersonSortOrder } from '../db/db';
import { useApp } from '../state/AppState';
import { AppText, Avatar, Button, Card, Field, SubHeader } from '../ui/components';
import { palette, personColors, radius, space, tint } from '../ui/theme';

export function PersonEditorScreen(props: { person?: Person; onDone: () => void }) {
  const app = useApp();
  const { lang, rtl } = app;
  const insets = useSafeAreaInsets();
  const editing = props.person;
  const [name, setName] = useState(editing?.name ?? '');
  const [color, setColor] = useState(
    editing?.color ?? personColors[app.people.length % personColors.length],
  );
  const [error, setError] = useState<string | null>(null);

  const save = async () => {
    const trimmed = name.trim();
    if (!trimmed) {
      setError(t(lang, 'nameRequired'));
      return;
    }
    const sortOrder = editing?.sortOrder ?? (await nextPersonSortOrder());
    const person: Person = {
      id: editing?.id ?? newId('person'),
      name: trimmed,
      color,
      sortOrder,
      createdAt: editing?.createdAt ?? new Date().toISOString(),
    };
    await app.upsertPerson(person);
    props.onDone();
  };

  const remove = () => {
    if (!editing) return;
    Alert.alert(t(lang, 'deletePersonTitle', { name: editing.name }), t(lang, 'deletePersonBody'), [
      { text: t(lang, 'keep'), style: 'cancel' },
      {
        text: t(lang, 'delete'),
        style: 'destructive',
        onPress: () => {
          void app.removePerson(editing.id).then(props.onDone);
        },
      },
    ]);
  };

  return (
    <View style={styles.screen}>
      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: space(32) + insets.bottom }]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <SubHeader
          title={editing ? t(lang, 'editPerson') : t(lang, 'addPerson')}
          onBack={props.onDone}
          backLabel={t(lang, 'back')}
          backIcon="close"
          style={{ marginBottom: space(6) }}
        />

        <View style={styles.preview}>
          <View style={[styles.avatarHalo, { backgroundColor: tint(color, 0.12) }]}>
            <Avatar name={name || '•'} color={color} size={84} />
          </View>
        </View>

        <Card style={{ marginTop: space(6) }}>
          <Field
            label={t(lang, 'name')}
            value={name}
            onChangeText={(value) => {
              setName(value);
              setError(null);
            }}
            placeholder={t(lang, 'namePlaceholder')}
            rtl={rtl}
          />
          <AppText
            variant="caption"
            color={palette.muted}
            rtl={rtl}
            style={{ marginBottom: space(3) }}
          >
            {t(lang, 'color')}
          </AppText>
          <View style={[styles.colors, { flexDirection: rtl ? 'row-reverse' : 'row' }]}>
            {personColors.map((option) => {
              const active = option === color;
              return (
                <Pressable
                  key={option}
                  onPress={() => setColor(option)}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  style={[
                    styles.swatch,
                    {
                      backgroundColor: active ? option : tint(option, 0.18),
                      borderColor: active ? tint(option, 0.3) : 'transparent',
                    },
                  ]}
                >
                  {active ? <Ionicons name="checkmark" size={22} color={palette.white} /> : null}
                </Pressable>
              );
            })}
          </View>
          {error ? (
            <AppText
              variant="caption"
              color={palette.danger}
              rtl={rtl}
              style={{ marginTop: space(3) }}
            >
              {error}
            </AppText>
          ) : null}
        </Card>

        {editing ? (
          <Button
            label={t(lang, 'deletePersonAction')}
            icon="trash-outline"
            variant="danger"
            onPress={remove}
            style={{ marginTop: space(5) }}
          />
        ) : null}
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: space(4) + insets.bottom }]}>
        <Button label={t(lang, 'save')} icon="checkmark" onPress={() => void save()} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: palette.bg },
  content: { padding: space(5), paddingBottom: space(32) },
  preview: { alignItems: 'center' },
  avatarHalo: {
    width: 112,
    height: 112,
    borderRadius: 56,
    alignItems: 'center',
    justifyContent: 'center',
  },
  colors: { flexDirection: 'row', flexWrap: 'wrap', gap: space(2.5) },
  swatch: {
    width: 52,
    height: 52,
    borderRadius: radius.small,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  footer: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: space(5),
    paddingTop: space(4),
    backgroundColor: palette.bg,
  },
});
