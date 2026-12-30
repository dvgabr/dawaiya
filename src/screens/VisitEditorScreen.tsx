import React, { useState } from 'react';
import { Alert, Image, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { Visit, VisitPhoto, VisitStatus } from '../domain/types';
import { VISIT_STATUSES } from '../domain/types';
import { dateKeyOf } from '../domain/time';
import { formatDateKeyLabel, formatTimeParts, t } from '../i18n/strings';
import { newId } from '../db/db';
import { useApp } from '../state/AppState';
import {
  AppText,
  Button,
  Card,
  DatePickerSheet,
  Field,
  IconButton,
  Segmented,
  SubHeader,
  TimePickerSheet,
} from '../ui/components';
import { PhotoViewer } from '../ui/PhotoViewer';
import { VisitStatusChip } from '../ui/VisitsSection';
import { palette, radius, space } from '../ui/theme';

const STATUS_KEYS = {
  planned: 'visitPlanned',
  confirmed: 'visitConfirmed',
  done: 'visitDone',
  cancelled: 'visitCancelled',
} as const;

export function VisitEditorScreen(props: {
  personId: string;
  visit?: Visit;
  onDone: () => void;
}) {
  const app = useApp();
  const { lang, rtl } = app;
  const insets = useSafeAreaInsets();
  const editing = props.visit;

  const [dateKey, setDateKey] = useState(editing?.dateKey ?? dateKeyOf(new Date()));
  const [timeKey, setTimeKey] = useState<string | null>(editing?.timeKey ?? null);
  const [doctor, setDoctor] = useState(editing?.doctor ?? '');
  const [specialty, setSpecialty] = useState(editing?.specialty ?? '');
  const [phone, setPhone] = useState(editing?.phone ?? '');
  const [notes, setNotes] = useState(editing?.notes ?? '');
  const [status, setStatus] = useState<VisitStatus>(editing?.status ?? 'planned');
  const [pickingTime, setPickingTime] = useState(false);
  const [pickingDate, setPickingDate] = useState(false);
  const [busy, setBusy] = useState(false);
  const [photos, setPhotos] = useState<VisitPhoto[]>(editing?.photos ?? []);
  const [viewerIndex, setViewerIndex] = useState<number | null>(null);

  // Keep one id for the lifetime of the screen so photos taken before the
  // first save stay attached to the visit that gets saved.
  const [visitId] = useState(() => editing?.id ?? newId('visit'));

  const save = async () => {
    const visit: Visit = {
      id: visitId,
      personId: props.personId,
      dateKey,
      timeKey,
      doctor: doctor.trim(),
      specialty: specialty.trim(),
      phone: phone.trim(),
      notes: notes.trim(),
      status,
      createdAt: editing?.createdAt ?? new Date().toISOString(),
      photos: editing?.photos ?? [],
    };
    await app.upsertVisit(visit);
    props.onDone();
  };

  const pickPhoto = async (from: 'camera' | 'library') => {
    setBusy(true);
    try {
      if (from === 'camera') {
        const permission = await ImagePicker.requestCameraPermissionsAsync();
        if (!permission.granted) return;
        const result = await ImagePicker.launchCameraAsync({ quality: 0.7 });
        if (!result.canceled && result.assets[0]) {
          const photo = await app.addVisitPhoto(visitId, result.assets[0].uri);
          setPhotos((prev) => [...prev, photo]);
        }
      } else {
        const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (!permission.granted) return;
        const result = await ImagePicker.launchImageLibraryAsync({ quality: 0.7 });
        if (!result.canceled && result.assets[0]) {
          const photo = await app.addVisitPhoto(visitId, result.assets[0].uri);
          setPhotos((prev) => [...prev, photo]);
        }
      }
    } catch {
      Alert.alert(t(lang, 'photoFailed'));
    } finally {
      setBusy(false);
    }
  };

  const removePhoto = async (photo: VisitPhoto) => {
    await app.removeVisitPhoto(photo.id, photo.uri);
    setPhotos((prev) => prev.filter((item) => item.id !== photo.id));
  };

  const remove = () => {
    if (!editing) return;
    Alert.alert(t(lang, 'deleteVisitTitle'), t(lang, 'deleteVisitBody'), [
      { text: t(lang, 'keep'), style: 'cancel' },
      {
        text: t(lang, 'delete'),
        style: 'destructive',
        onPress: () => {
          void app.removeVisit(editing.id).then(props.onDone);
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
          title={editing ? t(lang, 'editVisit') : t(lang, 'addVisit')}
          onBack={props.onDone}
          backLabel={t(lang, 'back')}
          backIcon="close"
          style={{ marginBottom: space(5) }}
        />

        <Card style={{ marginBottom: space(3) }}>
          <AppText variant="caption" color={palette.muted} rtl={rtl} style={{ marginBottom: space(3) }}>
            {t(lang, 'visitDate')}
          </AppText>
          <Pressable
            onPress={() => setPickingDate(true)}
            accessibilityRole="button"
            accessibilityLabel={t(lang, 'pickDate')}
            style={[styles.dateButton, { flexDirection: rtl ? 'row-reverse' : 'row' }]}
          >
            <Ionicons name="calendar-outline" size={20} color={palette.primary} />
            <AppText variant="bodyStrong" rtl={rtl} style={{ flex: 1 }}>
              {formatDateKeyLabel(dateKey, lang)}
            </AppText>
            <Ionicons
              name={rtl ? 'chevron-back' : 'chevron-forward'}
              size={16}
              color={palette.muted}
            />
          </Pressable>

          <AppText
            variant="caption"
            color={palette.muted}
            rtl={rtl}
            style={{ marginTop: space(5), marginBottom: space(3) }}
          >
            {t(lang, 'visitTime')}
          </AppText>
          <View style={[styles.dateRow, { flexDirection: rtl ? 'row-reverse' : 'row' }]}>
            <Pressable
              onPress={() => setPickingTime(true)}
              accessibilityRole="button"
              style={[styles.timeButton, { flex: 1 }]}
            >
              {timeKey ? (
                <AppText variant="bodyStrong">
                  {`${formatTimeParts(timeKey, lang).clock} ${formatTimeParts(timeKey, lang).period}`}
                </AppText>
              ) : (
                <View style={{ flexDirection: rtl ? 'row-reverse' : 'row', alignItems: 'center', gap: space(2) }}>
                  <Ionicons name="time-outline" size={18} color={palette.muted} />
                  <AppText variant="body" color={palette.muted}>
                    {t(lang, 'visitTimeEmpty')}
                  </AppText>
                </View>
              )}
            </Pressable>
            {timeKey ? (
              <IconButton name="close-circle-outline" tone="soft" onPress={() => setTimeKey(null)} />
            ) : null}
          </View>
        </Card>

        <Card style={{ marginBottom: space(3) }}>
          <Field
            label={t(lang, 'visitDoctor')}
            value={doctor}
            onChangeText={setDoctor}
            rtl={rtl}
            placeholder={t(lang, 'visitDoctor')}
          />
          <Field
            label={t(lang, 'visitSpecialty')}
            value={specialty}
            onChangeText={setSpecialty}
            rtl={rtl}
            placeholder={t(lang, 'visitSpecialty')}
          />
          <Field
            label={t(lang, 'visitPhone')}
            value={phone}
            onChangeText={setPhone}
            rtl={rtl}
            ltr
            keyboardType="phone-pad"
            placeholder="0100 000 0000"
            hint={t(lang, 'visitPhoneHint')}
          />
          <Field
            label={t(lang, 'notes')}
            value={notes}
            onChangeText={setNotes}
            rtl={rtl}
            multiline
          />
        </Card>

        <Card style={{ marginBottom: space(3) }}>
          <AppText variant="caption" color={palette.muted} rtl={rtl} style={{ marginBottom: space(3) }}>
            {t(lang, 'visitStatusLabel')}
          </AppText>
          <Segmented
            options={VISIT_STATUSES.map((value) => ({ value, label: t(lang, STATUS_KEYS[value]) }))}
            value={status}
            onChange={setStatus}
            rtl={rtl}
          />
          <View style={{ marginTop: space(3) }}>
            <VisitStatusChip status={status} lang={lang} />
          </View>
        </Card>

        <Card>
          <AppText variant="caption" color={palette.muted} rtl={rtl} style={{ marginBottom: space(3) }}>
            {t(lang, 'photos')}
          </AppText>
          {photos.length > 0 ? (
            <View style={[styles.thumbs, { flexDirection: rtl ? 'row-reverse' : 'row' }]}>
              {photos.map((photo, index) => (
                <View key={photo.id} style={styles.photoWrap}>
                  <Pressable
                    onPress={() => setViewerIndex(index)}
                    accessibilityRole="button"
                    accessibilityLabel={t(lang, 'previewPhoto')}
                    style={({ pressed }) => [styles.thumbButton, pressed && { opacity: 0.8 }]}
                  >
                    <Image source={{ uri: photo.uri }} style={styles.thumb} />
                    <View style={styles.previewBadge}>
                      <Ionicons name="expand-outline" size={12} color={palette.white} />
                    </View>
                  </Pressable>
                  <Pressable
                    onPress={() => void removePhoto(photo)}
                    style={styles.removePhoto}
                    accessibilityRole="button"
                    hitSlop={6}
                  >
                    <Ionicons name="close" size={14} color={palette.white} />
                  </Pressable>
                </View>
              ))}
            </View>
          ) : null}
          <View style={{ flexDirection: rtl ? 'row-reverse' : 'row', gap: space(2), marginTop: space(3) }}>
            <Button
              label={t(lang, 'fromCamera')}
              icon="camera-outline"
              variant="tonal"
              compact
              disabled={busy}
              onPress={() => void pickPhoto('camera')}
              style={{ flex: 1 }}
            />
            <Button
              label={t(lang, 'fromLibrary')}
              icon="images-outline"
              variant="ghost"
              compact
              disabled={busy}
              onPress={() => void pickPhoto('library')}
              style={{ flex: 1 }}
            />
          </View>
        </Card>

        {editing ? (
          <Button
            label={t(lang, 'deleteVisitAction')}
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

      <DatePickerSheet
        visible={pickingDate}
        initial={dateKey}
        lang={lang}
        rtl={rtl}
        onClose={() => setPickingDate(false)}
        onPick={setDateKey}
      />

      <TimePickerSheet
        visible={pickingTime}
        initial={timeKey ?? '09:00'}
        lang={lang}
        rtl={rtl}
        onClose={() => setPickingTime(false)}
        onPick={setTimeKey}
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
  content: { padding: space(5), paddingBottom: space(36) },
  dateRow: { alignItems: 'center', gap: space(2) },
  dateButton: {
    minHeight: 56,
    borderRadius: radius.control,
    backgroundColor: palette.surfaceSoft,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space(3),
    paddingHorizontal: space(4),
  },
  placeholder: { alignItems: 'center', gap: space(2) },
  timeButton: {
    minHeight: 56,
    borderRadius: radius.control,
    backgroundColor: palette.surfaceSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  thumbs: { flexWrap: 'wrap', gap: space(3) },
  photoWrap: { width: 84, height: 84 },
  thumbButton: {
    width: 84,
    height: 84,
    borderRadius: radius.control,
    overflow: 'hidden',
    backgroundColor: palette.surfaceSoft,
  },
  thumb: { width: '100%', height: '100%' },
  previewBadge: {
    position: 'absolute',
    bottom: space(1.5),
    right: space(1.5),
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: 'rgba(8,12,22,0.6)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  removePhoto: {
    position: 'absolute',
    top: -7,
    right: -7,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: palette.danger,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: palette.surface,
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
