import React, { useMemo, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { LabTest, Person } from '../domain/types';
import type { ParsedLabRow } from '../domain/labParse';
import { guessSheetTitle, parseLabSheet } from '../domain/labParse';
import { dateKeyOf } from '../domain/time';
import { t, valuesCountLabel } from '../i18n/strings';
import { newId } from '../db/db';
import { isTextRecognitionAvailable, readSheetText } from '../ocr/textRecognition';
import { useApp } from '../state/AppState';
import { AppText, Button, Card, Field, SectionTitle, SubHeader } from '../ui/components';
import { OptionSheet } from '../ui/OptionSheet';
import { palette, radius, space } from '../ui/theme';

/**
 * Reading a lab sheet the user pasted in.
 *
 * Two ways in: the on-device scanner when this build has it, or the phone's own
 * text selection copied in. Both land in the same list. Every row the parser
 * finds is shown with the line it came from,
 * and nothing is saved until the user picks the rows and presses the button.
 * The row keeps what was printed, so a value it read wrong is one the user can
 * see and fix instead of a number that quietly ends up in the record.
 */
export function LabImportScreen(props: {
  initialPersonId?: string | null;
  onBack: () => void;
  onDone: (personId: string) => void;
}) {
  const app = useApp();
  const { lang, rtl } = app;
  const insets = useSafeAreaInsets();

  const [personId, setPersonId] = useState<string | null>(
    props.initialPersonId ?? (app.people.length === 1 ? app.people[0].id : null),
  );
  const [text, setText] = useState('');
  // The photo the text was read from, kept so it can go on the test.
  const [photoUri, setPhotoUri] = useState<string | null>(null);
  // The name the sheet gets: what the heading suggests until the user types one.
  const [nameTyped, setNameTyped] = useState<string | null>(null);
  const [dropped, setDropped] = useState<Set<number>>(() => new Set());
  const [busy, setBusy] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [pickingScan, setPickingScan] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Hidden rather than broken: in Expo Go, or in a build made before the
  // scanner was installed, there is no native module to call.
  const scannerReady = isTextRecognitionAvailable();

  const rows = useMemo(() => parseLabSheet(text), [text]);
  const picked = rows.filter((_, index) => !dropped.has(index));
  const suggestedName = useMemo(() => guessSheetTitle(text), [text]);
  const testName = nameTyped ?? suggestedName;

  const toggle = (index: number) => {
    setDropped((prev) => {
      const next = new Set(prev);
      if (next.has(index)) next.delete(index);
      else next.add(index);
      return next;
    });
  };

  const applyScanned = (scanned: string) => {
    if (!scanned) {
      setError(t(lang, 'labScanEmpty'));
      return;
    }
    setError(null);
    setText(scanned);
    setDropped(new Set());
    setNameTyped(null);
  };

  const scan = async (source: 'camera' | 'library', crop: boolean) => {
    try {
      setScanning(true);
      setError(null);
      // allowsEditing hands the photo to the phone's own crop screen: free-form
      // on Android, square on iOS. What comes back is the cropped picture, and
      // that is what gets read and what stays with the test.
      const options: ImagePicker.ImagePickerOptions = { quality: 1, allowsEditing: crop };
      if (source === 'camera') {
        const permission = await ImagePicker.requestCameraPermissionsAsync();
        if (!permission.granted) return;
        const result = await ImagePicker.launchCameraAsync(options);
        if (result.canceled || !result.assets[0]) return;
        setPhotoUri(result.assets[0].uri);
        applyScanned(await readSheetText(result.assets[0].uri));
      } else {
        const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (!permission.granted) return;
        const result = await ImagePicker.launchImageLibraryAsync(options);
        if (result.canceled || !result.assets[0]) return;
        setPhotoUri(result.assets[0].uri);
        applyScanned(await readSheetText(result.assets[0].uri));
      }
    } catch {
      setError(t(lang, 'labScanFailed'));
    } finally {
      setScanning(false);
    }
  };

  const askToScan = () => setPickingScan(true);

  const save = async () => {
    if (!personId || picked.length === 0) return;
    const name = testName.trim();
    if (!name) {
      setError(t(lang, 'labNameRequired'));
      return;
    }
    try {
      setBusy(true);
      // One test, and every row the user kept becomes a value under it.
      const test: LabTest = {
        id: newId('lab'),
        personId,
        name,
        dateKey: dateKeyOf(new Date()),
        place: '',
        values: picked.map((row) => ({
          id: newId('labval'),
          name: row.name,
          value: row.value,
          unit: row.unit,
          referenceRange: row.referenceRange,
        })),
        notes: '',
        createdAt: new Date().toISOString(),
        photos: [],
      };
      await app.upsertLab(test);
      if (photoUri) {
        // The sheet that was read is kept with the values it gave.
        try {
          await app.addLabPhoto(test.id, photoUri);
        } catch {
          // The values are saved; the photo can still be added from the test.
        }
      }
      props.onDone(personId);
    } catch {
      setError(t(lang, 'labImportFailed'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={styles.screen}>
      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: space(36) + insets.bottom }]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <SubHeader
          title={t(lang, 'labImport')}
          onBack={props.onBack}
          backLabel={t(lang, 'back')}
        />

        {scannerReady ? (
          <Card style={{ marginBottom: space(3) }}>
            <Button
              label={t(lang, 'labScan')}
              icon="camera-outline"
              variant="tonal"
              onPress={askToScan}
              disabled={scanning || busy}
            />
            <AppText
              variant="caption"
              color={palette.muted}
              rtl={rtl}
              style={{ marginTop: space(3) }}
            >
              {scanning ? t(lang, 'labScanBusy') : t(lang, 'labScanHint')}
            </AppText>
            {photoUri ? (
              <View style={[styles.scanPhoto, { flexDirection: rtl ? 'row-reverse' : 'row' }]}>
                <Image source={{ uri: photoUri }} style={styles.scanThumb} />
                <AppText variant="tiny" color={palette.muted} rtl={rtl} style={{ flex: 1 }}>
                  {t(lang, 'labScanPhotoKept')}
                </AppText>
              </View>
            ) : null}
          </Card>
        ) : null}

        <Card style={{ marginBottom: space(3) }}>
          <AppText variant="caption" color={palette.muted} rtl={rtl} style={{ marginBottom: space(3) }}>
            {t(lang, scannerReady ? 'labPasteHintScan' : 'labImportHint')}
          </AppText>
          <Field
            label={t(lang, 'labPasteLabel')}
            value={text}
            onChangeText={setText}
            placeholder={t(lang, 'labPastePlaceholder')}
            rtl={rtl}
            multiline
          />
        </Card>

        <Card style={{ marginBottom: space(3) }}>
          <AppText variant="caption" color={palette.muted} rtl={rtl} style={{ marginBottom: space(3) }}>
            {t(lang, 'labImportPerson')}
          </AppText>
          <View style={[styles.people, { flexDirection: rtl ? 'row-reverse' : 'row' }]}>
            {app.people.map((person: Person) => {
              const active = person.id === personId;
              return (
                <Pressable
                  key={person.id}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  accessibilityLabel={person.name}
                  onPress={() => setPersonId(person.id)}
                  style={[
                    styles.chip,
                    {
                      backgroundColor: active ? person.color : palette.surfaceSoft,
                      borderColor: active ? person.color : palette.line,
                    },
                  ]}
                >
                  <AppText variant="caption" color={active ? palette.white : palette.inkSoft}>
                    {person.name}
                  </AppText>
                </Pressable>
              );
            })}
          </View>
        </Card>

        {rows.length > 0 ? (
          <Card style={{ marginBottom: space(3) }}>
            <Field
              label={t(lang, 'labName')}
              value={testName}
              onChangeText={setNameTyped}
              placeholder={t(lang, 'labNamePlaceholder')}
              rtl={rtl}
              hint={t(lang, 'labImportNameHint')}
            />
            <AppText variant="tiny" color={palette.muted} rtl={rtl}>
              {valuesCountLabel(lang, picked.length)}
            </AppText>
          </Card>
        ) : null}

        {text.trim().length > 0 ? (
          <View style={{ marginBottom: space(2) }}>
            <SectionTitle rtl={rtl}>{t(lang, 'labParsedTitle')}</SectionTitle>
          </View>
        ) : null}

        {text.trim().length > 0 && rows.length === 0 ? (
          <Card style={{ marginBottom: space(3) }}>
            <AppText variant="body" color={palette.muted} rtl={rtl}>
              {t(lang, 'labParsedEmpty')}
            </AppText>
          </Card>
        ) : null}

        {rows.map((row, index) => {
          const active = !dropped.has(index);
          return (
            <ParsedRow
              key={`${row.name}-${row.value}-${index}`}
              row={row}
              active={active}
              rtl={rtl}
              onToggle={() => toggle(index)}
            />
          );
        })}

        {error ? (
          <AppText variant="caption" color={palette.danger} rtl={rtl} style={{ marginBottom: space(3) }}>
            {error}
          </AppText>
        ) : null}

        {personId === null ? (
          <AppText variant="caption" color={palette.muted} rtl={rtl} style={{ marginBottom: space(2) }}>
            {t(lang, 'labImportPickPerson')}
          </AppText>
        ) : null}

        <Button
          label={t(lang, 'labImportAdd')}
          icon="checkmark"
          onPress={() => void save()}
          disabled={busy || personId === null || picked.length === 0}
        />
      </ScrollView>

      <OptionSheet
        visible={pickingScan}
        title={t(lang, 'labScan')}
        onClose={() => setPickingScan(false)}
        rtl={rtl}
        options={[
          {
            key: 'camera-crop',
            label: t(lang, 'scanCameraCrop'),
            hint: t(lang, 'scanCropHint'),
            icon: 'crop-outline',
            onPress: () => void scan('camera', true),
          },
          {
            key: 'camera',
            label: t(lang, 'scanCameraFast'),
            hint: t(lang, 'scanNoCropHint'),
            icon: 'camera-outline',
            onPress: () => void scan('camera', false),
          },
          {
            key: 'library-crop',
            label: t(lang, 'scanLibraryCrop'),
            hint: t(lang, 'scanPickCropHint'),
            icon: 'images-outline',
            onPress: () => void scan('library', true),
          },
          {
            key: 'library',
            label: t(lang, 'scanLibraryFast'),
            hint: t(lang, 'scanPickNoCropHint'),
            icon: 'image-outline',
            onPress: () => void scan('library', false),
          },
        ]}
      />
    </View>
  );
}

function ParsedRow(props: {
  row: ParsedLabRow;
  active: boolean;
  rtl: boolean;
  onToggle: () => void;
}) {
  const { row, active, rtl } = props;
  const valueLabel = [row.value, row.unit].filter(Boolean).join(' ');
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      accessibilityLabel={row.name}
      onPress={props.onToggle}
      style={({ pressed }) => [
        styles.row,
        { flexDirection: rtl ? 'row-reverse' : 'row', opacity: pressed ? 0.85 : 1 },
      ]}
    >
      <View
        style={[
          styles.check,
          {
            backgroundColor: active ? palette.primary : palette.surfaceSoft,
            borderColor: active ? palette.primary : palette.line,
          },
        ]}
      >
        {active ? <Ionicons name="checkmark" size={14} color={palette.white} /> : null}
      </View>
      <View style={{ flex: 1 }}>
        <AppText variant="bodyStrong" rtl={rtl} numberOfLines={2}>
          {row.name}
        </AppText>
        <View style={[styles.meta, { flexDirection: rtl ? 'row-reverse' : 'row' }]}>
          {valueLabel ? (
            <AppText variant="caption" color={palette.inkSoft} rtl={false}>
              {valueLabel}
            </AppText>
          ) : null}
          {row.referenceRange ? (
            <AppText variant="caption" color={palette.muted} rtl={false}>
              {`${'\u200e'}${row.referenceRange}${'\u200e'}`}
            </AppText>
          ) : null}
        </View>
        <AppText variant="tiny" color={palette.muted} rtl={rtl} numberOfLines={1}>
          {row.source}
        </AppText>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  scanPhoto: { alignItems: 'center', gap: space(2), marginTop: space(3) },
  scanThumb: { borderRadius: radius.control, height: 56, width: 56 },
  screen: { flex: 1, backgroundColor: palette.bg },
  content: { padding: space(5) },
  people: { flexWrap: 'wrap', gap: space(2) },
  chip: {
    borderRadius: radius.pill,
    borderWidth: 1,
    paddingHorizontal: space(4),
    paddingVertical: space(2),
  },
  row: {
    alignItems: 'center',
    backgroundColor: palette.surface,
    borderRadius: radius.card,
    gap: space(3),
    marginBottom: space(2),
    padding: space(4),
  },
  check: {
    alignItems: 'center',
    borderRadius: radius.pill,
    borderWidth: 1,
    height: 24,
    justifyContent: 'center',
    width: 24,
  },
  meta: { alignItems: 'center', flexWrap: 'wrap', gap: space(2), marginTop: space(1) },
});
