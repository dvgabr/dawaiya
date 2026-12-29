import React, { useState } from 'react';
import { I18nManager, Platform, Pressable, StatusBar, StyleSheet, View } from 'react-native';
import { StatusBar as ExpoStatusBar } from 'expo-status-bar';

import type { Person } from './src/domain/types';
import { t } from './src/i18n/strings';
import { AppProvider, useApp } from './src/state/AppState';
import { PeopleScreen } from './src/screens/PeopleScreen';
import { PersonEditorScreen } from './src/screens/PersonEditorScreen';
import { PersonScreen } from './src/screens/PersonScreen';
import { MedicationScreen } from './src/screens/MedicationScreen';
import { SettingsScreen } from './src/screens/SettingsScreen';
import { TodayScreen } from './src/screens/TodayScreen';
import { AppText } from './src/ui/components';
import { palette, radius, space } from './src/ui/theme';

// Direction is handled in JS (see `rtl` in AppState), so the native layout stays
// LTR. Otherwise a phone set to Arabic would flip our styles a second time.
I18nManager.allowRTL(false);
I18nManager.forceRTL(false);

type Tab = 'today' | 'people' | 'settings';

type Route =
  | { name: 'tabs' }
  | { name: 'person'; personId: string }
  | { name: 'personEditor'; personId?: string }
  | { name: 'medication'; personId: string; medId?: string };

function Shell() {
  const app = useApp();
  const { lang, rtl } = app;
  const [tab, setTab] = useState<Tab>('today');
  const [route, setRoute] = useState<Route>({ name: 'tabs' });

  const topInset = Platform.OS === 'android' ? (StatusBar.currentHeight ?? 24) : 52;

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
    if (tab === 'settings') return <SettingsScreen />;
    return (
      <TodayScreen
        onOpenPerson={(id) => setRoute({ name: 'person', personId: id })}
        onAddPerson={() => setRoute({ name: 'personEditor' })}
      />
    );
  })();

  const showTabs = route.name === 'tabs';

  return (
    <View style={[styles.root, { paddingTop: topInset }]}>
      <ExpoStatusBar style="dark" />
      <View style={styles.body}>{body}</View>
      {showTabs ? (
        <View style={[styles.tabBar, { flexDirection: rtl ? 'row-reverse' : 'row' }]}>
          {(
            [
              { key: 'today', label: t(lang, 'today') },
              { key: 'people', label: t(lang, 'people') },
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
                style={[styles.tab, active ? styles.tabActive : null]}
              >
                <AppText
                  variant="label"
                  color={active ? palette.primaryInk : palette.inkSoft}
                  rtl={rtl}
                  style={{ textAlign: 'center' }}
                >
                  {item.label}
                </AppText>
              </Pressable>
            );
          })}
        </View>
      ) : null}
    </View>
  );
}

export default function App() {
  return (
    <AppProvider>
      <Shell />
    </AppProvider>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: palette.bg },
  body: { flex: 1 },
  tabBar: {
    flexDirection: 'row',
    gap: space(2),
    padding: space(3),
    paddingBottom: space(5),
    backgroundColor: palette.card,
    borderTopWidth: 1,
    borderTopColor: palette.line,
  },
  tab: {
    flex: 1,
    minHeight: 52,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabActive: { backgroundColor: palette.primary },
});
