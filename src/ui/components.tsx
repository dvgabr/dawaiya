import React, { useEffect, useRef, useState } from 'react';
import {
  Linking,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  type StyleProp,
  type TextInputProps,
  type TextStyle,
  type ViewStyle,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Circle } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { DisplayStatus, Lang } from '../domain/types';
import { dateKeyOf, pad2, parseDateKey } from '../domain/time';
import { useRtl } from './direction';
import { formatDateKeyLabel, formatTimeParts, monthYearLabel, t, weekdayInitials } from '../i18n/strings';
import {
  gradients,
  MIN_TOUCH,
  palette,
  radius,
  shadows,
  space,
  tint,
  typography,
  type TypeVariant,
} from './theme';

export type IconName = React.ComponentProps<typeof Ionicons>['name'];

/* ------------------------------------------------------------------- text */

export function AppText(props: {
  children: React.ReactNode;
  variant?: TypeVariant;
  color?: string;
  rtl?: boolean;
  style?: StyleProp<TextStyle>;
  numberOfLines?: number;
}) {
  const contextRtl = useRtl();
  const { children, variant = 'body', color = palette.ink, style, numberOfLines } = props;
  const rtl = props.rtl ?? contextRtl;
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

/**
 * A row that follows the reading direction. Use this instead of
 * `flexDirection: 'row'` anywhere the order of the children matters.
 */
export function Row(props: {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  wrap?: boolean;
}) {
  const rtl = useRtl();
  return (
    <View
      style={[
        { flexDirection: rtl ? 'row-reverse' : 'row' },
        props.wrap ? { flexWrap: 'wrap' } : null,
        props.style,
      ]}
    >
      {props.children}
    </View>
  );
}

/**
 * A line of short facts separated by dots. Each fact is its own Text so an
 * Arabic label and a Latin medicine name each keep their own direction and the
 * line still hugs the right edge in Arabic.
 */
export function MetaLine(props: {
  parts: (string | null | undefined | false)[];
  variant?: TypeVariant;
  color?: string;
  rtl?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const contextRtl = useRtl();
  const rtl = props.rtl ?? contextRtl;
  const parts = props.parts
    .map((part) => (part === null || part === undefined || part === false ? '' : String(part)))
    .filter((part) => part.trim().length > 0);
  return (
    <View
      style={[
        {
          flexDirection: rtl ? 'row-reverse' : 'row',
          flexWrap: 'wrap',
          alignItems: 'center',
          columnGap: space(1.5),
          rowGap: space(1),
        },
        props.style,
      ]}
    >
      {parts.map((part, index) => (
        <React.Fragment key={`${index}:${part}`}>
          {index > 0 ? (
            <AppText variant={props.variant} color={props.color} rtl={rtl}>
              ·
            </AppText>
          ) : null}
          <AppText variant={props.variant} color={props.color} rtl={rtl}>
            {part}
          </AppText>
        </React.Fragment>
      ))}
    </View>
  );
}

/* ------------------------------------------------------------------- card */

export function Card(props: {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  soft?: boolean;
}) {
  return (
    <View style={[styles.card, props.soft ? styles.cardSoft : null, props.style]}>
      {props.children}
    </View>
  );
}

export function SectionTitle(props: {
  children: string;
  rtl?: boolean;
  action?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <View
      style={[
        styles.sectionTitle,
        { flexDirection: props.rtl ? 'row-reverse' : 'row' },
        props.style,
      ]}
    >
      <AppText variant="bodyStrong" color={palette.inkSoft} rtl={props.rtl} style={{ flex: 1 }}>
        {props.children}
      </AppText>
      {props.action}
    </View>
  );
}

export function PageHeader(props: {
  title: string;
  subtitle?: string;
  right?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  const rtl = useRtl();
  return (
    <View
      style={[
        styles.pageHeader,
        { flexDirection: rtl ? 'row-reverse' : 'row' },
        props.style,
      ]}
    >
      <View style={{ flex: 1 }}>
        {props.subtitle ? (
          <AppText variant="caption" color={palette.muted}>
            {props.subtitle}
          </AppText>
        ) : null}
        <AppText variant="display" style={props.subtitle ? { marginTop: space(1) } : undefined}>
          {props.title}
        </AppText>
      </View>
      {props.right}
    </View>
  );
}

export function SubHeader(props: {
  title: string;
  onBack?: () => void;
  backIcon?: IconName;
  /** Spoken label for the back button; it has no text of its own. */
  backLabel?: string;
  right?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  const rtl = useRtl();
  return (
    <View
      style={[
        styles.subHeader,
        { flexDirection: rtl ? 'row-reverse' : 'row' },
        props.style,
      ]}
    >
      {props.onBack ? (
        <IconButton
          name={props.backIcon ?? (rtl ? 'chevron-forward' : 'chevron-back')}
          onPress={props.onBack}
          tone="soft"
          accessibilityLabel={props.backLabel}
        />
      ) : null}
      <AppText variant="title" style={{ flex: 1 }} numberOfLines={1}>
        {props.title}
      </AppText>
      {props.right}
    </View>
  );
}

/* ----------------------------------------------------------------- button */

export function Button(props: {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'tonal' | 'ghost' | 'danger';
  icon?: IconName;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  compact?: boolean;
}) {
  const { label, onPress, variant = 'primary', icon, disabled, compact } = props;
  const rtl = useRtl();
  const skin = {
    primary: { bg: palette.primary, fg: palette.white },
    tonal: { bg: palette.primaryTint, fg: palette.primary },
    ghost: { bg: palette.surfaceSoft, fg: palette.inkSoft },
    danger: { bg: palette.dangerTint, fg: palette.danger },
  }[variant];

  return (
    <Pressable
      accessibilityRole="button"
      onPress={disabled ? undefined : onPress}
      style={({ pressed }) => [
        styles.button,
        compact ? styles.buttonCompact : styles.buttonLarge,
        variant === 'primary' ? styles.buttonPrimary : null,
        { flexDirection: rtl ? 'row-reverse' : 'row' },
        {
          backgroundColor: variant === 'primary' ? 'transparent' : skin.bg,
          opacity: disabled ? 0.45 : pressed ? 0.85 : 1,
        },
        props.style,
      ]}
    >
      {variant === 'primary' ? (
        <LinearGradient
          colors={gradients.primary}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={StyleSheet.absoluteFill}
        />
      ) : null}
      {icon ? <Ionicons name={icon} size={compact ? 18 : 20} color={skin.fg} /> : null}
      <AppText
        variant={compact ? 'caption' : 'bodyStrong'}
        color={skin.fg}
        style={styles.buttonLabel}
      >
        {label}
      </AppText>
    </Pressable>
  );
}

export function IconButton(props: {
  name: IconName;
  onPress: () => void;
  tone?: 'plain' | 'soft' | 'danger';
  size?: number;
  accessibilityLabel?: string;
}) {
  const { name, onPress, tone = 'plain', size = 22 } = props;
  const skin = {
    plain: { bg: 'transparent', fg: palette.inkSoft },
    soft: { bg: palette.surfaceSoft, fg: palette.ink },
    danger: { bg: palette.dangerTint, fg: palette.danger },
  }[tone];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={props.accessibilityLabel}
      onPress={onPress}
      style={({ pressed }) => [
        styles.iconButton,
        { backgroundColor: skin.bg, opacity: pressed ? 0.7 : 1 },
      ]}
    >
      <Ionicons name={name} size={size} color={skin.fg} />
    </Pressable>
  );
}

export function RoundCheck(props: { onPress: () => void; label: string }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={props.label}
      onPress={props.onPress}
      style={({ pressed }) => [styles.roundCheck, { opacity: pressed ? 0.7 : 1 }]}
    >
      <Ionicons name="checkmark" size={22} color={palette.white} />
    </Pressable>
  );
}

/* ----------------------------------------------------------------- status */

export function StatusLabel(props: {
  status: DisplayStatus;
  lang: Lang;
  snoozeUntil?: string | null;
}) {
  const { status, lang, snoozeUntil } = props;
  const text = (() => {
    if (status === 'snoozed' && snoozeUntil) {
      const date = new Date(snoozeUntil);
      const parts = formatTimeParts(
        `${date.getHours() < 10 ? `0${date.getHours()}` : date.getHours()}:${
          date.getMinutes() < 10 ? `0${date.getMinutes()}` : date.getMinutes()
        }`,
        lang,
      );
      return `${t(lang, 'snoozed')} · ${parts.clock} ${parts.period}`;
    }
    const keys = {
      taken: 'statusTaken',
      skipped: 'statusSkipped',
      missed: 'statusMissed',
      due: 'statusDue',
      upcoming: 'statusUpcoming',
      snoozed: 'statusSnoozed',
    } as const;
    return t(lang, keys[status]);
  })();

  const skin = {
    taken: { bg: palette.primaryTint, fg: palette.primary },
    skipped: { bg: palette.neutralTint, fg: palette.muted },
    missed: { bg: palette.dangerTint, fg: palette.danger },
    due: { bg: palette.warnTint, fg: palette.warn },
    snoozed: { bg: palette.warnTint, fg: palette.warn },
    upcoming: { bg: 'transparent', fg: palette.muted },
  }[status];

  return (
    <View style={[styles.status, { backgroundColor: skin.bg }]}>
      <AppText variant="tiny" color={skin.fg}>
        {text}
      </AppText>
    </View>
  );
}

export function TimePill(props: { timeKey: string; lang: Lang; color?: string }) {
  const parts = formatTimeParts(props.timeKey, props.lang);
  const color = props.color ?? palette.primary;
  const rtl = useRtl();
  return (
    <View
      style={[
        styles.timePill,
        { backgroundColor: tint(color, 0.12), flexDirection: rtl ? 'row-reverse' : 'row' },
      ]}
    >
      <AppText variant="bodyStrong" color={color}>
        {parts.clock}
      </AppText>
      <AppText variant="tiny" color={color} style={{ marginBottom: 2 }}>
        {parts.period}
      </AppText>
    </View>
  );
}

export function Avatar(props: { name: string; color: string; size?: number }) {
  const size = props.size ?? 44;
  return (
    <View
      style={[
        styles.avatar,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          overflow: 'hidden',
        },
      ]}
    >
      <LinearGradient
        colors={[tint(props.color, 0.1), tint(props.color, 0.24)]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      <AppText
        variant="headline"
        color={props.color}
        style={{ fontSize: Math.max(15, size * 0.42), lineHeight: Math.max(22, size * 0.56) }}
      >
        {props.name.trim().charAt(0)}
      </AppText>
    </View>
  );
}

/** A circular progress indicator drawn with SVG, with optional centred content. */
export function ProgressRing(props: {
  progress: number;
  size?: number;
  strokeWidth?: number;
  color?: string;
  trackColor?: string;
  children?: React.ReactNode;
}) {
  const size = props.size ?? 64;
  const strokeWidth = props.strokeWidth ?? 7;
  const r = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * r;
  const ratio = Math.max(0, Math.min(1, props.progress));
  const offset = circumference * (1 - ratio);
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} style={StyleSheet.absoluteFill}>
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={props.trackColor ?? palette.neutralTint}
          strokeWidth={strokeWidth}
          fill="none"
        />
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={props.color ?? palette.primary}
          strokeWidth={strokeWidth}
          fill="none"
          strokeLinecap="round"
          strokeDasharray={`${circumference} ${circumference}`}
          strokeDashoffset={offset}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </Svg>
      {props.children}
    </View>
  );
}

export function ProgressBar(props: {
  ratio: number;
  color: string;
  height?: number;
  trackColor?: string;
}) {
  const rtl = useRtl();
  const ratio = Math.max(0, Math.min(1, props.ratio));
  const height = props.height ?? 8;
  return (
    <View
      style={[
        styles.track,
        {
          height,
          backgroundColor: props.trackColor ?? palette.neutralTint,
          flexDirection: rtl ? 'row-reverse' : 'row',
        },
      ]}
    >
      <View style={[styles.fill, { width: `${ratio * 100}%`, height, backgroundColor: props.color }]} />
    </View>
  );
}

/* ------------------------------------------------------------------ input */

export function Field(props: {
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  placeholder?: string;
  rtl?: boolean;
  keyboardType?: TextInputProps['keyboardType'];
  multiline?: boolean;
  hint?: string;
  /** Numbers and phone numbers always read left to right, whatever the language. */
  ltr?: boolean;
}) {
  const { label, value, onChangeText, placeholder, rtl, keyboardType, multiline, hint, ltr } = props;
  const [focused, setFocused] = useState(false);
  return (
    <View style={{ marginBottom: space(4) }}>
      <AppText variant="caption" color={palette.muted} rtl={rtl} style={{ marginBottom: space(2) }}>
        {label}
      </AppText>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        placeholder={placeholder}
        placeholderTextColor={palette.muted}
        keyboardType={keyboardType}
        multiline={multiline}
        style={[
          styles.input,
          focused ? styles.inputFocused : null,
          {
            fontFamily: typography.body.fontFamily,
            textAlign: rtl ? 'right' : 'left',
            writingDirection: ltr ? 'ltr' : rtl ? 'rtl' : 'ltr',
            minHeight: multiline ? 104 : MIN_TOUCH + 12,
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

export function Segmented<T extends string>(props: {
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
  rtl?: boolean;
  big?: boolean;
}) {
  const { options, value, onChange, big, rtl } = props;
  return (
    <View
      style={[
        styles.segmented,
        big ? styles.segmentedBig : null,
        { flexDirection: rtl ? 'row-reverse' : 'row' },
      ]}
    >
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
            <AppText
              variant={big ? 'headline' : 'bodyStrong'}
              color={active ? palette.primary : palette.muted}
              style={{ textAlign: 'center', fontSize: 12 }}
            >
              {option.label}
            </AppText>
          </Pressable>
        );
      })}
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
      <IconButton name="remove" onPress={() => onChange(clamp(value - step))} tone="soft" />
      <View style={styles.stepperValue}>
        <AppText variant="headline">
          {value}
          {suffix ? ` ${suffix}` : ''}
        </AppText>
      </View>
      <IconButton name="add" onPress={() => onChange(clamp(value + step))} tone="soft" />
    </View>
  );
}

export function Chips<T extends string>(props: {
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
}) {
  const rtl = useRtl();
  return (
    <View style={[styles.chips, { flexDirection: rtl ? 'row-reverse' : 'row' }]}>
      {props.options.map((option) => {
        const active = option.value === props.value;
        return (
          <Pressable
            key={option.value}
            onPress={() => props.onChange(option.value)}
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
            style={[
              styles.chip,
              { backgroundColor: active ? palette.primary : palette.surfaceSoft },
            ]}
          >
            <AppText variant="caption" color={active ? palette.white : palette.inkSoft}>
              {option.label}
            </AppText>
          </Pressable>
        );
      })}
    </View>
  );
}

/* ------------------------------------------------------------------ sheet */

export function Sheet(props: {
  visible: boolean;
  title: string;
  onClose: () => void;
  children: React.ReactNode;
  footer?: React.ReactNode;
  rtl?: boolean;
}) {
  const insets = useSafeAreaInsets();
  // Sheets sit on the very bottom edge, so they own the home-indicator gap and
  // the notch. When a device reports no insets (web, or a tablet in a case) the
  // fallback keeps the button off the edge instead of flush against it.
  const bottomGap = insets.bottom + space(4);
  const topGap = Math.max(insets.top, space(3));

  return (
    <Modal visible={props.visible} animationType="slide" transparent onRequestClose={props.onClose}>
      <View style={styles.backdrop}>
        <Pressable style={styles.backdropFill} onPress={props.onClose} />
        <View
          style={[
            styles.sheet,
            { marginTop: topGap, paddingBottom: props.footer ? 0 : bottomGap },
          ]}
        >
          <View style={styles.handle} />
          <View style={[styles.sheetHeader, { flexDirection: props.rtl ? 'row-reverse' : 'row' }]}>
            <AppText variant="title" rtl={props.rtl} style={{ flex: 1 }}>
              {props.title}
            </AppText>
            <IconButton name="close" onPress={props.onClose} tone="soft" size={20} />
          </View>
          <ScrollView
            style={{ flexGrow: 0, flexShrink: 1 }}
            contentContainerStyle={{ paddingBottom: props.footer ? space(3) : 0 }}
            showsVerticalScrollIndicator={false}
          >
            {props.children}
          </ScrollView>
          {props.footer ? (
            <View style={[styles.sheetFooter, { paddingBottom: bottomGap }]}>{props.footer}</View>
          ) : null}
        </View>
      </View>
    </Modal>
  );
}

/* ------------------------------------------------------------------ wheel */

const WHEEL_ITEM = 56;

function Wheel(props: {
  values: number[];
  value: number;
  onChange: (value: number) => void;
  format: (value: number) => string;
}) {
  const ref = useRef<React.ComponentRef<typeof ScrollView>>(null);

  useEffect(() => {
    const index = props.values.indexOf(props.value);
    if (index < 0) return;
    ref.current?.scrollTo({ y: index * WHEEL_ITEM, animated: false });
  }, [props.value, props.values]);

  const handleEnd = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const index = Math.round(event.nativeEvent.contentOffset.y / WHEEL_ITEM);
    const next = props.values[Math.max(0, Math.min(props.values.length - 1, index))];
    if (next !== undefined && next !== props.value) props.onChange(next);
  };

  return (
    <View style={styles.wheel}>
      <View pointerEvents="none" style={styles.wheelBand} />
      <ScrollView
        ref={ref}
        showsVerticalScrollIndicator={false}
        snapToInterval={WHEEL_ITEM}
        decelerationRate="fast"
        onMomentumScrollEnd={handleEnd}
        onScrollEndDrag={handleEnd}
        contentContainerStyle={{ paddingVertical: WHEEL_ITEM }}
      >
        {props.values.map((item) => {
          const active = item === props.value;
          return (
            <Pressable
              key={item}
              onPress={() => props.onChange(item)}
              style={styles.wheelItem}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
            >
              <AppText
                variant={active ? 'title' : 'body'}
                color={active ? palette.ink : palette.muted}
              >
                {props.format(item)}
              </AppText>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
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
  if (!props.visible) return null;
  // Mounting only while visible lets the state start from `initial` every time
  // the sheet opens, without syncing props into state inside an effect.
  return <TimePickerContent {...props} />;
}

function TimePickerContent(props: {
  initial: string;
  lang: Lang;
  rtl: boolean;
  onPick: (timeKey: string) => void;
  onClose: () => void;
}) {
  const { initial, lang, rtl, onPick, onClose } = props;
  const initialHour = Number(initial.split(':')[0] ?? '8');
  const initialMinute = Number(initial.split(':')[1] ?? '0');
  const [hour24, setHour24] = useState(Number.isFinite(initialHour) ? initialHour : 8);
  const [minute, setMinute] = useState(Number.isFinite(initialMinute) ? initialMinute : 0);

  const hours = Array.from({ length: 12 }, (_, index) => index + 1);
  const minutes = Array.from({ length: 12 }, (_, index) => index * 5);
  const isPm = hour24 >= 12;
  const hour12 = hour24 % 12 === 0 ? 12 : hour24 % 12;

  const setHour12 = (value: number) => {
    const base = value === 12 ? 0 : value;
    setHour24(isPm ? base + 12 : base);
  };
  const setPeriod = (pm: boolean) => {
    const base = hour24 % 12;
    setHour24(pm ? base + 12 : base);
  };

  const timeKey = `${hour24 < 10 ? `0${hour24}` : hour24}:${minute < 10 ? `0${minute}` : minute}`;
  const parts = formatTimeParts(timeKey, lang);

  return (
    <Sheet
      visible
      title={t(lang, 'timePickerTitle')}
      onClose={onClose}
      rtl={rtl}
      footer={
        <Button
          label={t(lang, 'done')}
          icon="checkmark"
          onPress={() => {
            onPick(timeKey);
            onClose();
          }}
        />
      }
    >
      <View
        style={[styles.timePreview, { flexDirection: rtl ? 'row-reverse' : 'row' }]}
      >
        <AppText variant="display" color={palette.ink}>
          {parts.clock}
        </AppText>
        <AppText variant="headline" color={palette.muted}>
          {parts.period}
        </AppText>
      </View>

      <View style={[styles.wheels, { flexDirection: rtl ? 'row-reverse' : 'row' }]}>
        <View style={{ flex: 1 }}>
          <AppText variant="caption" color={palette.muted} rtl={rtl} style={styles.wheelLabel}>
            {t(lang, 'hours')}
          </AppText>
          <Wheel values={hours} value={hour12} onChange={setHour12} format={(v) => String(v)} />
        </View>
        <View style={{ flex: 1 }}>
          <AppText variant="caption" color={palette.muted} rtl={rtl} style={styles.wheelLabel}>
            {t(lang, 'minutes')}
          </AppText>
          <Wheel
            values={minutes}
            value={minute}
            onChange={setMinute}
            format={(v) => (v < 10 ? `0${v}` : String(v))}
          />
        </View>
      </View>

      <View style={{ marginTop: space(4) }}>
        <Segmented
          big
          options={[
            { value: 'am', label: lang === 'ar' ? 'ص' : 'AM' },
            { value: 'pm', label: lang === 'ar' ? 'م' : 'PM' },
          ]}
          value={isPm ? 'pm' : 'am'}
          onChange={(value) => setPeriod(value === 'pm')}
          rtl={rtl}
        />
      </View>
    </Sheet>
  );
}

/* ------------------------------------------------------------------ phone */

/** A phone number you can tap to dial. Digits stay LTR inside Arabic text. */
export function PhoneLine(props: { phone: string; lang: Lang; rtl?: boolean; style?: StyleProp<ViewStyle> }) {
  const contextRtl = useRtl();
  const rtl = props.rtl ?? contextRtl;
  const digits = props.phone.replace(/[^\d+]/g, '');
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${t(props.lang, 'callPhone')} ${props.phone}`}
      onPress={() => {
        if (digits.length > 0) void Linking.openURL(`tel:${digits}`);
      }}
      style={[
        styles.phoneLine,
        { flexDirection: rtl ? 'row-reverse' : 'row' },
        props.style,
      ]}
    >
      <Ionicons name="call-outline" size={14} color={palette.primary} />
      <AppText
        variant="tiny"
        color={palette.primary}
        style={{ writingDirection: 'ltr', textAlign: rtl ? 'right' : 'left' }}
      >
        {props.phone}
      </AppText>
    </Pressable>
  );
}

/* ------------------------------------------------------------------ date */

export function DatePickerSheet(props: {
  visible: boolean;
  initial: string;
  lang: Lang;
  rtl: boolean;
  onPick: (dateKey: string) => void;
  onClose: () => void;
}) {
  if (!props.visible) return null;
  return <DatePickerContent {...props} />;
}

function DatePickerContent(props: {
  initial: string;
  lang: Lang;
  rtl: boolean;
  onPick: (dateKey: string) => void;
  onClose: () => void;
}) {
  const { initial, lang, rtl, onPick, onClose } = props;
  const todayKey = dateKeyOf(new Date());
  const start = parseDateKey(initial) ?? parseDateKey(todayKey) ?? { year: 2026, month: 1, day: 1 };
  const [cursor, setCursor] = useState({ year: start.year, month: start.month });
  const [selected, setSelected] = useState(initial);

  const daysInMonth = new Date(cursor.year, cursor.month, 0).getDate();
  const leading = new Date(cursor.year, cursor.month - 1, 1, 12).getDay();
  const cells: (string | null)[] = [];
  for (let index = 0; index < leading; index += 1) cells.push(null);
  for (let day = 1; day <= daysInMonth; day += 1) {
    cells.push(`${cursor.year}-${pad2(cursor.month)}-${pad2(day)}`);
  }
  while (cells.length % 7 !== 0) cells.push(null);
  const weeks: (string | null)[][] = [];
  for (let index = 0; index < cells.length; index += 7) weeks.push(cells.slice(index, index + 7));

  const shiftMonth = (delta: number) => {
    setCursor((current) => {
      const next = new Date(current.year, current.month - 1 + delta, 1, 12);
      return { year: next.getFullYear(), month: next.getMonth() + 1 };
    });
  };

  const weekdayLabels = weekdayInitials(lang);

  return (
    <Sheet
      visible
      title={t(lang, 'pickDate')}
      onClose={onClose}
      rtl={rtl}
      footer={
        <Button
          label={t(lang, 'done')}
          icon="checkmark"
          onPress={() => {
            onPick(selected);
            onClose();
          }}
        />
      }
    >
      <View style={[styles.calendarHeader, { flexDirection: rtl ? 'row-reverse' : 'row' }]}>
        <IconButton
          name={rtl ? 'chevron-forward' : 'chevron-back'}
          tone="soft"
          onPress={() => shiftMonth(-1)}
          accessibilityLabel={t(lang, 'previousMonth')}
        />
        <AppText variant="headline" rtl={rtl} style={{ flex: 1, textAlign: 'center' }}>
          {monthYearLabel(cursor.year, cursor.month, lang)}
        </AppText>
        <IconButton
          name={rtl ? 'chevron-back' : 'chevron-forward'}
          tone="soft"
          onPress={() => shiftMonth(1)}
          accessibilityLabel={t(lang, 'nextMonth')}
        />
      </View>

      <View style={[styles.weekRow, { flexDirection: rtl ? 'row-reverse' : 'row' }]}>
        {weekdayLabels.map((label) => (
          <View key={label} style={styles.dayCell}>
            <AppText variant="tiny" color={palette.muted} style={{ textAlign: 'center' }}>
              {label}
            </AppText>
          </View>
        ))}
      </View>

      {weeks.map((week, weekIndex) => (
        <View
          key={`week-${weekIndex}`}
          style={[styles.weekRow, { flexDirection: rtl ? 'row-reverse' : 'row' }]}
        >
          {week.map((dayKey, dayIndex) => {
            if (!dayKey) return <View key={`blank-${weekIndex}-${dayIndex}`} style={styles.dayCell} />;
            const isSelected = dayKey === selected;
            const isToday = dayKey === todayKey;
            return (
              <Pressable
                key={dayKey}
                accessibilityRole="button"
                accessibilityLabel={formatDateKeyLabel(dayKey, lang)}
                onPress={() => setSelected(dayKey)}
                style={styles.dayCell}
              >
                <View
                  style={[
                    styles.dayBubble,
                    isToday && !isSelected ? styles.dayBubbleToday : null,
                    isSelected ? styles.dayBubbleSelected : null,
                  ]}
                >
                  <AppText
                    variant="caption"
                    color={isSelected ? palette.white : palette.ink}
                    style={{ textAlign: 'center' }}
                  >
                    {String(Number(dayKey.slice(8, 10)))}
                  </AppText>
                </View>
              </Pressable>
            );
          })}
        </View>
      ))}

      <View style={{ marginTop: space(3) }}>
        <Button
          label={t(lang, 'todayTitle')}
          icon="today-outline"
          variant="ghost"
          compact
          onPress={() => {
            setSelected(todayKey);
            const parsed = parseDateKey(todayKey);
            if (parsed) setCursor({ year: parsed.year, month: parsed.month });
          }}
        />
      </View>
    </Sheet>
  );
}

/* ------------------------------------------------------------------ empty */

export function EmptyState(props: {
  icon: IconName;
  title: string;
  body: string;
  actionLabel?: string;
  onAction?: () => void;
  rtl?: boolean;
}) {
  return (
    <View style={styles.empty}>
      <LinearGradient
        colors={gradients.soft}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.emptyHalo}
      >
        <View style={styles.emptyIcon}>
          <Ionicons name={props.icon} size={30} color={palette.primary} />
        </View>
      </LinearGradient>
      <AppText
        variant="headline"
        rtl={props.rtl}
        style={{ textAlign: 'center', marginTop: space(5) }}
      >
        {props.title}
      </AppText>
      <AppText
        variant="body"
        color={palette.muted}
        rtl={props.rtl}
        style={{ textAlign: 'center', marginTop: space(2), maxWidth: 300 }}
      >
        {props.body}
      </AppText>
      {props.actionLabel && props.onAction ? (
        <Button
          label={props.actionLabel}
          icon="add"
          onPress={props.onAction}
          style={{ marginTop: space(7), alignSelf: 'stretch' }}
        />
      ) : null}
    </View>
  );
}

export function LoadingScreen(props: { label: string }) {
  return (
    <View style={styles.loading}>
      <LinearGradient
        colors={gradients.primary}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.loadingMark}
      >
        <Ionicons name="medkit" size={30} color={palette.white} />
      </LinearGradient>
      <AppText variant="caption" color={palette.muted} style={{ marginTop: space(4) }}>
        {props.label}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: palette.surface,
    borderRadius: radius.card,
    padding: space(5),
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: palette.line,
    ...shadows.card,
  },
  cardSoft: {
    backgroundColor: palette.surfaceSoft,
    shadowOpacity: 0,
    elevation: 0,
    borderColor: 'transparent',
  },
  sectionTitle: {
    alignItems: 'center',
    marginTop: space(6),
    marginBottom: space(3),
    gap: space(2),
  },
  pageHeader: { alignItems: 'center', gap: space(3), marginBottom: space(5) },
  subHeader: { alignItems: 'center', gap: space(3), marginBottom: space(4) },
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space(2),
    borderRadius: radius.control,
    paddingHorizontal: space(5),
    overflow: 'hidden',
  },
  buttonPrimary: { ...shadows.card },
  buttonLarge: { minHeight: 56 },
  buttonCompact: { minHeight: 44, paddingHorizontal: space(4) },
  buttonLabel: { textAlign: 'center' },
  iconButton: {
    width: MIN_TOUCH,
    height: MIN_TOUCH,
    borderRadius: radius.control,
    alignItems: 'center',
    justifyContent: 'center',
  },
  roundCheck: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: palette.primary,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadows.card,
  },
  status: {
    borderRadius: radius.pill,
    paddingHorizontal: space(2.5),
    paddingVertical: space(1),
  },
  timePill: {
    minWidth: 72,
    borderRadius: radius.small,
    paddingVertical: space(2),
    paddingHorizontal: space(2),
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'center',
    gap: 4,
  },
  avatar: { alignItems: 'center', justifyContent: 'center' },
  track: {
    borderRadius: radius.pill,
    backgroundColor: palette.neutralTint,
    overflow: 'hidden',
  },
  fill: { borderRadius: radius.pill },
  input: {
    borderRadius: radius.control,
    borderWidth: 1.5,
    borderColor: 'transparent',
    paddingHorizontal: space(4),
    paddingVertical: space(3),
    fontSize: 16,
    color: palette.ink,
    backgroundColor: palette.surfaceSoft,
  },
  inputFocused: {
    borderColor: palette.primary,
    backgroundColor: palette.surface,
  },
  segmented: {
    flexDirection: 'row',
    backgroundColor: palette.surfaceSoft,
    borderRadius: radius.control,
    padding: space(1),
    gap: space(1),
  },
  segmentedBig: { padding: space(1.5), gap: space(1.5) },
  segment: {
    flex: 1,
    minHeight: 44,
    borderRadius: radius.small,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segmentActive: { backgroundColor: palette.white, ...shadows.card },
  stepper: {
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: palette.surfaceSoft,
    borderRadius: radius.control,
    padding: space(1),
  },
  stepperValue: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  chips: { flexWrap: 'wrap', gap: space(2) },
  chip: {
    paddingHorizontal: space(4),
    paddingVertical: space(2.5),
    borderRadius: radius.pill,
    minHeight: 44,
    justifyContent: 'center',
  },
  backdrop: { flex: 1, justifyContent: 'flex-end' },
  phoneLine: { alignItems: 'center', gap: space(1.5), paddingVertical: space(1) },
  calendarHeader: { alignItems: 'center', gap: space(2), marginBottom: space(3) },
  weekRow: { alignItems: 'center' },
  dayCell: { flex: 1, alignItems: 'center', paddingVertical: space(1) },
  dayBubble: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayBubbleToday: { borderWidth: 1.5, borderColor: palette.primary },
  dayBubbleSelected: { backgroundColor: palette.primary },
  backdropFill: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(10,18,34,0.45)',
  },
  sheet: {
    backgroundColor: palette.surface,
    borderTopLeftRadius: radius.sheet,
    borderTopRightRadius: radius.sheet,
    paddingHorizontal: space(5),
    paddingTop: space(3),
    maxHeight: '92%',
    ...shadows.sheet,
  },
  handle: {
    width: 44,
    height: 5,
    borderRadius: 3,
    backgroundColor: palette.line,
    alignSelf: 'center',
    marginBottom: space(3),
  },
  sheetHeader: { alignItems: 'center', gap: space(3), marginBottom: space(3) },
  sheetFooter: { paddingTop: space(3) },
  wheel: { height: WHEEL_ITEM * 3, overflow: 'hidden' },
  wheelItem: { height: WHEEL_ITEM, alignItems: 'center', justifyContent: 'center' },
  wheelBand: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: WHEEL_ITEM,
    height: WHEEL_ITEM,
    borderRadius: radius.control,
    backgroundColor: palette.primaryTint,
    opacity: 0.7,
  },
  wheels: { gap: space(4), marginTop: space(4) },
  wheelLabel: { textAlign: 'center', marginBottom: space(1) },
  timePreview: {
    alignItems: 'baseline',
    justifyContent: 'center',
    gap: space(2),
    marginTop: space(2),
  },
  empty: { paddingVertical: space(12), paddingHorizontal: space(4), alignItems: 'center' },
  emptyHalo: {
    width: 112,
    height: 112,
    borderRadius: 56,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyIcon: {
    width: 76,
    height: 76,
    borderRadius: 38,
    backgroundColor: palette.surface,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadows.card,
  },
  loading: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: palette.bg },
  loadingMark: {
    width: 76,
    height: 76,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadows.floating,
  },
});
