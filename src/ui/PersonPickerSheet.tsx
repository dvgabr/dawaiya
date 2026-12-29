import React from 'react';
import { Pressable, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { medsCountLabel, t } from '../i18n/strings';
import { useApp } from '../state/AppState';
import { AppText, Avatar, Sheet } from './components';
import { palette, radius, space } from './theme';

export function PersonPickerSheet(props: {
  visible: boolean;
  onClose: () => void;
  onPick: (personId: string) => void;
}) {
  const app = useApp();
  const { lang, rtl } = app;

  return (
    <Sheet visible={props.visible} title={t(lang, 'choosePerson')} onClose={props.onClose} rtl={rtl}>
      <View style={{ gap: space(2.5), paddingBottom: space(4) }}>
        {app.people.map((person) => (
          <Pressable
            key={person.id}
            accessibilityRole="button"
            onPress={() => {
              props.onPick(person.id);
              props.onClose();
            }}
            style={({ pressed }) => [
              {
                flexDirection: rtl ? 'row-reverse' : 'row',
                alignItems: 'center',
                gap: space(3),
                padding: space(3.5),
                borderRadius: radius.control,
                backgroundColor: pressed ? palette.primaryTint : palette.surfaceSoft,
              },
            ]}
          >
            <Avatar name={person.name} color={person.color} size={44} />
            <View style={{ flex: 1 }}>
              <AppText variant="bodyStrong" rtl={rtl}>
                {person.name}
              </AppText>
              <AppText variant="tiny" color={palette.muted} rtl={rtl}>
                {medsCountLabel(
                  lang,
                  app.meds.filter((med) => med.personId === person.id).length,
                )}
              </AppText>
            </View>
            <Ionicons
              name={rtl ? 'chevron-back' : 'chevron-forward'}
              size={18}
              color={palette.muted}
            />
          </Pressable>
        ))}
      </View>
    </Sheet>
  );
}
