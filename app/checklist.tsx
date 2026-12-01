// Public drop-off checklist (/checklist), step 3 before a stay. The dog parent enters who they are, ticks the list
// and sends it (POST /checklists, every line with its tick). Ticks are also kept in the browser on web, so a reload
// keeps them until it is sent. No RoleGate and no session check.
import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { Platform, ScrollView, View, useWindowDimensions } from 'react-native';
import { Stack } from 'expo-router';
import type { ChecklistLine } from '@/api/types';
import {
  AppText, Button, Card, CheckboxField, InlineAlert, Logo, ProgressBar, RequiredNote, Screen, TextInput,
} from '@/components/common';
import { ChecklistDone } from '@/features/checklists/ChecklistDone';
import { useSubmitChecklist } from '@/features/checklists/hooks';
import { submitErrorMessage, useLeaveWarning } from '@/features/knowYourDog/hooks';
import { FieldLabel } from '@/features/knowYourDog/KydFields';
import { checklistSections, checklistText } from '@/features/public/checklistData';
import { PublicHeader } from '@/features/public/PublicHeader';
import { NextStep, StepPill, WhatsAppHelp } from '@/features/public/PublicSteps';
import { useDocumentTitle } from '@/lib/documentTitle';
import { makeStyles, useTheme } from '@/theme';

const STORAGE_KEY = 'pnp.checklist.v2'; // v2 = final PDF items (old ticks don't carry over)
const TOTAL = checklistSections.reduce((n, s) => n + s.items.length, 0);
const PHONE = /^[0-9+\- ]{7,20}$/;

type Details = { parentName: string; dogName: string; phone: string };
type DetailKey = keyof Details;
const EMPTY: Details = { parentName: '', dogName: '', phone: '' };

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

const validate = (d: Details): Partial<Record<DetailKey, string>> => {
  const errors: Partial<Record<DetailKey, string>> = {};
  if (!d.parentName.trim()) errors.parentName = checklistText.nameError;
  if (!d.dogName.trim()) errors.dogName = checklistText.dogError;
  if (!PHONE.test(d.phone.trim())) errors.phone = checklistText.phoneError;
  return errors;
};

/** Every line on the page with its tick, so the team sees exactly what was (and wasn't) ticked. */
const linesOf = (ticks: Record<string, boolean>): ChecklistLine[] =>
  checklistSections.flatMap((section) =>
    section.items.map((item) => ({ id: item.id, section: section.title, text: item.text, checked: !!ticks[item.id] })),
  );

export default function ChecklistScreen() {
  const theme = useTheme();
  const styles = useStyles();
  const wide = useWindowDimensions().width >= theme.sizes.breakpointWide;
  useDocumentTitle(checklistText.pageTitle);

  const [ticks, setTicks] = useState<Record<string, boolean>>(load);
  const [details, setDetails] = useState<Details>(EMPTY);
  const [errors, setErrors] = useState<Partial<Record<DetailKey, string>>>({});
  const [website, setWebsite] = useState(''); // honeypot (web only); real people never see it
  const [formError, setFormError] = useState('');
  const [doneFor, setDoneFor] = useState<string | null>(null);
  const submit = useSubmitChecklist();

  useEffect(() => save(ticks), [ticks]);
  const done = checklistSections.reduce((n, s) => n + s.items.filter((i) => ticks[i.id]).length, 0);
  const touched = done > 0 || Object.values(details).some((v) => v.trim() !== '');
  useLeaveWarning(doneFor === null && touched);

  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const aboutY = useRef(0);

  const onText = (key: DetailKey, value: string) => {
    setDetails((d) => ({ ...d, [key]: value }));
    setErrors((e) => {
      if (!(key in e)) return e;
      const next = { ...e };
      delete next[key];
      return next;
    });
  };

  const onSubmit = () => {
    setFormError('');
    const found = validate(details);
    setErrors(found);
    if (Object.keys(found).length > 0) {
      scrollRef.current?.scrollTo({ y: Math.max(0, aboutY.current - theme.spacing.xl), animated: true });
      return;
    }
    if (done === 0) {
      setFormError(checklistText.noneTicked);
      return;
    }
    submit.mutate(
      {
        parentName: details.parentName.trim(),
        dogName: details.dogName.trim(),
        phone: details.phone.trim(),
        items: linesOf(ticks),
        website: Platform.OS === 'web' ? website : '',
      },
      {
        onSuccess: () => {
          setDoneFor(details.dogName.trim());
          setTicks({}); // sent: a reload starts with a clean list
          scrollRef.current?.scrollTo({ y: 0, animated: false });
        },
        onError: (e) => setFormError(submitErrorMessage(e)),
      },
    );
  };

  const startAgain = () => {
    setDetails(EMPTY);
    setErrors({});
    setWebsite('');
    setFormError('');
    setDoneFor(null);
    submit.reset();
    scrollRef.current?.scrollTo({ y: 0, animated: false });
  };

  const field = (key: DetailKey, label: string, opts: { phone?: boolean; hint?: string } = {}) => (
    <View style={wide && key !== 'phone' ? styles.half : styles.full}>
      <FieldLabel label={label} hint={opts.hint} required />
      <TextInput
        value={details[key]}
        onChangeText={(v) => onText(key, v)}
        error={errors[key]}
        maxLength={opts.phone ? 20 : key === 'dogName' ? 60 : 100}
        keyboardType={opts.phone ? 'phone-pad' : 'default'}
        autoComplete={opts.phone ? 'tel' : key === 'parentName' ? 'name' : 'off'}
        autoCapitalize={opts.phone ? 'none' : 'words'}
        accessibilityLabel={label}
        editable={!submit.isPending}
      />
    </View>
  );

  return (
    <Screen style={styles.screen} keyboardAware>
      <Stack.Screen options={{ title: checklistText.pageTitle }} />
      <PublicHeader linkHome progress={doneFor !== null ? 1 : done / TOTAL} />
      <ScrollView ref={scrollRef} contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        <View style={styles.column}>
          {doneFor !== null ? (
            <ChecklistDone dogName={doneFor} onAnother={startAgain} />
          ) : (
            <>
              <View style={styles.hero}>
                <Logo size={theme.sizes.logoLg} />
                <AppText variant={wide ? 'display' : 'title'} align="center" accessibilityRole="header">
                  {checklistText.heading}
                </AppText>
                <AppText variant="body" color="textMuted" align="center" style={styles.intro}>{checklistText.intro}</AppText>
                <StepPill n={3} />
              </View>

              {Platform.OS === 'web' && (
                // Honeypot for bots: off-screen, hidden from screen readers and skipped by Tab.
                <View style={styles.honeypot} aria-hidden importantForAccessibility="no-hide-descendants" pointerEvents="none">
                  <TextInput value={website} onChangeText={setWebsite} label="Leave this empty" autoComplete="off" focusable={false} />
                </View>
              )}

              <View
                onLayout={(e) => {
                  aboutY.current = e.nativeEvent.layout.y;
                }}
              >
                <Card>
                  <View style={styles.section}>
                    <AppText variant="subheading" accessibilityRole="header">{checklistText.aboutTitle}</AppText>
                    <RequiredNote />
                    <View style={styles.fields}>
                      {field('parentName', checklistText.parentName)}
                      {field('dogName', checklistText.dogName)}
                      {field('phone', checklistText.phone, { phone: true, hint: checklistText.phoneHint })}
                    </View>
                  </View>
                </Card>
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
                        disabled={submit.isPending}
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
                {done > 0 && done < TOTAL && (
                  <AppText variant="caption" color="textMuted" align="center">{checklistText.unticked(TOTAL - done)}</AppText>
                )}
                {done > 0 && !submit.isPending && (
                  <Button title={checklistText.reset} variant="link" onPress={() => setTicks({})} style={styles.center} />
                )}
              </View>

              <View style={styles.submit}>
                {Object.keys(errors).length > 0 && (
                  <AppText variant="label" color="danger" align="center">{checklistText.fixAbove}</AppText>
                )}
                {!!formError && <InlineAlert message={formError} />}
                <Button
                  title={submit.isPending ? checklistText.sending : checklistText.submit}
                  variant="secondary"
                  size="lg"
                  onPress={onSubmit}
                  loading={submit.isPending}
                  disabled={submit.isPending}
                  style={styles.submitButton}
                />
              </View>

              <NextStep after={3} />
            </>
          )}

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
  honeypot: {
    position: 'absolute',
    width: t.sizes.borderWidth,
    height: t.sizes.borderWidth,
    overflow: 'hidden',
    opacity: 0,
  },
  section: { gap: t.spacing.xs },
  fields: { flexDirection: 'row', flexWrap: 'wrap', gap: t.spacing.md, marginTop: t.spacing.sm },
  half: { flexBasis: '45%', flexGrow: 1, gap: t.spacing.xs },
  full: { width: '100%', gap: t.spacing.xs },
  note: { fontStyle: 'italic', marginBottom: t.spacing.xs },
  progress: { gap: t.spacing.sm },
  center: { alignSelf: 'center' },
  submit: { alignItems: 'center', gap: t.spacing.md, paddingTop: t.spacing.sm },
  submitButton: { alignSelf: 'center', minWidth: t.sizes.controlLg * 4 },
  footer: { paddingTop: t.spacing.lg, paddingBottom: t.spacing.xxl },
}));
