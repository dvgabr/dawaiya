import React, { useState } from 'react';
import { I18nManager, Pressable, StyleSheet, View } from 'react-native';
import { StatusBar as ExpoStatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  ReadexPro_400Regular,
  ReadexPro_500Medium,
  ReadexPro_600SemiBold,
  ReadexPro_700Bold,
  useFonts,
} from '@expo-google-fonts/readex-pro';

import type { Person } from './src/domain/types';
import { t } from './src/i18n/strings';
import { AppProvider, useApp } from './src/state/AppState';
import { AnalyticsScreen } from './src/screens/AnalyticsScreen';
import { PeopleScreen } from './src/screens/PeopleScreen';
import { PersonEditorScreen } from './src/screens/PersonEditorScreen';
import { PersonScreen } from './src/screens/PersonScreen';
import { MedicationScreen } from './src/screens/MedicationScreen';
import { PersonAnalyticsScreen } from './src/screens/PersonAnalyticsScreen';
import { VisitEditorScreen } from './src/screens/VisitEditorScreen';
import { VisitsListScreen } from './src/screens/VisitsListScreen';
import { LabImportScreen } from './src/screens/LabImportScreen';
import { LabsScreen } from './src/screens/LabsScreen';
import { LabEditorScreen } from './src/screens/LabEditorScreen';
import { SettingsScreen } from './src/screens/SettingsScreen';
import { TodayScreen } from './src/screens/TodayScreen';
import { AppText, LoadingScreen, type IconName } from './src/ui/components';
import { DirectionProvider } from './src/ui/direction';
import { gradients, palette, shadows, space } from './src/ui/theme';

// Direction is handled in JS (see `rtl` in AppState), so the native layout stays
// LTR. Otherwise a phone set to Arabic would flip our styles a second time.
I18nManager.allowRTL(false);
I18nManager.forceRTL(false);

type Tab = 'today' | 'people' | 'analytics' | 'settings';

type Route =
  | { name: 'tabs' }
  | { name: 'person'; personId: string }
  | { name: 'personEditor'; personId?: string }
  | { name: 'medication'; personId: string; medId?: string }
  | { name: 'visit'; personId: string; visitId?: string; from?: 'visits' }
  | { name: 'visits'; personId?: string }
  | { name: 'labs'; personId?: string }
  | { name: 'labImport'; personId?: string }
  | { name: 'labEditor'; personId: string; testId?: string; from?: 'labs' }
  | { name: 'personAnalytics'; personId: string };

const TAB_ICONS: Record<Tab, IconName> = {
  today: 'today-outline',
  people: 'people-outline',
  analytics: 'stats-chart-outline',
  settings: 'settings-outline',
};

const TAB_ICONS_ACTIVE: Record<Tab, IconName> = {
  today: 'today',
  people: 'people',
  analytics: 'stats-chart',
  settings: 'settings',
};

function Shell() {
  const app = useApp();
  const { lang, rtl } = app;
  const insets = useSafeAreaInsets();
  const [tab, setTab] = useState<Tab>('today');
  const [route, setRoute] = useState<Route>({ name: 'tabs' });

  const findPerson = (personId?: string): Person | undefined =>
    personId ? app.people.find((item) => item.id === personId) : undefined;

  const goTabs = () => setRoute({ name: 'tabs' });

  const body = (() => {
    if (route.name === 'personEditor') {
      return (
        <PersonEditorScreen
          person={findPerson(route.personId)}
          onDone={() => {
            if (route.personId) setRoute({ name: 'person', personId: route.personId });
            else goTabs();
          }}
        />
      );
    }
    if (route.name === 'person') {
      const found = findPerson(route.personId);
      if (!found) {
        return (
          <TodayScreen
            onOpenPerson={(id) => setRoute({ name: 'person', personId: id })}
            onAddPerson={() => setRoute({ name: 'personEditor' })}
            onQuickAdd={(id) => setRoute({ name: 'medication', personId: id })}
          />
        );
      }
      return (
        <PersonScreen
          person={found}
          onBack={goTabs}
          onEditPerson={() => setRoute({ name: 'personEditor', personId: found.id })}
          onAddMed={() => setRoute({ name: 'medication', personId: found.id })}
          onEditMed={(medId) => setRoute({ name: 'medication', personId: found.id, medId })}
          onAddVisit={() => setRoute({ name: 'visit', personId: found.id })}
          onEditVisit={(visitId) => setRoute({ name: 'visit', personId: found.id, visitId })}
          onOpenAnalytics={() => setRoute({ name: 'personAnalytics', personId: found.id })}
          onOpenVisits={() => setRoute({ name: 'visits', personId: found.id })}
          onOpenLabs={() => setRoute({ name: 'labs', personId: found.id })}
        />
      );
    }
    if (route.name === 'visits') {
      return (
        <VisitsListScreen
          initialPersonId={route.personId ?? null}
          onBack={goTabs}
          onAdd={(personId) => setRoute({ name: 'visit', personId, from: 'visits' })}
          onEdit={(personId, visitId) =>
            setRoute({ name: 'visit', personId, visitId, from: 'visits' })
          }
        />
      );
    }
    if (route.name === 'labs') {
      return (
        <LabsScreen
          initialPersonId={route.personId ?? null}
          onBack={goTabs}
          onAdd={(personId) => setRoute({ name: 'labEditor', personId, from: 'labs' })}
          onImport={(personId) => setRoute({ name: 'labImport', personId: personId ?? undefined })}
          onEdit={(personId, testId) =>
            setRoute({ name: 'labEditor', personId, testId, from: 'labs' })
          }
        />
      );
    }
    if (route.name === 'labImport') {
      return (
        <LabImportScreen
          initialPersonId={route.personId ?? null}
          onBack={() => setRoute({ name: 'labs', personId: route.personId })}
          onDone={(personId) => setRoute({ name: 'labs', personId })}
        />
      );
    }
    if (route.name === 'labEditor') {
      const test = route.testId ? app.labs.find((item) => item.id === route.testId) : undefined;
      return (
        <LabEditorScreen
          personId={route.personId}
          test={test}
          onDone={() =>
            setRoute(
              route.from === 'labs'
                ? { name: 'labs', personId: route.personId }
                : { name: 'person', personId: route.personId },
            )
          }
        />
      );
    }
    if (route.name === 'visit') {
      const visit = route.visitId
        ? app.visits.find((item) => item.id === route.visitId)
        : undefined;
      return (
        <VisitEditorScreen
          personId={route.personId}
          visit={visit}
          onDone={() =>
            setRoute(
              route.from === 'visits'
                ? { name: 'visits', personId: route.personId }
                : { name: 'person', personId: route.personId },
            )
          }
        />
      );
    }
    if (route.name === 'personAnalytics') {
      const found = findPerson(route.personId);
      if (!found) return <TodayScreen onOpenPerson={(id) => setRoute({ name: 'person', personId: id })} onAddPerson={() => setRoute({ name: 'personEditor' })} onQuickAdd={(id) => setRoute({ name: 'medication', personId: id })} />;
      return (
        <PersonAnalyticsScreen
          person={found}
          onBack={() => setRoute({ name: 'person', personId: found.id })}
        />
      );
    }
    if (route.name === 'medication') {
      const med = route.medId ? app.meds.find((item) => item.id === route.medId) : undefined;
      return (
        <MedicationScreen
          personId={route.personId}
          medication={med}
          onDone={() => setRoute({ name: 'person', personId: route.personId })}
        />
      );
    }
    if (tab === 'people') {
      return (
        <PeopleScreen
          onOpenPerson={(id) => setRoute({ name: 'person', personId: id })}
          onAddPerson={() => setRoute({ name: 'personEditor' })}
        />
      );
    }
    if (tab === 'analytics') return <AnalyticsScreen />;
    if (tab === 'settings') return <SettingsScreen />;
    return (
      <TodayScreen
        onOpenPerson={(id) => setRoute({ name: 'person', personId: id })}
        onAddPerson={() => setRoute({ name: 'personEditor' })}
        onQuickAdd={(id) => setRoute({ name: 'medication', personId: id })}
      />
    );
  })();

  const showTabs = route.name === 'tabs';

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <ExpoStatusBar style="dark" />
      <View style={styles.body}>{body}</View>
      {showTabs ? (
        <View
          style={[styles.navWrap, { bottom: insets.bottom + space(3) }]}
          pointerEvents="box-none"
        >
          <View style={[styles.nav, { flexDirection: rtl ? 'row-reverse' : 'row' }]}>
            {(
              [
                { key: 'today', label: t(lang, 'today') },
                { key: 'people', label: t(lang, 'people') },
                { key: 'analytics', label: t(lang, 'analytics') },
                { key: 'settings', label: t(lang, 'settings') },
              ] as { key: Tab; label: string }[]
            ).map((item) => {
              const active = tab === item.key;
              return (
                <Pressable
                  key={item.key}
                  onPress={() => setTab(item.key)}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  style={({ pressed }) => [
                    styles.tab,
                    active ? styles.tabActive : null,
                    !active && pressed ? { opacity: 0.65 } : null,
                  ]}
                >
                  {active ? (
                    <LinearGradient
                      colors={gradients.primary}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 1 }}
                      style={StyleSheet.absoluteFill}
                    />
                  ) : null}
                  <Ionicons
                    name={active ? TAB_ICONS_ACTIVE[item.key] : TAB_ICONS[item.key]}
                    size={21}
                    color={active ? palette.white : palette.muted}
                  />
                  <AppText
                    variant="tiny"
                    color={active ? palette.white : palette.muted}
                    style={styles.tabLabel}
                    numberOfLines={1}
                  >
                    {item.label}
                  </AppText>
                </Pressable>
              );
            })}
          </View>
        </View>
      ) : null}
    </View>
  );
}

function DirectionHost() {
  const app = useApp();
  return (
    <DirectionProvider rtl={app.rtl}>
      <Shell />
    </DirectionProvider>
  );
}

export default function App() {
  const [fontsLoaded] = useFonts({
    ReadexPro_400Regular,
    ReadexPro_500Medium,
    ReadexPro_600SemiBold,
    ReadexPro_700Bold,
  });

  if (!fontsLoaded) return <LoadingScreen label={t('ar', 'loading')} />;

  return (
    <SafeAreaProvider>
      <AppProvider>
        <DirectionHost />
      </AppProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: palette.bg },
  body: { flex: 1 },
  navWrap: { position: 'absolute', left: 0, right: 0 },
  nav: {
    marginHorizontal: space(4),
    padding: space(1.5),
    borderRadius: 28,
    backgroundColor: palette.surface,
    gap: space(1),
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: palette.line,
    ...shadows.floating,
  },
  tab: {
    flex: 1,
    minHeight: 56,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    gap: space(0.5),
    overflow: 'hidden',
  },
  tabActive: { ...shadows.card },
  tabLabel: { textAlign: 'center', fontSize: 10, lineHeight: 14 },
});
