import React from 'react';
import { Linking, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  CONTACT_EMAIL,
  CONTACT_PHONE,
  CONTACT_PHONE_DISPLAY,
  LINKEDIN_DISPLAY,
  LINKEDIN_URL,
  WHATSAPP_DISPLAY,
  WHATSAPP_URL,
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
type ContactRow = {
  key: string;
  label: string;
  value: string;
  icon: IconName;
  /** Every address to try, in order; empty means the row has nothing to open yet. */
  targets: string[];
};

export function InfoScreen(props: {
  page: InfoPage;
  onBack: () => void;
  onOpenPage: (page: InfoPage) => void;
}) {
  const app = useApp();
  const { lang, rtl } = app;
  const insets = useSafeAreaInsets();
  const sections = infoSections(props.page, lang);
  const [linkProblem, setLinkProblem] = React.useState<string | null>(null);
  const version = `${t(lang, 'version', { v: '1.0.0' })} · ${Platform.OS}`;

  /**
   * Opens the first address that the phone accepts.
   *
   * WhatsApp first asks the app, then the web page, so a phone without it still
   * reaches the chat. Anything that opens nothing at all says so on the screen:
   * a row that does nothing when tapped is the one failure this app refuses to
   * have.
   */
  const open = async (label: string, targets: string[]) => {
    setLinkProblem(null);
    for (const target of targets) {
      try {
        await Linking.openURL(target);
        return;
      } catch {
        // Try the next form of the same address.
      }
    }
    setLinkProblem(t(lang, 'contactOpenFailed', { name: label }));
  };

  const mailSubject = encodeURIComponent(`${t(lang, 'appName')} · ${version}`);

  const contactRows: ContactRow[] = [
    {
      key: 'whatsapp',
      label: t(lang, 'contactWhatsApp'),
      value: WHATSAPP_DISPLAY,
      icon: 'logo-whatsapp',
      targets: [WHATSAPP_URL],
    },
    {
      key: 'mobile',
      label: t(lang, 'contactMobile'),
      value: CONTACT_PHONE_DISPLAY,
      icon: 'call-outline',
      targets: [`tel:${CONTACT_PHONE}`],
    },
    {
      key: 'linkedin',
      label: t(lang, 'contactLinkedIn'),
      value: LINKEDIN_DISPLAY,
      icon: 'logo-linkedin',
      targets: [LINKEDIN_URL],
    },
    {
      key: 'email',
      label: t(lang, 'contactEmail'),
      value: CONTACT_EMAIL,
      icon: 'mail-outline',
      targets: [`mailto:${CONTACT_EMAIL}?subject=${mailSubject}`],
    },
  ];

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
            {contactRows.map((row) => {
              return (
                <Pressable
                  key={row.key}
                  accessibilityRole="button"
                  accessibilityLabel={row.label}
                  onPress={() => void open(row.label, row.targets)}
                  style={({ pressed }) => [
                    styles.mailRow,
                    {
                      flexDirection: rtl ? 'row-reverse' : 'row',
                      opacity: pressed ? 0.7 : 1,
                      paddingVertical: space(2),
                    },
                  ]}
                >
                  <Ionicons name={row.icon} size={18} color={palette.primary} />
                  <AppText variant="bodyStrong" rtl={rtl} style={{ flex: 1 }}>
                    {row.label}
                  </AppText>
                  <AppText
                    variant="tiny"
                    color={palette.muted}
                    numberOfLines={2}
                    style={{
                      maxWidth: '58%',
                      textAlign: rtl ? 'left' : 'right',
                      writingDirection: 'ltr',
                    }}
                  >
                    {/* The value is Latin: the marks keep a leading + or @ in front. */}
                    {`\u200E${row.value}\u200E`}
                  </AppText>
                  <Ionicons
                    name={rtl ? 'chevron-back' : 'chevron-forward'}
                    size={14}
                    color={palette.muted}
                  />
                </Pressable>
              );
            })}
            {linkProblem ? (
              <AppText
                variant="tiny"
                color={palette.danger}
                rtl={rtl}
                style={{ marginTop: space(2) }}
              >
                {linkProblem}
              </AppText>
            ) : null}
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
