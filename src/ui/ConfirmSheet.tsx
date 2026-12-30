import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { AppText, Button, Sheet, type IconName } from './components';
import { palette, radius, space, tint } from './theme';

/**
 * A destructive question that belongs to the app.
 *
 * The platform dialog is a grey system box whose actions are bare text rows: it
 * cannot say what is about to be lost in the app's own voice, and over a
 * designed screen it reads as a stranger's message. This is the same question
 * drawn with the sheet, the type and the buttons the rest of the app uses, with
 * the destructive action on a real button of its own and the safe way out next
 * to it.
 *
 * One component for every "are you sure": the words come from the caller, the
 * shape stays the same, so deleting a person, a medicine or a test asks the
 * same way.
 */
export function ConfirmSheet(props: {
  visible: boolean;
  title: string;
  body?: string;
  icon?: IconName;
  /** The icon on the destructive button; a bin unless the action is not a delete. */
  confirmIcon?: IconName;
  confirmLabel: string;
  cancelLabel: string;
  onConfirm: () => void;
  onClose: () => void;
  rtl: boolean;
}) {
  const { rtl } = props;
  return (
    <Sheet
      visible={props.visible}
      title={props.title}
      onClose={props.onClose}
      rtl={rtl}
      footer={
        <View>
          <Button
            label={props.confirmLabel}
            icon={props.confirmIcon ?? 'trash-outline'}
            variant="danger"
            onPress={props.onConfirm}
          />
          <Button
            label={props.cancelLabel}
            variant="ghost"
            onPress={props.onClose}
            style={{ marginTop: space(2) }}
          />
        </View>
      }
    >
      {props.body ? (
        <View style={[styles.body, { flexDirection: rtl ? 'row-reverse' : 'row' }]}>
          <View style={styles.icon}>
            <Ionicons name={props.icon ?? 'alert-circle-outline'} size={20} color={palette.danger} />
          </View>
          <AppText variant="body" color={palette.inkSoft} rtl={rtl} style={{ flex: 1 }}>
            {props.body}
          </AppText>
        </View>
      ) : null}
    </Sheet>
  );
}

const styles = StyleSheet.create({
  body: { alignItems: 'flex-start', gap: space(3), paddingBottom: space(2) },
  icon: {
    alignItems: 'center',
    backgroundColor: tint(palette.danger, 0.12),
    borderRadius: radius.pill,
    height: 38,
    justifyContent: 'center',
    width: 38,
  },
});
