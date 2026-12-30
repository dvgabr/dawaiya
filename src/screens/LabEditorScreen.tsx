import React, { useState } from 'react';
import { Alert, Image, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { LabPhoto, LabTest } from '../domain/types';
import { dateKeyOf } from '../domain/time';
import { formatDateKeyLabel, t } from '../i18n/strings';
import { newId } from '../db/db';
import { useApp } from '../state/AppState';
import {
  AppText,
  Button,
  Card,
  DatePickerSheet,
  Field,
  SubHeader,
} from '../ui/components';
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
  const [value, setValue] = useState(editing?.value ?? '');
  const [unit, setUnit] = useState(editing?.unit ?? '');
  const [referenceRange, setReferenceRange] = useState(editing?.referenceRange ?? '');
  const [notes, setNotes] = useState(editing?.notes ?? '');
  const [photos, setPhotos] = useState<LabPhoto[]>(editing?.photos ?? []);
  const [pickingDate, setPickingDate] = useState(false);
  const [pickingPhoto, setPickingPhoto] = useState(false);
  const [viewerIndex, setViewerIndex] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // One id for the lifetime of the screen, so photos taken before the first
  // save stay attached to the record that gets saved.
  const [testId] = useState(() => editing?.id ?? newId('lab'));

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
      value: value.trim(),
      unit: unit.trim(),
      referenceRange: referenceRange.trim(),
      notes: notes.trim(),
      createdAt: editing?.createdAt ?? new Date().toISOString(),
      photos,
    };
    await app.upsertLab(test);
    props.onDone();
  };

  const remove = () => {
    if (!editing) return;
    Alert.alert(t(lang, 'deleteLabTitle'), t(lang, 'deleteLabBody'), [
      { text: t(lang, 'keep'), style: 'cancel' },
      {
        text: t(lang, 'delete'),
        style: 'destructive',
        onPress: () => {
          void app.removeLab(editing.id).then(props.onDone);
        },
      },
    ]);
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
          <AppText variant="caption" color={palette.muted} rtl={rtl} style={{ marginBottom: space(3) }}>
            {t(lang, 'labResult')}
          </AppText>
          <View style={[styles.pair, { flexDirection: rtl ? 'row-reverse' : 'row' }]}>
            <View style={{ flex: 2 }}>
              <Field
                label={t(lang, 'labValue')}
                value={value}
                onChangeText={setValue}
                placeholder="12.5"
                ltr
              />
            </View>
            <View style={{ flex: 1 }}>
              <Field
                label={t(lang, 'labUnit')}
                value={unit}
                onChangeText={setUnit}
                placeholder="g/dL"
                ltr
              />
            </View>
          </View>
          <Field
            label={t(lang, 'labReference')}
            value={referenceRange}
            onChangeText={setReferenceRange}
            placeholder="10 - 15"
            ltr
            hint={t(lang, 'labReferenceHint')}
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
                ? t(lang, 'photosCount', { n: photos.length })
                : t(lang, 'labNoPhotos')}
            </AppText>
          </View>
          {photos.length === 0 ? null : (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={[styles.photos, { flexDirection: rtl ? 'row-reverse' : 'row' }]}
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
            onPress={remove}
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
