import React, { useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import type { Person } from '../domain/types';
import { t } from '../i18n/strings';
import { newId, nextPersonSortOrder } from '../db/db';
import { useApp } from '../state/AppState';
import { AppText, Avatar, Button, Card, Field, IconButton } from '../ui/components';
import { palette, personColors, radius, space, tint } from '../ui/theme';

export function PersonEditorScreen(props: { person?: Person; onDone: () => void }) {
  const app = useApp();
  const { lang, rtl } = app;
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
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={[styles.topBar, { flexDirection: rtl ? 'row-reverse' : 'row' }]}>
          <IconButton
            name="close"
            onPress={props.onDone}
            tone="soft"
            accessibilityLabel={t(lang, 'cancel')}
          />
        </View>

        <AppText variant="title" rtl={rtl} style={{ marginBottom: space(6) }}>
          {editing ? t(lang, 'editPerson') : t(lang, 'addPerson')}
        </AppText>

        <View style={styles.preview}>
          <Avatar name={name || '•'} color={color} size={84} />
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
                      backgroundColor: tint(option, 0.22),
                      borderColor: active ? option : 'transparent',
                    },
                  ]}
                >
                  {active ? <Ionicons name="checkmark" size={20} color={option} /> : null}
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

      <View style={styles.footer}>
        <Button label={t(lang, 'save')} icon="checkmark" onPress={() => void save()} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: palette.bg },
  content: { padding: space(5), paddingBottom: space(32) },
  topBar: { alignItems: 'center', marginBottom: space(2) },
  preview: { alignItems: 'center' },
  colors: { flexDirection: 'row', flexWrap: 'wrap', gap: space(2.5) },
  swatch: {
    width: 52,
    height: 52,
    borderRadius: radius.control,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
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
