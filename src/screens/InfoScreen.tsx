import React from 'react';
import { Linking, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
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
import { gradients, palette, radius, shadows, space, tint } from '../ui/theme';

const PAGE_ICON: Record<InfoPage, IconName> = {
  about: 'information-circle-outline',
  privacy: 'lock-closed-outline',
  contact: 'chatbubbles-outline',
};

const PAGE_KEY: Record<InfoPage, 'about' | 'privacy' | 'contactUs'> = {
  about: 'about',
  privacy: 'privacy',
  contact: 'contactUs',
};

/**
 * One of the three static pages: what the app is, what it does with your data,
 * and how to reach the person who builds it.
 *
 * They share a screen because they share a shape: a title, a few paragraphs,
 * and on the contact page the ways to get in touch. The words come from the
 * content file, the design comes from here, so a page can be reworded without
 * touching a component.
 */
type ContactRow = {
  key: string;
  label: string;
  value: string;
  hint?: string;
  icon: IconName;
  color: string;
  bg: string;
  /** Every address to try, in order; empty means the row has nothing to open yet. */
  targets: string[];
};

type SectionAccent = { icon: IconName; color: string; bg: string };

const SECTION_ACCENTS: Record<'about' | 'privacy', SectionAccent[]> = {
  about: [
    { icon: 'medkit-outline', color: palette.primary, bg: palette.primaryTint },
    { icon: 'cloud-offline-outline', color: palette.success, bg: palette.successTint },
    { icon: 'notifications-outline', color: palette.warn, bg: palette.warnTint },
    { icon: 'flask-outline', color: '#7C3AED', bg: tint('#7C3AED', 0.12) },
  ],
  privacy: [
    { icon: 'phone-portrait-outline', color: palette.primary, bg: palette.primaryTint },
    { icon: 'cloud-offline-outline', color: palette.success, bg: palette.successTint },
    { icon: 'scan-outline', color: '#7C3AED', bg: tint('#7C3AED', 0.12) },
    { icon: 'notifications-outline', color: palette.warn, bg: palette.warnTint },
    { icon: 'archive-outline', color: palette.primary, bg: palette.primaryTint },
    { icon: 'key-outline', color: '#0D9488', bg: tint('#0D9488', 0.12) },
    { icon: 'trash-outline', color: palette.danger, bg: palette.dangerTint },
  ],
};

function InfoHero(props: {
  icon: IconName;
  colors: readonly [string, string, ...string[]];
  chip: string;
  title: string;
  body: string;
  rtl: boolean;
}) {
  return (
    <View style={styles.heroShadow}>
      <LinearGradient
        colors={props.colors}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.hero}
      >
        <View style={styles.heroOrbBig} pointerEvents="none" />
        <View style={styles.heroOrbSmall} pointerEvents="none" />
        <View
          style={[
            styles.heroTop,
            { flexDirection: props.rtl ? 'row-reverse' : 'row' },
          ]}
        >
          <View style={styles.heroIcon}>
            <Ionicons name={props.icon} size={26} color={palette.white} />
          </View>
          <View style={{ flex: 1 }} />
          <View style={styles.heroVersion}>
            <AppText variant="tiny" color={palette.white}>
              {props.chip}
            </AppText>
          </View>
        </View>
        <AppText
          variant="title"
          color={palette.white}
          rtl={props.rtl}
          style={{ marginTop: space(4) }}
        >
          {props.title}
        </AppText>
        <AppText
          variant="caption"
          color={tint(palette.white, 0.86)}
          rtl={props.rtl}
          style={{ marginTop: space(1.5), lineHeight: 22 }}
        >
          {props.body}
        </AppText>
      </LinearGradient>
    </View>
  );
}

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
  const isContact = props.page === 'contact';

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

  const directRows: ContactRow[] = [
    {
      key: 'email',
      label: t(lang, 'contactEmail'),
      value: CONTACT_EMAIL,
      hint: t(lang, 'contactEmailHint'),
      icon: 'mail-outline',
      color: palette.primary,
      bg: palette.primaryTint,
      targets: [`mailto:${CONTACT_EMAIL}?subject=${mailSubject}`],
    },
    {
      key: 'mobile',
      label: t(lang, 'contactMobile'),
      value: CONTACT_PHONE_DISPLAY,
      hint: t(lang, 'contactMobileHint'),
      icon: 'call-outline',
      color: palette.success,
      bg: palette.successTint,
      targets: [`tel:${CONTACT_PHONE}`],
    },
  ];

  const socialRows: ContactRow[] = [
    {
      key: 'whatsapp',
      label: t(lang, 'contactWhatsApp'),
      value: WHATSAPP_DISPLAY,
      icon: 'logo-whatsapp',
      color: '#128C4A',
      bg: tint('#25D366', 0.16),
      targets: [WHATSAPP_URL],
    },
    {
      key: 'linkedin',
      label: t(lang, 'contactLinkedIn'),
      value: LINKEDIN_DISPLAY,
      icon: 'logo-linkedin',
      color: '#0A66C2',
      bg: tint('#0A66C2', 0.12),
      targets: [LINKEDIN_URL],
    },
  ];

  const openContact = (row: ContactRow) => {
    void open(row.label, row.targets);
  };

  return (
    <View style={styles.screen}>
      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: space(24) + insets.bottom }]}
        showsVerticalScrollIndicator={false}
      >
        <SubHeader
          title={t(lang, PAGE_KEY[props.page])}
          onBack={props.onBack}
          backLabel={t(lang, 'back')}
        />

        {isContact ? (
          <>
            <InfoHero
              icon="chatbubbles"
              colors={gradients.primary}
              chip={t(lang, 'version', { v: '1.0.0' })}
              title={t(lang, 'contactHeroTitle')}
              body={t(lang, 'contactHeroBody')}
              rtl={rtl}
            />

            <AppText
              variant="bodyStrong"
              color={palette.inkSoft}
              rtl={rtl}
              style={styles.sectionLabel}
            >
              {t(lang, 'contactDirect')}
            </AppText>

            {directRows.map((row) => (
              <Pressable
                key={row.key}
                accessibilityRole="button"
                accessibilityLabel={`${row.label}, ${row.value}`}
                onPress={() => openContact(row)}
                style={({ pressed }) => [
                  { marginBottom: space(3) },
                  pressed && { opacity: 0.85 },
                ]}
              >
                <Card
                  style={[
                    styles.channelCard,
                    { flexDirection: rtl ? 'row-reverse' : 'row' },
                  ]}
                >
                  <View style={[styles.channelIcon, { backgroundColor: row.bg }]}>
                    <Ionicons name={row.icon} size={22} color={row.color} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <AppText variant="caption" color={palette.muted} rtl={rtl}>
                      {row.label}
                    </AppText>
                    <AppText
                      variant="bodyStrong"
                      numberOfLines={1}
                      style={[
                        styles.latinValue,
                        { textAlign: rtl ? 'right' : 'left' },
                      ]}
                    >
                      {row.value}
                    </AppText>
                    {row.hint ? (
                      <AppText
                        variant="tiny"
                        color={palette.muted}
                        rtl={rtl}
                        style={{ marginTop: space(0.5) }}
                      >
                        {row.hint}
                      </AppText>
                    ) : null}
                  </View>
                  <View style={styles.channelArrow}>
                    <Ionicons
                      name={rtl ? 'chevron-back' : 'chevron-forward'}
                      size={18}
                      color={palette.primary}
                    />
                  </View>
                </Card>
              </Pressable>
            ))}

            <AppText
              variant="bodyStrong"
              color={palette.inkSoft}
              rtl={rtl}
              style={styles.sectionLabel}
            >
              {t(lang, 'contactSocial')}
            </AppText>

            <View
              style={[
                styles.socialRow,
                { flexDirection: rtl ? 'row-reverse' : 'row' },
              ]}
            >
              {socialRows.map((row) => (
                <Pressable
                  key={row.key}
                  accessibilityRole="button"
                  accessibilityLabel={`${row.label}, ${row.value}`}
                  onPress={() => openContact(row)}
                  style={({ pressed }) => [
                    { flex: 1 },
                    pressed && { opacity: 0.85 },
                  ]}
                >
                  <Card style={styles.socialCard}>
                    <View
                      style={[
                        styles.socialTop,
                        { flexDirection: rtl ? 'row-reverse' : 'row' },
                      ]}
                    >
                      <View style={[styles.socialIcon, { backgroundColor: row.bg }]}>
                        <Ionicons name={row.icon} size={24} color={row.color} />
                      </View>
                      <View style={{ flex: 1 }} />
                      <View style={styles.externalBadge}>
                        <Ionicons
                          name="open-outline"
                          size={14}
                          color={palette.muted}
                        />
                      </View>
                    </View>
                    <AppText
                      variant="bodyStrong"
                      rtl={rtl}
                      style={{ marginTop: space(3) }}
                    >
                      {row.label}
                    </AppText>
                    <AppText
                      variant="tiny"
                      color={palette.muted}
                      numberOfLines={2}
                      style={[
                        styles.latinValue,
                        { textAlign: rtl ? 'right' : 'left', marginTop: space(0.5) },
                      ]}
                    >
                      {row.value}
                    </AppText>
                  </Card>
                </Pressable>
              ))}
            </View>

            {linkProblem ? (
              <View
                style={[
                  styles.problem,
                  { flexDirection: rtl ? 'row-reverse' : 'row' },
                ]}
              >
                <Ionicons
                  name="alert-circle-outline"
                  size={18}
                  color={palette.danger}
                />
                <AppText
                  variant="tiny"
                  color={palette.danger}
                  rtl={rtl}
                  style={{ flex: 1 }}
                >
                  {linkProblem}
                </AppText>
              </View>
            ) : null}

            <AppText
              variant="bodyStrong"
              color={palette.inkSoft}
              rtl={rtl}
              style={styles.sectionLabel}
            >
              {t(lang, 'contactBefore')}
            </AppText>

            {sections.map((section, index) => {
              const problem = index === 0;
              const color = problem ? palette.warn : palette.primary;
              const bg = problem ? palette.warnTint : palette.primaryTint;
              return (
                <Card
                  key={section.title}
                  style={[
                    styles.tipCard,
                    { flexDirection: rtl ? 'row-reverse' : 'row' },
                  ]}
                >
                  <View style={[styles.tipIcon, { backgroundColor: bg }]}>
                    <Ionicons
                      name={problem ? 'bug-outline' : 'bulb-outline'}
                      size={20}
                      color={color}
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <AppText variant="bodyStrong" rtl={rtl}>
                      {section.title}
                    </AppText>
                    <AppText
                      variant="caption"
                      color={palette.inkSoft}
                      rtl={rtl}
                      style={{ marginTop: space(1), lineHeight: 22 }}
                    >
                      {section.body}
                    </AppText>
                  </View>
                </Card>
              );
            })}
          </>
        ) : (
          <>
            {props.page === 'about' ? (
              <InfoHero
                icon="information-circle"
                colors={gradients.primary}
                chip={t(lang, 'version', { v: '1.0.0' })}
                title={t(lang, 'aboutHeroTitle')}
                body={t(lang, 'aboutHeroBody')}
                rtl={rtl}
              />
            ) : (
              <InfoHero
                icon="shield-checkmark"
                colors={gradients.teal}
                chip={t(lang, 'privacyChip')}
                title={t(lang, 'privacyHeroTitle')}
                body={t(lang, 'privacyHeroBody')}
                rtl={rtl}
              />
            )}

            <AppText
              variant="bodyStrong"
              color={palette.inkSoft}
              rtl={rtl}
              style={styles.sectionLabel}
            >
              {t(lang, props.page === 'about' ? 'about' : 'privacy')}
            </AppText>

            {sections.map((section, index) => {
              const accents = SECTION_ACCENTS[props.page as 'about' | 'privacy'];
              const accent: SectionAccent = accents[index] ?? {
                icon: 'information-circle-outline',
                color: palette.primary,
                bg: palette.primaryTint,
              };
              return (
                <Card
                  key={section.title}
                  style={[
                    styles.tipCard,
                    { flexDirection: rtl ? 'row-reverse' : 'row' },
                  ]}
                >
                  <View style={[styles.tipIcon, { backgroundColor: accent.bg }]}>
                    <Ionicons name={accent.icon} size={20} color={accent.color} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <AppText variant="bodyStrong" rtl={rtl}>
                      {section.title}
                    </AppText>
                    <AppText
                      variant="caption"
                      color={palette.inkSoft}
                      rtl={rtl}
                      style={{ marginTop: space(1), lineHeight: 22 }}
                    >
                      {section.body}
                    </AppText>
                  </View>
                </Card>
              );
            })}
          </>
        )}

        <View
          style={[
            styles.links,
            { flexDirection: rtl ? 'row-reverse' : 'row' },
          ]}
        >
          {(['about', 'privacy', 'contact'] as InfoPage[])
            .filter((page) => page !== props.page)
            .map((page) => (
              <Pressable
                key={page}
                accessibilityRole="button"
                accessibilityLabel={t(lang, PAGE_KEY[page])}
                onPress={() => props.onOpenPage(page)}
                style={({ pressed }) => [
                  styles.link,
                  { flexDirection: rtl ? 'row-reverse' : 'row' },
                  pressed ? { opacity: 0.7 } : null,
                ]}
              >
                <Ionicons name={PAGE_ICON[page]} size={15} color={palette.primary} />
                <AppText variant="tiny" color={palette.primary} rtl={rtl}>
                  {t(lang, PAGE_KEY[page])}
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
  heroShadow: {
    marginTop: space(2),
    marginBottom: space(5),
    borderRadius: radius.card,
    ...shadows.floating,
  },
  hero: {
    padding: space(5),
    borderRadius: radius.card,
    overflow: 'hidden',
  },
  heroOrbBig: {
    position: 'absolute',
    width: 190,
    height: 190,
    borderRadius: 95,
    backgroundColor: tint(palette.white, 0.08),
    top: -80,
    end: -50,
  },
  heroOrbSmall: {
    position: 'absolute',
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: tint(palette.white, 0.07),
    bottom: -46,
    start: -24,
  },
  heroTop: { alignItems: 'center', gap: space(3) },
  heroIcon: {
    width: 52,
    height: 52,
    borderRadius: radius.control,
    backgroundColor: tint(palette.white, 0.18),
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroVersion: {
    paddingHorizontal: space(3),
    paddingVertical: space(1.5),
    borderRadius: radius.pill,
    backgroundColor: tint(palette.white, 0.16),
  },
  sectionLabel: { marginBottom: space(3) },
  channelCard: {
    alignItems: 'center',
    gap: space(3),
    padding: space(4),
  },
  channelIcon: {
    width: 48,
    height: 48,
    borderRadius: radius.small,
    alignItems: 'center',
    justifyContent: 'center',
  },
  channelArrow: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: palette.primaryTint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  latinValue: { writingDirection: 'ltr' },
  socialRow: { gap: space(3), marginBottom: space(5) },
  socialCard: { flex: 1, padding: space(4) },
  socialTop: { alignItems: 'center' },
  socialIcon: {
    width: 48,
    height: 48,
    borderRadius: radius.small,
    alignItems: 'center',
    justifyContent: 'center',
  },
  externalBadge: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: palette.surfaceSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  problem: {
    alignItems: 'center',
    gap: space(2),
    padding: space(3),
    marginBottom: space(5),
    borderRadius: radius.small,
    backgroundColor: palette.dangerTint,
  },
  tipCard: {
    alignItems: 'flex-start',
    gap: space(3),
    marginBottom: space(3),
    padding: space(4),
  },
  tipIcon: {
    width: 44,
    height: 44,
    borderRadius: radius.small,
    alignItems: 'center',
    justifyContent: 'center',
  },
  links: { gap: space(2), justifyContent: 'center', marginTop: space(2) },
  link: {
    alignItems: 'center',
    gap: space(2),
    paddingHorizontal: space(4),
    paddingVertical: space(2.5),
    borderRadius: radius.pill,
    backgroundColor: palette.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: palette.line,
  },
});
