import React, { useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { Visit } from '../domain/types';
import { splitVisits } from '../domain/visits';
import { formatDateKeyLabel, formatTimeParts, t } from '../i18n/strings';
import { useApp } from '../state/AppState';
import {
  AppText,
  Avatar,
  Card,
  EmptyState,
  IconButton,
  PhoneLine,
  SectionTitle,
  SubHeader,
} from '../ui/components';
import { PersonPickerSheet } from '../ui/PersonPickerSheet';
import { PersonFilter } from '../ui/PersonFilter';
import { PhotoViewer } from '../ui/PhotoViewer';
import { VisitStatusChip } from '../ui/VisitsSection';
import { palette, radius, space, tint } from '../ui/theme';

/**
 * Every visit in one place: the appointments still ahead, then the history,
 * newest first, with a person filter on top. Adding and editing go through the
 * same VisitEditorScreen the person screen uses, so there is one form only.
 */
export function VisitsListScreen(props: {
  initialPersonId?: string | null;
  onBack: () => void;
  onAdd: (personId: string) => void;
  onEdit: (personId: string, visitId: string) => void;
}) {
  const app = useApp();
  const { lang, rtl } = app;
  const insets = useSafeAreaInsets();
  const [personId, setPersonId] = useState<string | null>(props.initialPersonId ?? null);
  const [picking, setPicking] = useState(false);
  const [viewer, setViewer] = useState<{ uris: string[]; index: number } | null>(null);

  const visible = personId
    ? app.visits.filter((visit) => visit.personId === personId)
    : app.visits;
  const { upcoming, past } = splitVisits(visible, app.now);
  const personOf = (visit: Visit) => app.people.find((person) => person.id === visit.personId);

  const startAdd = () => {
    if (personId) props.onAdd(personId);
    else if (app.people.length === 1) props.onAdd(app.people[0].id);
    else setPicking(true);
  };

  const cancelVisit = (visit: Visit) => {
    Alert.alert(t(lang, 'cancelVisitTitle'), t(lang, 'cancelVisitBody'), [
      { text: t(lang, 'keep'), style: 'cancel' },
      {
        text: t(lang, 'cancelVisitAction'),
        style: 'destructive',
        onPress: () => void app.changeVisitStatus(visit.id, 'cancelled'),
      },
    ]);
  };

  const deleteVisit = (visit: Visit) => {
    Alert.alert(t(lang, 'deleteVisitTitle'), t(lang, 'deleteVisitBody'), [
      { text: t(lang, 'keep'), style: 'cancel' },
      {
        text: t(lang, 'delete'),
        style: 'destructive',
        onPress: () => void app.removeVisit(visit.id),
      },
    ]);
  };

  const renderVisit = (visit: Visit) => {
    const person = personOf(visit);
    const time = visit.timeKey ? formatTimeParts(visit.timeKey, lang) : null;
    return (
      <Pressable
        key={visit.id}
        accessibilityRole="button"
        accessibilityLabel={t(lang, 'editVisitAction')}
        onPress={() => props.onEdit(visit.personId, visit.id)}
        style={{ marginBottom: space(3) }}
      >
        <Card>
          <View style={[styles.top, { flexDirection: rtl ? 'row-reverse' : 'row' }]}>
            {person ? <Avatar name={person.name} color={person.color} size={38} /> : null}
            <View style={{ flex: 1 }}>
              <AppText variant="bodyStrong" rtl={rtl} numberOfLines={1}>
                {[person?.name, visit.doctor || visit.specialty].filter(Boolean).join(' · ')}
              </AppText>
              <AppText variant="tiny" color={palette.muted} rtl={rtl} style={{ marginTop: space(0.5) }}>
                {[
                  formatDateKeyLabel(visit.dateKey, lang),
                  time ? `${time.clock} ${time.period}` : null,
                  visit.specialty,
                ]
                  .filter(Boolean)
                  .join(' · ')}
              </AppText>
              {visit.phone ? (
                <PhoneLine phone={visit.phone} lang={lang} rtl={rtl} style={{ marginTop: space(1.5) }} />
              ) : null}
            </View>
            <VisitStatusChip status={visit.status} lang={lang} />
          </View>

          {visit.notes ? (
            <AppText variant="caption" color={palette.inkSoft} rtl={rtl} style={styles.notes}>
              {visit.notes}
            </AppText>
          ) : null}

          {visit.photos.length > 0 ? (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={[
                styles.thumbs,
                { flexDirection: rtl ? 'row-reverse' : 'row' },
              ]}
            >
              {visit.photos.map((photo, index) => (
                <Pressable
                  key={photo.id}
                  accessibilityRole="button"
                  accessibilityLabel={t(lang, 'previewPhoto')}
                  onPress={() =>
                    setViewer({ uris: visit.photos.map((item) => item.uri), index })
                  }
                  style={[styles.thumb, { backgroundColor: tint(person?.color ?? palette.primary, 0.14) }]}
                >
                  <Ionicons name="image-outline" size={18} color={person?.color ?? palette.primary} />
                </Pressable>
              ))}
            </ScrollView>
          ) : null}

          <View style={[styles.actions, { flexDirection: rtl ? 'row-reverse' : 'row' }]}>
            <ActionButton
              icon="create-outline"
              label={t(lang, 'editVisitAction')}
              onPress={() => props.onEdit(visit.personId, visit.id)}
            />
            {visit.status === 'planned' || visit.status === 'confirmed' ? (
              <ActionButton
                icon="close-circle-outline"
                label={t(lang, 'cancelVisitAction')}
                onPress={() => cancelVisit(visit)}
              />
            ) : null}
            <ActionButton
              icon="trash-outline"
              label={t(lang, 'deleteVisitAction')}
              tone="danger"
              onPress={() => deleteVisit(visit)}
            />
          </View>
        </Card>
      </Pressable>
    );
  };

  return (
    <View style={styles.screen}>
      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: space(20) + insets.bottom }]}
        showsVerticalScrollIndicator={false}
      >
        <SubHeader
          title={t(lang, 'visits')}
          onBack={props.onBack}
          backLabel={t(lang, 'back')}
          right={
            <IconButton
              name="add"
              tone="soft"
              onPress={startAdd}
              accessibilityLabel={t(lang, 'addVisit')}
            />
          }
        />

        {app.people.length > 1 ? (
          <View style={{ marginBottom: space(4) }}>
            <PersonFilter value={personId} onChange={setPersonId} />
          </View>
        ) : null}

        {visible.length === 0 ? (
          <EmptyState
            icon="calendar-outline"
            title={t(lang, 'noVisits')}
            body={t(lang, 'noVisitsBody')}
            actionLabel={t(lang, 'addVisit')}
            onAction={startAdd}
            rtl={rtl}
          />
        ) : (
          <>
            {upcoming.length > 0 ? (
              <>
                <SectionTitle rtl={rtl}>{t(lang, 'visitsUpcoming')}</SectionTitle>
                {upcoming.map(renderVisit)}
              </>
            ) : null}
            {past.length > 0 ? (
              <>
                <SectionTitle rtl={rtl}>{t(lang, 'visitsPast')}</SectionTitle>
                {past.map(renderVisit)}
              </>
            ) : null}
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

function ActionButton(props: {
  icon: React.ComponentProps<typeof Ionicons>['name'];
  label: string;
  tone?: 'danger';
  onPress: () => void;
}) {
  const color = props.tone === 'danger' ? palette.danger : palette.inkSoft;
  const background = props.tone === 'danger' ? palette.dangerTint : palette.surfaceSoft;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={props.label}
      onPress={props.onPress}
      style={({ pressed }) => [
        styles.action,
        { backgroundColor: background, opacity: pressed ? 0.8 : 1 },
      ]}
    >
      <Ionicons name={props.icon} size={16} color={color} />
      <AppText variant="tiny" color={color}>
        {props.label}
      </AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: palette.bg },
  content: { padding: space(5) },
  top: { alignItems: 'flex-start', gap: space(3) },
  notes: { marginTop: space(3) },
  thumbs: { gap: space(2), marginTop: space(3) },
  thumb: {
    alignItems: 'center',
    borderRadius: radius.control,
    height: 44,
    justifyContent: 'center',
    width: 44,
  },
  actions: {
    borderTopColor: palette.line,
    borderTopWidth: 1,
    gap: space(2),
    marginTop: space(3),
    paddingTop: space(3),
  },
  action: {
    alignItems: 'center',
    borderRadius: radius.pill,
    flexDirection: 'row',
    gap: space(1.5),
    paddingHorizontal: space(3),
    paddingVertical: space(2),
  },
});
