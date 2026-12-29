import React, { useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, View } from 'react-native';

import type { MedForm, Medication } from '../domain/types';
import { MED_FORMS } from '../domain/types';
import { normalizeTimes } from '../domain/schedule';
import { addDaysToKey, dateKeyOf } from '../domain/time';
import { formLabel, formatMonthYear, formatTimeLabel, t } from '../i18n/strings';
import { newId } from '../db/db';
import { useApp } from '../state/AppState';
import {
  AppText,
  Button,
  Field,
  SectionLabel,
  Segmented,
  Stepper,
  TimePickerSheet,
} from '../ui/components';
import { palette, radius, space } from '../ui/theme';

export function MedicationScreen(props: {
  personId: string;
  medication?: Medication;
  onDone: () => void;
}) {
  const app = useApp();
  const { lang, rtl } = app;
  const editing = props.medication;

  const [name, setName] = useState(editing?.name ?? '');
  const [dose, setDose] = useState(editing?.dose ?? '');
  const [form, setForm] = useState<MedForm>(editing?.form ?? 'tablet');
  const [times, setTimes] = useState<string[]>(normalizeTimes(editing?.times ?? ['08:00']));
  const [startDate, setStartDate] = useState(editing?.startDate ?? dateKeyOf(new Date()));
  const [ongoing, setOngoing] = useState(editing ? editing.durationDays === null : true);
  const [durationDays, setDurationDays] = useState(editing?.durationDays ?? 7);
  const [trackStock, setTrackStock] = useState(editing ? editing.dosesLeft !== null : false);
  const [dosesLeft, setDosesLeft] = useState(editing?.dosesLeft ?? 30);
  const [notes, setNotes] = useState(editing?.notes ?? '');
  const [pickerFor, setPickerFor] = useState<number | 'new' | null>(null);
  const [error, setError] = useState<string | null>(null);

  const save = async () => {
    if (!name.trim()) {
      setError(t(lang, 'medNameRequired'));
      return;
    }
    if (times.length === 0) {
      setError(t(lang, 'timesRequired'));
      return;
    }
    const medication: Medication = {
      id: editing?.id ?? newId('med'),
      personId: props.personId,
      name: name.trim(),
      dose: dose.trim(),
      form,
      times: normalizeTimes(times),
      startDate,
      durationDays: ongoing ? null : Math.max(1, durationDays),
      dosesLeft: trackStock ? Math.max(0, dosesLeft) : null,
      notes: notes.trim(),
      createdAt: editing?.createdAt ?? new Date().toISOString(),
    };
    await app.upsertMedication(medication);
    props.onDone();
  };

  const remove = () => {
    if (!editing) return;
    Alert.alert(t(lang, 'deleteMedTitle', { name: editing.name }), t(lang, 'deleteMedBody'), [
      { text: t(lang, 'keep'), style: 'cancel' },
      {
        text: t(lang, 'delete'),
        style: 'destructive',
        onPress: () => {
          void app.removeMedication(editing.id).then(props.onDone);
        },
      },
    ]);
  };

  const applyTime = (index: number | 'new', timeKey: string) => {
    setTimes((current) => {
      const next = [...current];
      if (index === 'new') next.push(timeKey);
      else next[index] = timeKey;
      return normalizeTimes(next);
    });
  };

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
    >
      <AppText variant="display" rtl={rtl} style={{ marginBottom: space(4) }}>
        {editing ? t(lang, 'editMed') : t(lang, 'addMed')}
      </AppText>

      <Field
        label={t(lang, 'medName')}
        value={name}
        onChangeText={(value) => {
          setName(value);
          setError(null);
        }}
        placeholder={t(lang, 'medNamePlaceholder')}
        rtl={rtl}
      />
      <Field
        label={t(lang, 'dose')}
        value={dose}
        onChangeText={setDose}
        placeholder={t(lang, 'dosePlaceholder')}
        rtl={rtl}
      />

      <SectionLabel rtl={rtl}>{t(lang, 'form')}</SectionLabel>
      <View style={styles.chips}>
        {MED_FORMS.map((value) => {
          const active = value === form;
          return (
            <Pressable
              key={value}
              onPress={() => setForm(value)}
              style={[styles.chip, active ? styles.chipActive : null]}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
            >
              <AppText variant="small" color={active ? palette.primaryInk : palette.inkSoft}>
                {formLabel(lang, value)}
              </AppText>
            </Pressable>
          );
        })}
      </View>

      <SectionLabel rtl={rtl}>{t(lang, 'times')}</SectionLabel>
      <View style={{ gap: space(2) }}>
        {times.map((time, index) => (
          <View
            key={`${time}-${index}`}
            style={[styles.timeGroup, { flexDirection: rtl ? 'row-reverse' : 'row' }]}
          >
            <Pressable
              onPress={() => setPickerFor(index)}
              style={styles.timeButton}
              accessibilityRole="button"
            >
              <AppText variant="strong">{formatTimeLabel(time, lang)}</AppText>
            </Pressable>
            <Pressable
              onPress={() => setTimes((current) => current.filter((_, i) => i !== index))}
              accessibilityRole="button"
              accessibilityLabel={t(lang, 'removeTime')}
              style={[styles.removeTime, { borderColor: palette.line }]}
            >
              <AppText variant="h2" color={palette.muted}>
                ×
              </AppText>
            </Pressable>
          </View>
        ))}
        <Button
          label={t(lang, 'addTime')}
          onPress={() => setPickerFor('new')}
          variant="soft"
          compact
        />
      </View>

      <SectionLabel rtl={rtl}>{t(lang, 'startDate')}</SectionLabel>
      <View style={[styles.dateGroup, { flexDirection: rtl ? 'row-reverse' : 'row' }]}>
        <Pressable
          onPress={() => setStartDate((key) => addDaysToKey(key, -1))}
          accessibilityRole="button"
          style={styles.dateStep}
        >
          <AppText variant="h2" color={palette.inkSoft}>
            −
          </AppText>
        </Pressable>
        <View style={[styles.dateLabel, { borderColor: palette.line }]}>
          <AppText variant="strong" rtl={rtl}>
            {formatMonthYear(startDate, lang)}
          </AppText>
        </View>
        <Pressable
          onPress={() => setStartDate((key) => addDaysToKey(key, 1))}
          accessibilityRole="button"
          style={styles.dateStep}
        >
          <AppText variant="h2" color={palette.inkSoft}>
            +
          </AppText>
        </Pressable>
      </View>

      <SectionLabel rtl={rtl}>{t(lang, 'duration')}</SectionLabel>
      <Segmented
        options={[
          { value: 'ongoing', label: t(lang, 'ongoing') },
          { value: 'days', label: t(lang, 'durationDays') },
        ]}
        value={ongoing ? 'ongoing' : 'days'}
        onChange={(value) => setOngoing(value === 'ongoing')}
        rtl={rtl}
      />
      {!ongoing ? (
        <View style={{ marginTop: space(3) }}>
          <Stepper
            value={durationDays}
            onChange={setDurationDays}
            min={1}
            max={365}
            suffix={lang === 'ar' ? 'يوم' : 'days'}
            rtl={rtl}
          />
        </View>
      ) : null}

      <SectionLabel rtl={rtl}>{t(lang, 'dosesLeft')}</SectionLabel>
      <Segmented
        options={[
          { value: 'off', label: t(lang, 'noStockTracking') },
          { value: 'on', label: t(lang, 'dosesLeft') },
        ]}
        value={trackStock ? 'on' : 'off'}
        onChange={(value) => setTrackStock(value === 'on')}
        rtl={rtl}
      />
      {trackStock ? (
        <View style={{ marginTop: space(3) }}>
          <Stepper value={dosesLeft} onChange={setDosesLeft} min={0} max={999} rtl={rtl} />
        </View>
      ) : null}
      <AppText variant="tiny" color={palette.muted} rtl={rtl} style={{ marginTop: space(2) }}>
        {t(lang, 'dosesLeftHint')}
      </AppText>

      <View style={{ marginTop: space(4) }}>
        <Field
          label={t(lang, 'notes')}
          value={notes}
          onChangeText={setNotes}
          placeholder={t(lang, 'notesPlaceholder')}
          rtl={rtl}
          multiline
        />
      </View>

      {error ? (
        <AppText variant="small" color={palette.danger} rtl={rtl} style={{ marginBottom: space(3) }}>
          {error}
        </AppText>
      ) : null}

      <View style={{ gap: space(3), marginTop: space(4) }}>
        <Button label={t(lang, 'save')} onPress={() => void save()} />
        <Button label={t(lang, 'cancel')} onPress={props.onDone} variant="ghost" />
        {editing ? (
          <Button label={t(lang, 'deleteMedAction')} onPress={remove} variant="danger" />
        ) : null}
      </View>

      <TimePickerSheet
        visible={pickerFor !== null}
        initial={pickerFor !== null && pickerFor !== 'new' ? (times[pickerFor] ?? '08:00') : '08:00'}
        lang={lang}
        rtl={rtl}
        onClose={() => setPickerFor(null)}
        onPick={(timeKey) => {
          if (pickerFor === null) return;
          applyTime(pickerFor, timeKey);
        }}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: palette.bg },
  content: { padding: space(4), paddingBottom: space(10), paddingTop: space(3) },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space(2) },
  chip: {
    paddingHorizontal: space(3.5),
    paddingVertical: space(2.5),
    borderRadius: radius.pill,
    backgroundColor: palette.softNeutral,
    minHeight: 44,
    justifyContent: 'center',
  },
  chipActive: { backgroundColor: palette.primary },
  timeGroup: {
    alignItems: 'stretch',
    borderWidth: 1,
    borderColor: palette.line,
    borderRadius: radius.md,
    backgroundColor: '#FCFBF8',
    overflow: 'hidden',
  },
  timeButton: { flex: 1, minHeight: 52, alignItems: 'center', justifyContent: 'center' },
  removeTime: {
    width: 52,
    minHeight: 52,
    alignItems: 'center',
    justifyContent: 'center',
    borderLeftWidth: 1,
    borderRightWidth: 1,
  },
  dateGroup: {
    alignItems: 'stretch',
    borderWidth: 1,
    borderColor: palette.line,
    borderRadius: radius.md,
    backgroundColor: '#FCFBF8',
    overflow: 'hidden',
  },
  dateStep: { width: 60, minHeight: 52, alignItems: 'center', justifyContent: 'center' },
  dateLabel: {
    flex: 1,
    minHeight: 52,
    alignItems: 'center',
    justifyContent: 'center',
    borderLeftWidth: 1,
    borderRightWidth: 1,
  },
});
