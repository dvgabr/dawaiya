import React, { useState } from 'react';
import { Alert, ScrollView, StyleSheet, View } from 'react-native';

import type { Person } from '../domain/types';
import { t } from '../i18n/strings';
import { newId, nextPersonSortOrder } from '../db/db';
import { useApp } from '../state/AppState';
import { AppText, Button, ColorPicker, Field, SectionLabel } from '../ui/components';
import { palette, personColors, space } from '../ui/theme';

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
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
    >
      <AppText variant="display" rtl={rtl} style={{ marginBottom: space(4) }}>
        {editing ? t(lang, 'editPerson') : t(lang, 'addPerson')}
      </AppText>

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
      {error ? (
        <AppText variant="small" color={palette.danger} rtl={rtl} style={{ marginBottom: space(3) }}>
          {error}
        </AppText>
      ) : null}

      <SectionLabel rtl={rtl}>{t(lang, 'color')}</SectionLabel>
      <ColorPicker colors={personColors} value={color} onChange={setColor} />

      <View style={{ marginTop: space(8), gap: space(3) }}>
        <Button label={t(lang, 'save')} onPress={() => void save()} />
        <Button label={t(lang, 'cancel')} onPress={props.onDone} variant="ghost" />
        {editing ? (
          <Button label={t(lang, 'deletePersonAction')} onPress={remove} variant="danger" />
        ) : null}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: palette.bg },
  content: { padding: space(4), paddingBottom: space(10), paddingTop: space(3) },
});
