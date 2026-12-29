import React, { useMemo, useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type StyleProp,
  type TextInputProps,
  type ViewStyle,
} from 'react-native';

import type { DisplayStatus, Lang } from '../domain/types';
import { formatTimeLabel, t } from '../i18n/strings';
import { MIN_TOUCH, palette, radius, space, typography } from './theme';

export function AppText(props: {
  children: React.ReactNode;
  variant?: keyof typeof typography;
  color?: string;
  rtl?: boolean;
  style?: StyleProp<import('react-native').TextStyle>;
  numberOfLines?: number;
}) {
  const { children, variant = 'body', color = palette.ink, rtl, style, numberOfLines } = props;
  return (
    <Text
      numberOfLines={numberOfLines}
      style={[
        typography[variant],
        { color, textAlign: rtl ? 'right' : 'left', writingDirection: rtl ? 'rtl' : 'ltr' },
        style,
      ]}
    >
      {children}
    </Text>
  );
}

export function Card(props: {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  accent?: string;
}) {
  return (
    <View style={[styles.card, props.style]}>
      {props.accent ? <View style={[styles.accent, { backgroundColor: props.accent }]} /> : null}
      <View style={styles.cardInner}>{props.children}</View>
    </View>
  );
}

export function Button(props: {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'soft' | 'ghost' | 'danger';
  disabled?: boolean;
  compact?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const { label, onPress, variant = 'primary', disabled, compact } = props;
  const paletteByVariant = {
    primary: { bg: palette.primary, text: palette.primaryInk, border: palette.primary },
    soft: { bg: palette.softPrimary, text: palette.primary, border: palette.softPrimary },
    ghost: { bg: 'transparent', text: palette.inkSoft, border: palette.line },
    danger: { bg: palette.softDanger, text: palette.danger, border: palette.softDanger },
  }[variant];

  return (
    <Pressable
      accessibilityRole="button"
      onPress={disabled ? undefined : onPress}
      style={({ pressed }) => [
        styles.button,
        compact ? styles.buttonCompact : styles.buttonLarge,
        {
          backgroundColor: paletteByVariant.bg,
          borderColor: paletteByVariant.border,
          opacity: disabled ? 0.45 : pressed ? 0.85 : 1,
        },
        props.style,
      ]}
    >
      <Text
        style={[
          typography.strong,
          { color: paletteByVariant.text, textAlign: 'center' },
          compact ? { fontSize: 15 } : { fontSize: 17 },
        ]}
      >
        {label}
      </Text>
    </Pressable>
  );
}

export function StatusChip(props: { status: DisplayStatus; lang: Lang; snoozeUntil?: string | null }) {
  const { status, lang, snoozeUntil } = props;
  const label = (() => {
    if (status === 'snoozed' && snoozeUntil) {
      const date = new Date(snoozeUntil);
      const time = `${date.getHours() % 12 === 0 ? 12 : date.getHours() % 12}:${
        date.getMinutes() < 10 ? `0${date.getMinutes()}` : date.getMinutes()
      } ${date.getHours() >= 12 ? (lang === 'ar' ? 'م' : 'PM') : lang === 'ar' ? 'ص' : 'AM'}`;
      return t(lang, 'statusSnoozed', { time });
    }
    const keyByStatus = {
      taken: 'statusTaken',
      skipped: 'statusSkipped',
      missed: 'statusMissed',
      due: 'statusDue',
      upcoming: 'statusUpcoming',
      snoozed: 'statusSnoozed',
    } as const;
    return t(lang, keyByStatus[status]);
  })();

  const colors = {
    taken: { bg: palette.softPrimary, fg: palette.primary },
    skipped: { bg: palette.softNeutral, fg: palette.muted },
    missed: { bg: palette.softDanger, fg: palette.danger },
    due: { bg: palette.softWarn, fg: palette.warn },
    upcoming: { bg: palette.softNeutral, fg: palette.inkSoft },
    snoozed: { bg: palette.softWarn, fg: palette.warn },
  }[status];

  return (
    <View style={[styles.chip, { backgroundColor: colors.bg }]}>
      <Text style={[typography.small, { color: colors.fg }]}>{label}</Text>
    </View>
  );
}

export function Field(props: {
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  placeholder?: string;
  rtl?: boolean;
  keyboardType?: TextInputProps['keyboardType'];
  multiline?: boolean;
  hint?: string;
}) {
  const { label, value, onChangeText, placeholder, rtl, keyboardType, multiline, hint } = props;
  return (
    <View style={{ marginBottom: space(4) }}>
      <AppText variant="label" color={palette.inkSoft} rtl={rtl} style={{ marginBottom: space(2) }}>
        {label}
      </AppText>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={palette.muted}
        keyboardType={keyboardType}
        multiline={multiline}
        style={[
          styles.input,
          {
            textAlign: rtl ? 'right' : 'left',
            writingDirection: rtl ? 'rtl' : 'ltr',
            minHeight: multiline ? 96 : MIN_TOUCH + 6,
          },
        ]}
      />
      {hint ? (
        <AppText variant="tiny" color={palette.muted} rtl={rtl} style={{ marginTop: space(1.5) }}>
          {hint}
        </AppText>
      ) : null}
    </View>
  );
}

export function Stepper(props: {
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
  suffix?: string;
  rtl?: boolean;
}) {
  const { value, onChange, min = 0, max = 999, step = 1, suffix, rtl } = props;
  const clamp = (next: number) => Math.min(max, Math.max(min, next));
  return (
    <View style={[styles.stepper, { flexDirection: rtl ? 'row-reverse' : 'row' }]}>
      <Pressable
        accessibilityRole="button"
        onPress={() => onChange(clamp(value - step))}
        style={styles.stepperButton}
      >
        <Text style={[typography.title, { color: palette.ink }]}>−</Text>
      </Pressable>
      <View style={styles.stepperValue}>
        <Text style={[typography.strong, { color: palette.ink }]}>
          {value}
          {suffix ? ` ${suffix}` : ''}
        </Text>
      </View>
      <Pressable
        accessibilityRole="button"
        onPress={() => onChange(clamp(value + step))}
        style={styles.stepperButton}
      >
        <Text style={[typography.title, { color: palette.ink }]}>+</Text>
      </Pressable>
    </View>
  );
}

export function Segmented<T extends string>(props: {
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
  rtl?: boolean;
}) {
  const { options, value, onChange, rtl } = props;
  return (
    <View style={[styles.segmented, { flexDirection: rtl ? 'row-reverse' : 'row' }]}>
      {options.map((option) => {
        const active = option.value === value;
        return (
          <Pressable
            key={option.value}
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
            onPress={() => onChange(option.value)}
            style={[styles.segment, active ? styles.segmentActive : null]}
          >
            <Text
              style={[
                typography.label,
                { color: active ? palette.primaryInk : palette.inkSoft, textAlign: 'center' },
              ]}
            >
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function ColorPicker(props: {
  colors: readonly string[];
  value: string;
  onChange: (color: string) => void;
}) {
  return (
    <View style={styles.colorRow}>
      {props.colors.map((color) => {
        const active = color === props.value;
        return (
          <Pressable
            key={color}
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
            onPress={() => props.onChange(color)}
            style={[
              styles.colorDot,
              { backgroundColor: color, borderColor: active ? palette.ink : 'transparent' },
            ]}
          >
            {active ? <Text style={styles.colorTick}>✓</Text> : null}
          </Pressable>
        );
      })}
    </View>
  );
}

export function Sheet(props: {
  visible: boolean;
  title: string;
  onClose: () => void;
  children: React.ReactNode;
  rtl?: boolean;
}) {
  return (
    <Modal visible={props.visible} animationType="slide" transparent onRequestClose={props.onClose}>
      <View style={styles.sheetBackdrop}>
        <View style={styles.sheet}>
          <View style={[styles.sheetHeader, { flexDirection: props.rtl ? 'row-reverse' : 'row' }]}>
            <AppText variant="h2" rtl={props.rtl}>
              {props.title}
            </AppText>
            <Pressable onPress={props.onClose} style={styles.sheetClose} accessibilityRole="button">
              <Text style={[typography.title, { color: palette.muted }]}>×</Text>
            </Pressable>
          </View>
          {props.children}
        </View>
      </View>
    </Modal>
  );
}

export function TimePickerSheet(props: {
  visible: boolean;
  initial: string;
  lang: Lang;
  rtl: boolean;
  onPick: (timeKey: string) => void;
  onClose: () => void;
}) {
  const { visible, initial, lang, rtl, onPick, onClose } = props;
  const initialHour = Number(initial.split(':')[0] ?? '8');
  const initialMinute = Number(initial.split(':')[1] ?? '0');
  const [hour24, setHour24] = useState(Number.isFinite(initialHour) ? initialHour : 8);
  const [minute, setMinute] = useState(Number.isFinite(initialMinute) ? initialMinute : 0);

  const hours = useMemo(() => Array.from({ length: 12 }, (_, index) => index + 1), []);
  const minutes = useMemo(() => Array.from({ length: 12 }, (_, index) => index * 5), []);
  const isPm = hour24 >= 12;
  const hour12 = hour24 % 12 === 0 ? 12 : hour24 % 12;

  const pickHour = (value: number) => {
    const base = value === 12 ? 0 : value;
    setHour24(isPm ? base + 12 : base);
  };
  const pickPeriod = (pm: boolean) => {
    const base = hour24 % 12;
    setHour24(pm ? base + 12 : base);
  };

  return (
    <Sheet visible={visible} title={t(lang, 'timePickerTitle')} onClose={onClose} rtl={rtl}>
      <ScrollView contentContainerStyle={{ paddingBottom: space(6) }}>
        <View style={[styles.pickerRow, { flexDirection: rtl ? 'row-reverse' : 'row' }]}>
          <Segmented
            options={[
              { value: 'am', label: lang === 'ar' ? 'ص' : 'AM' },
              { value: 'pm', label: lang === 'ar' ? 'م' : 'PM' },
            ]}
            value={isPm ? 'pm' : 'am'}
            onChange={(value) => pickPeriod(value === 'pm')}
            rtl={rtl}
          />
        </View>
        <AppText variant="label" color={palette.muted} rtl={rtl} style={{ marginTop: space(4) }}>
          {t(lang, 'hours')}
        </AppText>
        <View style={styles.grid}>
          {hours.map((value) => (
            <Pressable
              key={value}
              onPress={() => pickHour(value)}
              style={[styles.gridCell, value === hour12 ? styles.gridCellActive : null]}
            >
              <Text
                style={[
                  typography.strong,
                  { color: value === hour12 ? palette.primaryInk : palette.ink, textAlign: 'center' },
                ]}
              >
                {value}
              </Text>
            </Pressable>
          ))}
        </View>
        <AppText variant="label" color={palette.muted} rtl={rtl} style={{ marginTop: space(4) }}>
          {t(lang, 'minutes')}
        </AppText>
        <View style={styles.grid}>
          {minutes.map((value) => (
            <Pressable
              key={value}
              onPress={() => setMinute(value)}
              style={[styles.gridCell, value === minute ? styles.gridCellActive : null]}
            >
              <Text
                style={[
                  typography.strong,
                  { color: value === minute ? palette.primaryInk : palette.ink, textAlign: 'center' },
                ]}
              >
                {value < 10 ? `0${value}` : value}
              </Text>
            </Pressable>
          ))}
        </View>
        <Button
          label={`${t(lang, 'done')} · ${formatTimeLabel(
            `${hour24 < 10 ? `0${hour24}` : hour24}:${minute < 10 ? `0${minute}` : minute}`,
            lang,
          )}`}
          onPress={() => {
            onPick(
              `${hour24 < 10 ? `0${hour24}` : hour24}:${minute < 10 ? `0${minute}` : minute}`,
            );
            onClose();
          }}
          style={{ marginTop: space(6) }}
        />
      </ScrollView>
    </Sheet>
  );
}

export function EmptyState(props: {
  title: string;
  body: string;
  actionLabel?: string;
  onAction?: () => void;
  rtl?: boolean;
}) {
  return (
    <View style={styles.empty}>
      <AppText variant="h2" rtl={props.rtl} style={{ textAlign: 'center' }}>
        {props.title}
      </AppText>
      <AppText
        variant="body"
        color={palette.muted}
        rtl={props.rtl}
        style={{ textAlign: 'center', marginTop: space(2) }}
      >
        {props.body}
      </AppText>
      {props.actionLabel && props.onAction ? (
        <Button label={props.actionLabel} onPress={props.onAction} style={{ marginTop: space(5) }} />
      ) : null}
    </View>
  );
}

export function SectionLabel(props: { children: string; rtl?: boolean }) {
  return (
    <AppText
      variant="label"
      color={palette.muted}
      rtl={props.rtl}
      style={{ marginBottom: space(2), marginTop: space(4) }}
    >
      {props.children}
    </AppText>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: palette.card,
    borderRadius: radius.lg,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: palette.line,
  },
  cardInner: { padding: space(4) },
  accent: { height: 6, width: '100%' },
  button: {
    borderRadius: radius.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: space(4),
  },
  buttonLarge: { minHeight: 56 },
  buttonCompact: { minHeight: 44, paddingHorizontal: space(3) },
  chip: {
    borderRadius: radius.pill,
    paddingHorizontal: space(3),
    paddingVertical: space(1.5),
    alignSelf: 'flex-start',
  },
  input: {
    borderWidth: 1,
    borderColor: palette.line,
    borderRadius: radius.md,
    paddingHorizontal: space(3.5),
    paddingVertical: space(3),
    fontSize: 17,
    color: palette.ink,
    backgroundColor: '#FCFBF8',
  },
  stepper: {
    alignItems: 'center',
    borderWidth: 1,
    borderColor: palette.line,
    borderRadius: radius.md,
    overflow: 'hidden',
    backgroundColor: '#FCFBF8',
  },
  stepperButton: {
    width: 56,
    minHeight: MIN_TOUCH + 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepperValue: { flex: 1, alignItems: 'center', justifyContent: 'center', minHeight: MIN_TOUCH + 8 },
  segmented: {
    backgroundColor: palette.softNeutral,
    borderRadius: radius.md,
    padding: space(1),
  },
  segment: { flex: 1, paddingVertical: space(2.5), borderRadius: radius.sm, minHeight: 44, justifyContent: 'center' },
  segmentActive: { backgroundColor: palette.primary },
  colorRow: { flexDirection: 'row', flexWrap: 'wrap', gap: space(2) },
  colorDot: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 3,
    alignItems: 'center',
    justifyContent: 'center',
  },
  colorTick: { color: '#FFFFFF', fontSize: 18, fontWeight: '700' },
  sheetBackdrop: { flex: 1, backgroundColor: 'rgba(20,30,26,0.35)', justifyContent: 'flex-end' },
  sheet: {
    backgroundColor: palette.card,
    borderTopLeftRadius: radius.lg,
    borderTopRightRadius: radius.lg,
    padding: space(5),
    maxHeight: '88%',
  },
  sheetHeader: {
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: space(4),
  },
  sheetClose: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  pickerRow: { justifyContent: 'center' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: space(2), marginTop: space(2) },
  gridCell: {
    minWidth: 60,
    minHeight: MIN_TOUCH,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: palette.line,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FCFBF8',
    flexGrow: 1,
  },
  gridCellActive: { backgroundColor: palette.primary, borderColor: palette.primary },
  empty: { paddingVertical: space(10), paddingHorizontal: space(4), alignItems: 'center' },
});
