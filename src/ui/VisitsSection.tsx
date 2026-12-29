import React, { useState } from 'react';
import { Image, Pressable, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import type { Visit, VisitStatus } from '../domain/types';
import { sortVisits } from '../domain/visits';
import { formatDateKeyLabel, formatTimeParts, t } from '../i18n/strings';
import { useApp } from '../state/AppState';
import { AppText, Button, Card, IconButton, PhoneLine, SectionTitle } from './components';
import { PhotoViewer } from './PhotoViewer';
import { palette, radius, space, tint } from './theme';

const STATUS_KEYS: Record<VisitStatus, 'visitPlanned' | 'visitConfirmed' | 'visitDone' | 'visitCancelled'> = {
  planned: 'visitPlanned',
  confirmed: 'visitConfirmed',
  done: 'visitDone',
  cancelled: 'visitCancelled',
};

export function visitStatusSkin(status: VisitStatus): { bg: string; fg: string } {
  if (status === 'confirmed') return { bg: palette.primaryTint, fg: palette.primary };
  if (status === 'cancelled') return { bg: palette.dangerTint, fg: palette.danger };
  if (status === 'done') return { bg: palette.neutralTint, fg: palette.muted };
  return { bg: palette.warnTint, fg: palette.warn };
}

export function VisitStatusChip(props: { status: VisitStatus; lang: 'ar' | 'en' }) {
  const skin = visitStatusSkin(props.status);
  return (
    <View style={[styles.chip, { backgroundColor: skin.bg }]}>
      <AppText variant="tiny" color={skin.fg}>
        {t(props.lang, STATUS_KEYS[props.status])}
      </AppText>
    </View>
  );
}

export function VisitsSection(props: {
  personId: string;
  onAdd: () => void;
  onEdit: (visitId: string) => void;
  limit?: number;
}) {
  const app = useApp();
  const { lang, rtl } = app;
  const [viewer, setViewer] = useState<{ uris: string[]; index: number } | null>(null);

  const visits = sortVisits(app.visits.filter((visit) => visit.personId === props.personId));
  const shown = props.limit ? visits.slice(0, props.limit) : visits;

  return (
    <View>
      <SectionTitle
        rtl={rtl}
        action={
          <IconButton
            name="add"
            tone="soft"
            onPress={props.onAdd}
            size={18}
            accessibilityLabel={t(lang, 'addVisit')}
          />
        }
      >
        {t(lang, 'visits')}
      </SectionTitle>

      {shown.length === 0 ? (
        <Card soft style={{ alignItems: 'center', paddingVertical: space(8) }}>
          <Ionicons name="document-text-outline" size={26} color={palette.muted} />
          <AppText variant="bodyStrong" rtl={rtl} style={{ marginTop: space(3) }}>
            {t(lang, 'noVisits')}
          </AppText>
          <AppText variant="caption" color={palette.muted} rtl={rtl} style={{ textAlign: 'center' }}>
            {t(lang, 'noVisitsBody')}
          </AppText>
          <Button
            label={t(lang, 'addVisit')}
            icon="add"
            variant="tonal"
            compact
            onPress={props.onAdd}
            style={{ marginTop: space(4) }}
          />
        </Card>
      ) : (
        shown.map((visit) => (
          <VisitCard
            key={visit.id}
            visit={visit}
            onEdit={() => props.onEdit(visit.id)}
            onViewPhoto={(uris, index) => setViewer({ uris, index })}
          />
        ))
      )}

      <PhotoViewer
        uris={viewer?.uris ?? []}
        index={viewer?.index ?? null}
        onClose={() => setViewer(null)}
      />
    </View>
  );
}

function VisitCard(props: {
  visit: Visit;
  onEdit: () => void;
  onViewPhoto: (uris: string[], index: number) => void;
}) {
  const app = useApp();
  const { lang, rtl } = app;
  const { visit } = props;
  const parts = visit.timeKey ? formatTimeParts(visit.timeKey, lang) : null;
  const isFuture = visit.dateKey >= app.dayKey;
  const photoUris = visit.photos.map((photo) => photo.uri);

  return (
    <Pressable
      onPress={props.onEdit}
      accessibilityRole="button"
      style={({ pressed }) => [{ marginBottom: space(3) }, pressed && { opacity: 0.8 }]}
    >
      <Card style={{ padding: space(4) }}>
        <View style={[styles.row, { flexDirection: rtl ? 'row-reverse' : 'row' }]}>
          <View style={[styles.iconWrap, { backgroundColor: tint(visit.status === 'cancelled' ? palette.danger : palette.primary, 0.12) }]}>
            <Ionicons
              name={isFuture ? 'calendar-outline' : 'document-text-outline'}
              size={20}
              color={visit.status === 'cancelled' ? palette.danger : palette.primary}
            />
          </View>
          <View style={{ flex: 1 }}>
            <AppText variant="bodyStrong" rtl={rtl}>
              {visit.doctor || visit.specialty || t(lang, 'visits')}
            </AppText>
            <AppText variant="tiny" color={palette.muted} rtl={rtl}>
              {[
                formatDateKeyLabel(visit.dateKey, lang),
                parts ? `${parts.clock} ${parts.period}` : null,
                visit.specialty || null,
              ]
                .filter(Boolean)
                .join(' · ')}
            </AppText>
          </View>
          <VisitStatusChip status={visit.status} lang={lang} />
        </View>

        {visit.phone ? (
          <PhoneLine phone={visit.phone} lang={lang} rtl={rtl} style={{ marginTop: space(2) }} />
        ) : null}

        {visit.notes ? (
          <AppText
            variant="caption"
            color={palette.inkSoft}
            rtl={rtl}
            numberOfLines={2}
            style={{ marginTop: space(3) }}
          >
            {visit.notes}
          </AppText>
        ) : null}

        {visit.photos.length > 0 ? (
          <View style={[styles.thumbs, { flexDirection: rtl ? 'row-reverse' : 'row' }]}>
            {visit.photos.slice(0, 4).map((photo, index) => (
              <Pressable
                key={photo.id}
                onPress={() => props.onViewPhoto(photoUris, index)}
                accessibilityRole="button"
              >
                <Image source={{ uri: photo.uri }} style={styles.thumb} />
              </Pressable>
            ))}
            {visit.photos.length > 4 ? (
              <AppText variant="tiny" color={palette.muted} style={{ alignSelf: 'center' }}>
                {t(lang, 'photosCount', { n: visit.photos.length })}
              </AppText>
            ) : null}
          </View>
        ) : null}
      </Card>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: { borderRadius: radius.pill, paddingHorizontal: space(2.5), paddingVertical: space(1) },
  row: { alignItems: 'center', gap: space(3) },
  iconWrap: { width: 44, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  thumbs: { gap: space(2), marginTop: space(3) },
  thumb: { width: 56, height: 56, borderRadius: radius.small, backgroundColor: palette.surfaceSoft },
});
