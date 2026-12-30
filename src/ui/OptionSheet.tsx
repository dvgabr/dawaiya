import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { AppText, Sheet, type IconName } from './components';
import { palette, radius, space, tint } from './theme';

export type SheetOption = {
  key: string;
  label: string;
  hint?: string;
  icon: IconName;
  onPress: () => void;
};

/**
 * A chooser that belongs to the app.
 *
 * A platform alert is a grey system dialog sitting on top of the design and
 * it cannot carry a hint or an icon. This is the same choice drawn with the
 * app's own sheet, rows and type, so "where does this photo come from" looks
 * like the rest of the screen.
 */
export function OptionSheet(props: {
  visible: boolean;
  title: string;
  options: SheetOption[];
  onClose: () => void;
  rtl: boolean;
}) {
  const choose = (option: SheetOption) => {
    props.onClose();
    // Let the sheet finish closing before a picker opens on top of it.
    setTimeout(option.onPress, 200);
  };

  return (
    <Sheet visible={props.visible} title={props.title} onClose={props.onClose} rtl={props.rtl}>
      <View style={styles.list}>
        {props.options.map((option) => (
          <Pressable
            key={option.key}
            accessibilityRole="button"
            accessibilityLabel={option.label}
            onPress={() => choose(option)}
            style={({ pressed }) => [
              styles.row,
              { flexDirection: props.rtl ? 'row-reverse' : 'row', opacity: pressed ? 0.85 : 1 },
            ]}
          >
            <View style={styles.icon}>
              <Ionicons name={option.icon} size={20} color={palette.primary} />
            </View>
            <View style={styles.labels}>
              <AppText variant="bodyStrong" rtl={props.rtl}>
                {option.label}
              </AppText>
              {option.hint ? (
                <AppText variant="tiny" color={palette.muted} rtl={props.rtl}>
                  {option.hint}
                </AppText>
              ) : null}
            </View>
            <Ionicons
              name={props.rtl ? 'chevron-back' : 'chevron-forward'}
              size={16}
              color={palette.muted}
            />
          </Pressable>
        ))}
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  list: { gap: space(2) },
  row: {
    alignItems: 'center',
    backgroundColor: palette.surfaceSoft,
    borderRadius: radius.control,
    gap: space(3),
    paddingHorizontal: space(4),
    paddingVertical: space(3.5),
  },
  icon: {
    alignItems: 'center',
    backgroundColor: tint(palette.primary, 0.12),
    borderRadius: radius.small,
    height: 38,
    justifyContent: 'center',
    width: 38,
  },
  labels: { flex: 1, gap: space(0.5) },
});
