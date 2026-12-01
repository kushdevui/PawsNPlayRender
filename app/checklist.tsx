// Public drop-off checklist (/checklist), step 3 before a stay. Nothing is submitted: ticks are kept on this page
// only (and in the browser on web, so a reload keeps them). No RoleGate and no session check.
import { useEffect, useState } from 'react';
import { Platform, ScrollView, View, useWindowDimensions } from 'react-native';
import { Stack } from 'expo-router';
import { AppText, Button, Card, CheckboxField, InlineAlert, Logo, ProgressBar, Screen } from '@/components/common';
import { checklistSections, checklistText } from '@/features/public/checklistData';
import { PublicHeader } from '@/features/public/PublicHeader';
import { NextStep, StepPill, WhatsAppHelp } from '@/features/public/PublicSteps';
import { useDocumentTitle } from '@/lib/documentTitle';
import { makeStyles, useTheme } from '@/theme';

const STORAGE_KEY = 'pnp.checklist.v2'; // v2 = final PDF items (old ticks don't carry over)
const TOTAL = checklistSections.reduce((n, s) => n + s.items.length, 0);

// Light per-device memory on web only; any storage error just means ticks aren't remembered.
const load = (): Record<string, boolean> => {
  if (Platform.OS !== 'web') return {};
  try {
    return JSON.parse(globalThis.localStorage?.getItem(STORAGE_KEY) ?? '{}') as Record<string, boolean>;
  } catch {
    return {};
  }
};
const save = (ticks: Record<string, boolean>) => {
  if (Platform.OS !== 'web') return;
  try {
    globalThis.localStorage?.setItem(STORAGE_KEY, JSON.stringify(ticks));
  } catch {
    // ignore (private mode, storage full)
  }
};

export default function ChecklistScreen() {
  const theme = useTheme();
  const styles = useStyles();
  const wide = useWindowDimensions().width >= theme.sizes.breakpointWide;
  useDocumentTitle(checklistText.pageTitle);

  const [ticks, setTicks] = useState<Record<string, boolean>>(load);
  useEffect(() => save(ticks), [ticks]);
  const done = checklistSections.reduce((n, s) => n + s.items.filter((i) => ticks[i.id]).length, 0);

  return (
    <Screen style={styles.screen}>
      <Stack.Screen options={{ title: checklistText.pageTitle }} />
      <PublicHeader linkHome progress={done / TOTAL} />
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.column}>
          <View style={styles.hero}>
            <Logo size={theme.sizes.logoLg} />
            <AppText variant={wide ? 'display' : 'title'} align="center" accessibilityRole="header">
              {checklistText.heading}
            </AppText>
            <AppText variant="body" color="textMuted" align="center" style={styles.intro}>{checklistText.intro}</AppText>
            <StepPill n={3} />
          </View>

          {checklistSections.map((section) => (
            <Card key={section.id}>
              <View style={styles.section}>
                <AppText variant="subheading" accessibilityRole="header">{section.title}</AppText>
                {!!section.note && (
                  <AppText variant="body" color="textMuted" style={styles.note}>{section.note}</AppText>
                )}
                {section.items.map((item) => (
                  <CheckboxField
                    key={item.id}
                    label={item.text}
                    value={!!ticks[item.id]}
                    onChange={(v) => setTicks((t) => ({ ...t, [item.id]: v }))}
                  >
                    <AppText variant="body">{item.text}</AppText>
                    {!!item.hint && <AppText variant="caption">{item.hint}</AppText>}
                  </CheckboxField>
                ))}
              </View>
            </Card>
          ))}

          <View style={styles.progress} accessibilityLabel={`${done} of ${TOTAL} ticked`}>
            <ProgressBar value={done / TOTAL} tone="brand" />
            <AppText variant="caption" align="center">{`${done} of ${TOTAL} ticked`}</AppText>
            {done === TOTAL && <InlineAlert tone="success" message={checklistText.allDone} />}
            {done > 0 && (
              <Button title={checklistText.reset} variant="link" onPress={() => setTicks({})} style={styles.center} />
            )}
          </View>

          <NextStep after={3} />
          <WhatsAppHelp />

          <AppText variant="caption" align="center" style={styles.footer}>
            © {new Date().getFullYear()} Paws N&apos; Play Boarding
          </AppText>
        </View>
      </ScrollView>
    </Screen>
  );
}

const useStyles = makeStyles((t) => ({
  screen: { padding: t.spacing.none, gap: t.spacing.none },
  scroll: { flexGrow: 1, alignItems: 'center' },
  column: {
    width: '100%',
    maxWidth: t.sizes.contentMaxWidth,
    paddingHorizontal: t.spacing.lg,
    gap: t.spacing.lg,
  },
  hero: { alignItems: 'center', gap: t.spacing.md, paddingTop: t.spacing.xxl, paddingBottom: t.spacing.sm },
  intro: { maxWidth: t.sizes.contentMaxWidth * 0.7 },
  section: { gap: t.spacing.xs },
  note: { fontStyle: 'italic', marginBottom: t.spacing.xs },
  progress: { gap: t.spacing.sm },
  center: { alignSelf: 'center' },
  footer: { paddingTop: t.spacing.lg, paddingBottom: t.spacing.xxl },
}));
