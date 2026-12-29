import React, { useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, View } from 'react-native';

import type { FoodTiming, MedForm, Medication } from '../domain/types';
import { FOOD_TIMINGS, MED_FORMS } from '../domain/types';
import { normalizeTimes } from '../domain/schedule';
import { DEFAULT_REFILL_AT } from '../domain/stock';
import { addDaysToKey, dateKeyOf } from '../domain/time';
import {
  foodTimingKeys,
  formLabel,
  formatMonthYear,
  formatTimeParts,
  t,
} from '../i18n/strings';
import { newId } from '../db/db';
import { useApp } from '../state/AppState';
import {
  AppText,
  Button,
  Card,
  Chips,
  Field,
  IconButton,
  Segmented,
  Stepper,
  TimePickerSheet,
} from '../ui/components';
import { palette, radius, space } from '../ui/theme';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export function MedicationScreen(props: {
  personId: string;
  medication?: Medication;
  onDone: () => void;
}) {
  const app = useApp();
  const { lang, rtl } = app;
  const insets = useSafeAreaInsets();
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
  const [refillAt, setRefillAt] = useState(editing?.refillAt ?? DEFAULT_REFILL_AT);
  const [notes, setNotes] = useState(editing?.notes ?? '');
  const [foodTiming, setFoodTiming] = useState<FoodTiming | null>(editing?.foodTiming ?? null);
  const [pickerFor, setPickerFor] = useState<number | 'new' | null>(null);
  const [error, setError] = useState<string | null>(null);

  // The warn level can never sit above the quantity itself: there would be
  // nothing left to warn about.
  const refillMax = Math.max(1, dosesLeft);
  const refillValue = Math.min(Math.max(1, refillAt), refillMax);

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
      refillAt: trackStock ? refillValue : null,
      foodTiming,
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
    <View style={styles.screen}>
      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: space(36) + insets.bottom }]}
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

        <AppText variant="title" rtl={rtl} style={{ marginBottom: space(5) }}>
          {editing ? t(lang, 'editMed') : t(lang, 'addMed')}
        </AppText>

        <Card style={{ marginBottom: space(3) }}>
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
        </Card>

        <Card style={{ marginBottom: space(3) }}>
          <AppText variant="caption" color={palette.muted} rtl={rtl} style={{ marginBottom: space(3) }}>
            {t(lang, 'foodTiming')}
          </AppText>
          <Chips
            options={FOOD_TIMINGS.map((value) => ({ value, label: t(lang, foodTimingKeys[value]) }))}
            value={foodTiming ?? 'any'}
            onChange={(value) => setFoodTiming(value)}
          />
        </Card>

        <Card style={{ marginBottom: space(3) }}>
          <AppText variant="caption" color={palette.muted} rtl={rtl} style={{ marginBottom: space(3) }}>
            {t(lang, 'form')}
          </AppText>
          <Chips
            options={MED_FORMS.map((value) => ({ value, label: formLabel(lang, value) }))}
            value={form}
            onChange={setForm}
          />
        </Card>

        <Card style={{ marginBottom: space(3) }}>
          <AppText variant="caption" color={palette.muted} rtl={rtl} style={{ marginBottom: space(3) }}>
            {t(lang, 'times')}
          </AppText>
          <View style={{ gap: space(2) }}>
            {times.map((time, index) => {
              const parts = formatTimeParts(time, lang);
              return (
                <View
                  key={`${time}-${index}`}
                  style={[styles.timeRow, { flexDirection: rtl ? 'row-reverse' : 'row' }]}
                >
                  <Pressable
                    onPress={() => setPickerFor(index)}
                    accessibilityRole="button"
                    style={({ pressed }) => [
                      styles.timeButton,
                      { opacity: pressed ? 0.8 : 1 },
                    ]}
                  >
                    <AppText variant="bodyStrong">{parts.clock}</AppText>
                    <AppText variant="caption" color={palette.muted}>
                      {parts.period}
                    </AppText>
                  </Pressable>
                  <IconButton
                    name="trash-outline"
                    tone="danger"
                    size={18}
                    onPress={() => setTimes((current) => current.filter((_, i) => i !== index))}
                    accessibilityLabel={t(lang, 'removeTime')}
                  />
                </View>
              );
            })}
            <Button
              label={t(lang, 'addTime')}
              icon="add"
              variant="tonal"
              compact
              onPress={() => setPickerFor('new')}
            />
          </View>
        </Card>

        <Card style={{ marginBottom: space(3) }}>
          <AppText variant="caption" color={palette.muted} rtl={rtl} style={{ marginBottom: space(3) }}>
            {t(lang, 'startDate')}
          </AppText>
          <View style={[styles.dateRow, { flexDirection: rtl ? 'row-reverse' : 'row' }]}>
            <IconButton
              name={rtl ? 'chevron-forward' : 'chevron-back'}
              onPress={() => setStartDate((key) => addDaysToKey(key, -1))}
              tone="soft"
            />
            <AppText variant="bodyStrong" rtl={rtl} style={{ flex: 1, textAlign: 'center' }}>
              {formatMonthYear(startDate, lang)}
            </AppText>
            <IconButton
              name={rtl ? 'chevron-back' : 'chevron-forward'}
              onPress={() => setStartDate((key) => addDaysToKey(key, 1))}
              tone="soft"
            />
          </View>

          <AppText
            variant="caption"
            color={palette.muted}
            rtl={rtl}
            style={{ marginTop: space(5), marginBottom: space(3) }}
          >
            {t(lang, 'duration')}
          </AppText>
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
        </Card>

        <Card style={{ marginBottom: space(3) }}>
          <AppText variant="caption" color={palette.muted} rtl={rtl} style={{ marginBottom: space(3) }}>
            {t(lang, 'dosesLeft')}
          </AppText>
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
          <AppText variant="tiny" color={palette.muted} rtl={rtl} style={{ marginTop: space(3) }}>
            {t(lang, 'dosesLeftHint')}
          </AppText>
          {trackStock ? (
            <View style={{ marginTop: space(4), paddingTop: space(4), borderTopWidth: 1, borderTopColor: palette.line }}>
              <AppText variant="caption" color={palette.muted} rtl={rtl} style={{ marginBottom: space(3) }}>
                {t(lang, 'refillAt')}
              </AppText>
              <Stepper value={refillValue} onChange={setRefillAt} min={1} max={refillMax} rtl={rtl} />
              <AppText variant="tiny" color={palette.muted} rtl={rtl} style={{ marginTop: space(3) }}>
                {t(lang, 'refillAtHint')}
              </AppText>
            </View>
          ) : null}
        </Card>

        <Card>
          <Field
            label={t(lang, 'notes')}
            value={notes}
            onChangeText={setNotes}
            placeholder={t(lang, 'notesPlaceholder')}
            rtl={rtl}
            multiline
          />
        </Card>

        {error ? (
          <AppText
            variant="caption"
            color={palette.danger}
            rtl={rtl}
            style={{ marginTop: space(4) }}
          >
            {error}
          </AppText>
        ) : null}

        {editing ? (
          <Button
            label={t(lang, 'deleteMedAction')}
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
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: palette.bg },
  content: { padding: space(5), paddingBottom: space(36) },
  topBar: { alignItems: 'center', marginBottom: space(2) },
  timeRow: { alignItems: 'center', gap: space(2) },
  timeButton: {
    flex: 1,
    minHeight: 56,
    borderRadius: radius.control,
    backgroundColor: palette.surfaceSoft,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space(2),
  },
  dateRow: { alignItems: 'center', gap: space(2) },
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
