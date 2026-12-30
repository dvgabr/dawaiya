import React from 'react';
import { Linking, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  SUPPORT_EMAIL,
  SUPPORT_EMAIL_PENDING,
  infoSections,
  type InfoPage,
} from '../content/info';
import { t } from '../i18n/strings';
import { useApp } from '../state/AppState';
import { AppText, Card, SubHeader, type IconName } from '../ui/components';
import { palette, radius, space } from '../ui/theme';

const PAGE_ICON: Record<InfoPage, IconName> = {
  about: 'information-circle-outline',
  privacy: 'lock-closed-outline',
  contact: 'chatbubbles-outline',
};

/**
 * One of the three static pages: what the app is, what it does with your data,
 * and how to reach the person who builds it.
 *
 * They share a screen because they share a shape: a title, a few paragraphs,
 * and on the contact page one line that says what to send. The words come from
 * the content file, the design comes from here, so a page can be reworded
 * without touching a component.
 */
export function InfoScreen(props: {
  page: InfoPage;
  onBack: () => void;
  onOpenPage: (page: InfoPage) => void;
}) {
  const app = useApp();
  const { lang, rtl } = app;
  const insets = useSafeAreaInsets();
  const sections = infoSections(props.page, lang);
  const version = `${t(lang, 'version', { v: '1.0.0' })} · ${Platform.OS}`;

  return (
    <View style={styles.screen}>
      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: space(24) + insets.bottom }]}
        showsVerticalScrollIndicator={false}
      >
        <SubHeader
          title={t(lang, props.page === 'about' ? 'about' : props.page === 'privacy' ? 'privacy' : 'contactUs')}
          onBack={props.onBack}
          backLabel={t(lang, 'back')}
        />

        <Card style={{ marginBottom: space(3) }}>
          <View style={[styles.head, { flexDirection: rtl ? 'row-reverse' : 'row' }]}>
            <View style={styles.badge}>
              <Ionicons name={PAGE_ICON[props.page]} size={22} color={palette.primary} />
            </View>
            <View style={{ flex: 1 }}>
              <AppText variant="bodyStrong" rtl={rtl}>
                {t(lang, 'appName')}
              </AppText>
              <AppText variant="tiny" color={palette.muted} rtl={rtl} style={{ marginTop: space(1) }}>
                {t(lang, 'tagline')}
              </AppText>
            </View>
          </View>
        </Card>

        {sections.map((section) => (
          <Card key={section.title} style={{ marginBottom: space(3) }}>
            <AppText variant="bodyStrong" rtl={rtl}>
              {section.title}
            </AppText>
            <AppText
              variant="caption"
              color={palette.inkSoft}
              rtl={rtl}
              style={{ marginTop: space(2), lineHeight: 24 }}
            >
              {section.body}
            </AppText>
          </Card>
        ))}

        {props.page === 'contact' ? (
          <Card style={{ marginBottom: space(3) }}>
            <AppText variant="caption" color={palette.muted} rtl={rtl}>
              {version}
            </AppText>
            <View style={styles.divider} />
            {SUPPORT_EMAIL ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t(lang, 'writeToUs')}
                onPress={() => {
                  const subject = encodeURIComponent(`${t(lang, 'appName')} · ${version}`);
                  void Linking.openURL(`mailto:${SUPPORT_EMAIL}?subject=${subject}`);
                }}
                style={({ pressed }) => [
                  styles.mailRow,
                  { flexDirection: rtl ? 'row-reverse' : 'row', opacity: pressed ? 0.8 : 1 },
                ]}
              >
                <Ionicons name="mail-outline" size={18} color={palette.primary} />
                <AppText variant="bodyStrong" color={palette.primary} rtl={rtl} style={{ flex: 1 }}>
                  {t(lang, 'writeToUs')}
                </AppText>
                <AppText variant="tiny" color={palette.muted} numberOfLines={1}>
                  {SUPPORT_EMAIL}
                </AppText>
              </Pressable>
            ) : (
              <View style={[styles.mailRow, { flexDirection: rtl ? 'row-reverse' : 'row' }]}>
                <Ionicons name="mail-outline" size={18} color={palette.muted} />
                <AppText variant="tiny" color={palette.muted} rtl={rtl} style={{ flex: 1 }}>
                  {SUPPORT_EMAIL_PENDING[lang]}
                </AppText>
              </View>
            )}
          </Card>
        ) : null}

        <View style={[styles.links, { flexDirection: rtl ? 'row-reverse' : 'row' }]}>
          {(['about', 'privacy', 'contact'] as InfoPage[])
            .filter((page) => page !== props.page)
            .map((page) => (
              <Pressable
                key={page}
                accessibilityRole="button"
                accessibilityLabel={
                  t(lang, page === 'about' ? 'about' : page === 'privacy' ? 'privacy' : 'contactUs')
                }
                onPress={() => props.onOpenPage(page)}
                style={({ pressed }) => [styles.link, pressed ? { opacity: 0.7 } : null]}
              >
                <AppText variant="tiny" color={palette.primary} rtl={rtl}>
                  {t(lang, page === 'about' ? 'about' : page === 'privacy' ? 'privacy' : 'contactUs')}
                </AppText>
              </Pressable>
            ))}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: palette.bg },
  content: { padding: space(5) },
  head: { alignItems: 'center', gap: space(3) },
  badge: {
    alignItems: 'center',
    backgroundColor: palette.primaryTint,
    borderRadius: radius.pill,
    height: 44,
    justifyContent: 'center',
    width: 44,
  },
  divider: {
    backgroundColor: palette.line,
    height: 1,
    marginVertical: space(3),
  },
  mailRow: { alignItems: 'center', gap: space(2) },
  links: { gap: space(2), justifyContent: 'center', marginTop: space(2) },
  link: { paddingHorizontal: space(2), paddingVertical: space(2) },
});
