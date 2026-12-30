import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { LabTest } from '../domain/types';
import { isOutOfRange, sortLabTests } from '../domain/labs';
import { formatDateKeyLabel, t } from '../i18n/strings';
import { useApp } from '../state/AppState';
import {
  AppText,
  Avatar,
  Card,
  EmptyState,
  IconButton,
  SectionTitle,
  SubHeader,
} from '../ui/components';
import { PersonFilter } from '../ui/PersonFilter';
import { PersonPickerSheet } from '../ui/PersonPickerSheet';
import { PhotoViewer } from '../ui/PhotoViewer';
import { palette, radius, space, tint } from '../ui/theme';

/**
 * The lab-test log: every test, newest first, per person or across everyone.
 * The out-of-range mark only appears when the range is a plain numeric one,
 * so a range like "< 200" or a text result stays quiet instead of guessing.
 */
export function LabsScreen(props: {
  initialPersonId?: string | null;
  onBack: () => void;
  onAdd: (personId: string) => void;
  onImport: (personId: string | null) => void;
  onEdit: (personId: string, testId: string) => void;
}) {
  const app = useApp();
  const { lang, rtl } = app;
  const insets = useSafeAreaInsets();
  const [personId, setPersonId] = useState<string | null>(props.initialPersonId ?? null);
  const [picking, setPicking] = useState(false);
  const [viewer, setViewer] = useState<{ uris: string[]; index: number } | null>(null);

  const visible = sortLabTests(
    personId ? app.labs.filter((test) => test.personId === personId) : app.labs,
  );
  const personOf = (test: LabTest) => app.people.find((person) => person.id === test.personId);

  const startAdd = () => {
    if (personId) props.onAdd(personId);
    else if (app.people.length === 1) props.onAdd(app.people[0].id);
    else setPicking(true);
  };

  return (
    <View style={styles.screen}>
      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: space(20) + insets.bottom }]}
        showsVerticalScrollIndicator={false}
      >
        <SubHeader
          title={t(lang, 'labs')}
          onBack={props.onBack}
          backLabel={t(lang, 'back')}
          right={
            <View style={[styles.headActions, { flexDirection: rtl ? 'row-reverse' : 'row' }]}>
              <IconButton
                name="clipboard-outline"
                tone="soft"
                onPress={() => props.onImport(personId)}
                accessibilityLabel={t(lang, 'labImportEntry')}
              />
              <IconButton
                name="add"
                tone="soft"
                onPress={startAdd}
                accessibilityLabel={t(lang, 'addLab')}
              />
            </View>
          }
        />

        {app.people.length > 1 ? (
          <View style={{ marginBottom: space(4) }}>
            <PersonFilter value={personId} onChange={setPersonId} />
          </View>
        ) : null}

        {visible.length === 0 ? (
          <EmptyState
            icon="flask-outline"
            title={t(lang, 'noLabs')}
            body={t(lang, 'noLabsBody')}
            actionLabel={t(lang, 'addLab')}
            onAction={startAdd}
            rtl={rtl}
          />
        ) : (
          <>
            {personId === null ? (
              <SectionTitle rtl={rtl}>{t(lang, 'labsLatest')}</SectionTitle>
            ) : null}
            {visible.map((test) => {
              const person = personOf(test);
              const flag = isOutOfRange(test);
              const value = test.value.trim();
              const unit = test.unit.trim();
              const range = test.referenceRange.trim();
              return (
                <Pressable
                  key={test.id}
                  accessibilityRole="button"
                  accessibilityLabel={t(lang, 'editLab')}
                  onPress={() => props.onEdit(test.personId, test.id)}
                  style={{ marginBottom: space(3) }}
                >
                  <Card>
                    <View style={[styles.top, { flexDirection: rtl ? 'row-reverse' : 'row' }]}>
                      {person ? <Avatar name={person.name} color={person.color} size={38} /> : null}
                      <View style={{ flex: 1 }}>
                        <AppText variant="bodyStrong" rtl={rtl} numberOfLines={2}>
                          {test.name}
                        </AppText>
                        <AppText
                          variant="tiny"
                          color={palette.muted}
                          rtl={rtl}
                          style={{ marginTop: space(0.5) }}
                        >
                          {[person?.name, formatDateKeyLabel(test.dateKey, lang), test.place]
                            .filter(Boolean)
                            .join(' · ')}
                        </AppText>
                      </View>
                      {flag === true ? (
                        <View style={styles.flag}>
                          <Ionicons name="alert-circle" size={14} color={palette.danger} />
                          <AppText variant="tiny" color={palette.danger}>
                            {t(lang, 'labOutOfRange')}
                          </AppText>
                        </View>
                      ) : null}
                    </View>

                    {value || range || unit ? (
                      <View
                        style={[
                          styles.result,
                          {
                            flexDirection: rtl ? 'row-reverse' : 'row',
                            backgroundColor: tint(person?.color ?? palette.primary, 0.1),
                          },
                        ]}
                      >
                        {value ? (
                          <View style={styles.valueGroup}>
                            <AppText
                              variant="title"
                              color={flag === true ? palette.danger : palette.ink}
                              numberOfLines={1}
                            >
                              {`\u200E${value}\u200E`}
                            </AppText>
                            {unit ? (
                              <AppText variant="caption" color={palette.muted}>
                                {`\u200E${unit}\u200E`}
                              </AppText>
                            ) : null}
                          </View>
                        ) : null}
                        {range ? (
                          <AppText
                            variant="tiny"
                            color={palette.muted}
                            rtl={rtl}
                            style={{ flex: 1 }}
                          >
                            {`${t(lang, 'labReference')}: \u200E${range}\u200E`}
                          </AppText>
                        ) : null}
                      </View>
                    ) : null}

                    {test.notes ? (
                      <AppText variant="caption" color={palette.inkSoft} rtl={rtl} style={styles.notes}>
                        {test.notes}
                      </AppText>
                    ) : null}

                    {test.photos.length > 0 ? (
                      <ScrollView
                        horizontal
                        showsHorizontalScrollIndicator={false}
                        contentContainerStyle={[
                          styles.thumbs,
                          { flexDirection: rtl ? 'row-reverse' : 'row' },
                        ]}
                      >
                        {test.photos.map((photo, index) => (
                          <Pressable
                            key={photo.id}
                            accessibilityRole="button"
                            accessibilityLabel={t(lang, 'previewPhoto')}
                            onPress={() =>
                              setViewer({ uris: test.photos.map((item) => item.uri), index })
                            }
                            style={[
                              styles.thumb,
                              { backgroundColor: tint(person?.color ?? palette.primary, 0.14) },
                            ]}
                          >
                            <Ionicons
                              name="image-outline"
                              size={18}
                              color={person?.color ?? palette.primary}
                            />
                          </Pressable>
                        ))}
                      </ScrollView>
                    ) : null}
                  </Card>
                </Pressable>
              );
            })}
          </>
        )}
      </ScrollView>

      <PersonPickerSheet
        visible={picking}
        onClose={() => setPicking(false)}
        onPick={(picked) => props.onAdd(picked)}
      />
      <PhotoViewer
        uris={viewer?.uris ?? []}
        index={viewer ? viewer.index : null}
        onClose={() => setViewer(null)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  headActions: { alignItems: 'center', gap: space(2) },
  screen: { flex: 1, backgroundColor: palette.bg },
  content: { padding: space(5) },
  top: { alignItems: 'flex-start', gap: space(3) },
  flag: {
    alignItems: 'center',
    backgroundColor: palette.dangerTint,
    borderRadius: radius.pill,
    flexDirection: 'row',
    gap: space(1),
    paddingHorizontal: space(2.5),
    paddingVertical: space(1),
  },
  valueGroup: { alignItems: 'baseline', flexDirection: 'row', gap: space(1.5) },
  result: {
    alignItems: 'center',
    borderRadius: radius.control,
    gap: space(3),
    marginTop: space(3),
    paddingHorizontal: space(4),
    paddingVertical: space(3),
  },
  notes: { marginTop: space(3) },
  thumbs: { gap: space(2), marginTop: space(3) },
  thumb: {
    alignItems: 'center',
    borderRadius: radius.control,
    height: 44,
    justifyContent: 'center',
    width: 44,
  },
});
