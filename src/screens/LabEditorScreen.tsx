import React, { useState } from 'react';
import { Alert, Image, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { LabPhoto, LabTest, LabValue } from '../domain/types';
import { dateKeyOf } from '../domain/time';
import { formatDateKeyLabel, photosCountLabel, t, valuesCountLabel } from '../i18n/strings';
import { newId } from '../db/db';
import { useApp } from '../state/AppState';
import {
  AppText,
  Button,
  Card,
  DatePickerSheet,
  Field,
  IconButton,
  SubHeader,
} from '../ui/components';
import { ConfirmSheet } from '../ui/ConfirmSheet';
import { OptionSheet } from '../ui/OptionSheet';
import { PhotoViewer } from '../ui/PhotoViewer';
import { palette, radius, space } from '../ui/theme';

/**
 * The lab-test form. It follows the visit editor: one card per idea, a real
 * date picker, and photos that are stored before the record is saved so a
 * picture taken first is never lost.
 */
export function LabEditorScreen(props: {
  personId: string;
  test?: LabTest;
  onDone: () => void;
}) {
  const app = useApp();
  const { lang, rtl } = app;
  const insets = useSafeAreaInsets();
  const editing = props.test;

  const [name, setName] = useState(editing?.name ?? '');
  const [dateKey, setDateKey] = useState(editing?.dateKey ?? dateKeyOf(new Date()));
  const [place, setPlace] = useState(editing?.place ?? '');
  const [values, setValues] = useState<LabValue[]>(() => {
    const existing = editing?.values ?? [];
    if (existing.length > 0) return existing.map((value) => ({ ...value }));
    // One row to start with, so a single-result test is still one screen of typing.
    return [blankValue()];
  });
  const [notes, setNotes] = useState(editing?.notes ?? '');
  const [photos, setPhotos] = useState<LabPhoto[]>(editing?.photos ?? []);
  const [pickingDate, setPickingDate] = useState(false);
  const [pickingPhoto, setPickingPhoto] = useState(false);
  const [viewerIndex, setViewerIndex] = useState<number | null>(null);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // One id for the lifetime of the screen, so photos taken before the first
  // save stay attached to the record that gets saved.
  const [testId] = useState(() => editing?.id ?? newId('lab'));

  const setValueField = (id: string, field: 'name' | 'value' | 'unit' | 'referenceRange', text: string) => {
    setValues((prev) => prev.map((row) => (row.id === id ? { ...row, [field]: text } : row)));
  };
  const addValue = () => setValues((prev) => [...prev, blankValue()]);
  const removeValue = (id: string) => setValues((prev) => prev.filter((row) => row.id !== id));

  const addPhoto = async (source: 'camera' | 'library') => {
    try {
      setBusy(true);
      if (source === 'camera') {
        const permission = await ImagePicker.requestCameraPermissionsAsync();
        if (!permission.granted) return;
        const result = await ImagePicker.launchCameraAsync({ quality: 0.7 });
        if (!result.canceled && result.assets[0]) {
          const photo = await app.addLabPhoto(testId, result.assets[0].uri);
          setPhotos((prev) => [...prev, photo]);
        }
      } else {
        const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (!permission.granted) return;
        const result = await ImagePicker.launchImageLibraryAsync({
          quality: 0.7,
          allowsMultipleSelection: true,
          selectionLimit: 10,
          orderedSelection: true,
        });
        if (result.canceled) return;
        const added: LabPhoto[] = [];
        for (const asset of result.assets) {
          added.push(await app.addLabPhoto(testId, asset.uri));
        }
        if (added.length > 0) setPhotos((prev) => [...prev, ...added]);
      }
    } catch {
      Alert.alert(t(lang, 'photoFailed'));
    } finally {
      setBusy(false);
    }
  };

  const askForPhoto = () => setPickingPhoto(true);

  const removePhoto = (photo: LabPhoto) => {
    setPhotos((prev) => prev.filter((item) => item.id !== photo.id));
    void app.removeLabPhoto(photo.id, photo.uri);
  };

  const save = async () => {
    if (!name.trim()) {
      setError(t(lang, 'labNameRequired'));
      return;
    }
    const test: LabTest = {
      id: testId,
      personId: props.personId,
      name: name.trim(),
      dateKey,
      place: place.trim(),
      values: values
        .map((row) => ({
          id: row.id,
          name: row.name.trim(),
          value: row.value.trim(),
          unit: row.unit.trim(),
          referenceRange: row.referenceRange.trim(),
        }))
        // A row the user opened and never filled is not a value.
        .filter((row) => row.name || row.value || row.unit || row.referenceRange),
      notes: notes.trim(),
      createdAt: editing?.createdAt ?? new Date().toISOString(),
      photos,
    };
    await app.upsertLab(test);
    props.onDone();
  };

  const remove = () => {
    if (!editing) return;
    const testId = editing.id;
    setConfirmingDelete(false);
    void app.removeLab(testId).then(props.onDone);
  };

  return (
    <View style={styles.screen}>
      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: space(36) + insets.bottom }]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <SubHeader
          title={t(lang, editing ? 'editLab' : 'addLab')}
          onBack={props.onDone}
          backLabel={t(lang, 'back')}
        />

        <Card style={{ marginBottom: space(3) }}>
          <Field
            label={t(lang, 'labName')}
            value={name}
            onChangeText={setName}
            placeholder={t(lang, 'labNamePlaceholder')}
            rtl={rtl}
          />
          <AppText variant="caption" color={palette.muted} rtl={rtl} style={{ marginBottom: space(2) }}>
            {t(lang, 'labDate')}
          </AppText>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t(lang, 'pickDate')}
            onPress={() => setPickingDate(true)}
            style={[styles.dateButton, { flexDirection: rtl ? 'row-reverse' : 'row' }]}
          >
            <Ionicons name="calendar-outline" size={18} color={palette.primary} />
            <AppText variant="body" rtl={rtl} style={{ flex: 1 }}>
              {formatDateKeyLabel(dateKey, lang)}
            </AppText>
            <Ionicons name="chevron-down" size={16} color={palette.muted} />
          </Pressable>
          <View style={{ height: space(3) }} />
          <Field
            label={t(lang, 'labPlace')}
            value={place}
            onChangeText={setPlace}
            placeholder={t(lang, 'labPlacePlaceholder')}
            rtl={rtl}
          />
        </Card>

        <Card style={{ marginBottom: space(3) }}>
          <View style={[styles.valueHead, { flexDirection: rtl ? 'row-reverse' : 'row' }]}>
            <AppText variant="caption" color={palette.muted} rtl={rtl} style={{ flex: 1 }}>
              {t(lang, 'labResult')}
            </AppText>
            {values.length > 1 ? (
              <AppText variant="tiny" color={palette.muted} rtl={rtl}>
                {valuesCountLabel(lang, values.length)}
              </AppText>
            ) : null}
          </View>

          {values.map((row, index) => (
            <View key={row.id} style={[styles.valueBox, index === 0 ? null : { marginTop: space(3) }]}>
              <View style={[styles.valueTop, { flexDirection: rtl ? 'row-reverse' : 'row' }]}>
                {values.length > 1 ? (
                  <AppText variant="tiny" color={palette.muted} rtl={rtl} style={{ flex: 1 }}>
                    {t(lang, 'labValueNumber', { n: index + 1 })}
                  </AppText>
                ) : (
                  <View style={{ flex: 1 }} />
                )}
                <IconButton
                  name="close"
                  size={16}
                  tone="plain"
                  onPress={() => removeValue(row.id)}
                  accessibilityLabel={t(lang, 'labRemoveValue')}
                />
              </View>
              <Field
                label={t(lang, 'labValueName')}
                value={row.name}
                onChangeText={(text) => setValueField(row.id, 'name', text)}
                placeholder={t(lang, 'labValueNamePlaceholder')}
                rtl={rtl}
              />
              <View style={[styles.pair, { flexDirection: rtl ? 'row-reverse' : 'row' }]}>
                <View style={{ flex: 2 }}>
                  <Field
                    label={t(lang, 'labValue')}
                    value={row.value}
                    onChangeText={(text) => setValueField(row.id, 'value', text)}
                    placeholder="12.5"
                    ltr
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Field
                    label={t(lang, 'labUnit')}
                    value={row.unit}
                    onChangeText={(text) => setValueField(row.id, 'unit', text)}
                    placeholder="g/dL"
                    ltr
                  />
                </View>
              </View>
              <Field
                label={t(lang, 'labReference')}
                value={row.referenceRange}
                onChangeText={(text) => setValueField(row.id, 'referenceRange', text)}
                placeholder="10 - 15"
                ltr
                hint={index === 0 ? t(lang, 'labReferenceHint') : undefined}
              />
            </View>
          ))}

          <Button
            label={t(lang, 'labAddValue')}
            icon="add"
            variant="tonal"
            compact
            onPress={addValue}
          />
        </Card>

        <Card style={{ marginBottom: space(3) }}>
          <Field
            label={t(lang, 'notes')}
            value={notes}
            onChangeText={setNotes}
            placeholder={t(lang, 'notesPlaceholder')}
            rtl={rtl}
            multiline
          />
        </Card>

        <Card style={{ marginBottom: space(3) }}>
          <View style={[styles.photoHead, { flexDirection: rtl ? 'row-reverse' : 'row' }]}>
            <AppText variant="caption" color={palette.muted} rtl={rtl} style={{ flex: 1 }}>
              {t(lang, 'photos')}
            </AppText>
            <AppText variant="tiny" color={palette.muted} rtl={rtl}>
              {photos.length > 0
                ? photosCountLabel(lang, photos.length)
                : t(lang, 'labNoPhotos')}
            </AppText>
          </View>
          {photos.length === 0 ? null : (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={[
                styles.photos,
                { flexDirection: rtl ? 'row-reverse' : 'row', flexGrow: 1 },
              ]}
            >
              {photos.map((photo, index) => (
                <View key={photo.id} style={styles.photoWrap}>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={t(lang, 'previewPhoto')}
                    onPress={() => setViewerIndex(index)}
                  >
                    <Image source={{ uri: photo.uri }} style={styles.photo} />
                  </Pressable>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={t(lang, 'delete')}
                    onPress={() => removePhoto(photo)}
                    style={styles.photoRemove}
                  >
                    <Ionicons name="close" size={12} color={palette.white} />
                  </Pressable>
                </View>
              ))}
            </ScrollView>
          )}
          <Button
            label={t(lang, 'addPhotos')}
            icon="images-outline"
            variant="tonal"
            compact
            onPress={askForPhoto}
            disabled={busy}
            style={{ marginTop: space(3) }}
          />
          <AppText
            variant="tiny"
            color={palette.muted}
            rtl={rtl}
            style={{ marginTop: space(2) }}
          >
            {t(lang, 'multiPhotoHint')}
          </AppText>
        </Card>

        {error ? (
          <AppText variant="caption" color={palette.danger} rtl={rtl} style={{ marginBottom: space(3) }}>
            {error}
          </AppText>
        ) : null}

        <Button label={t(lang, 'save')} icon="checkmark" onPress={() => void save()} disabled={busy} />

        {editing ? (
          <Button
            label={t(lang, 'deleteLabAction')}
            icon="trash-outline"
            variant="danger"
            onPress={() => setConfirmingDelete(true)}
            style={{ marginTop: space(3) }}
          />
        ) : null}
      </ScrollView>

      <DatePickerSheet
        visible={pickingDate}
        initial={dateKey}
        onClose={() => setPickingDate(false)}
        onPick={(picked) => {
          setDateKey(picked);
          setPickingDate(false);
        }}
        rtl={rtl}
        lang={lang}
      />
      <OptionSheet
        visible={pickingPhoto}
        title={t(lang, 'addPhoto')}
        onClose={() => setPickingPhoto(false)}
        rtl={rtl}
        options={[
          {
            key: 'camera',
            label: t(lang, 'fromCamera'),
            hint: t(lang, 'cameraHint'),
            icon: 'camera-outline',
            onPress: () => void addPhoto('camera'),
          },
          {
            key: 'library',
            label: t(lang, 'fromLibrary'),
            hint: t(lang, 'multiPhotoHint'),
            icon: 'images-outline',
            onPress: () => void addPhoto('library'),
          },
        ]}
      />
      <ConfirmSheet
        visible={confirmingDelete}
        title={t(lang, 'deleteLabTitle')}
        body={t(lang, 'deleteLabBody')}
        confirmLabel={t(lang, 'delete')}
        cancelLabel={t(lang, 'keep')}
        onConfirm={remove}
        onClose={() => setConfirmingDelete(false)}
        rtl={rtl}
      />
      <PhotoViewer
        uris={photos.map((photo) => photo.uri)}
        index={viewerIndex}
        onClose={() => setViewerIndex(null)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: palette.bg },
  content: { padding: space(5) },
  dateButton: {
    alignItems: 'center',
    backgroundColor: palette.surfaceSoft,
    borderRadius: radius.control,
    gap: space(2),
    paddingHorizontal: space(4),
    paddingVertical: space(3.5),
  },
  photoHead: { alignItems: 'center', gap: space(2) },
  valueHead: { alignItems: 'center', gap: space(2) },
  valueBox: {
    // Outlined rather than tinted: the fields inside are tinted, and a tinted
    // box would hide them.
    borderColor: palette.line,
    borderRadius: radius.control,
    borderWidth: 1,
    paddingHorizontal: space(3),
    paddingTop: space(2),
  },
  valueTop: { alignItems: 'center' },
  pair: { gap: space(2) },
  photos: { gap: space(2), marginTop: space(3) },
  photoWrap: { position: 'relative' },
  photo: { borderRadius: radius.control, height: 88, width: 88 },
  photoRemove: {
    alignItems: 'center',
    backgroundColor: palette.danger,
    borderRadius: radius.pill,
    height: 22,
    justifyContent: 'center',
    position: 'absolute',
    top: -6,
    width: 22,
  },
});

/** A fresh value row, with its id kept for the whole time the screen is open. */
function blankValue(): LabValue {
  return { id: newId('labval'), name: '', value: '', unit: '', referenceRange: '' };
}
