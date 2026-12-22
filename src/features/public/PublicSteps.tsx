// Building blocks for the "three steps before your stay" flow: step cards (/welcome), the "Next step" card shown
// after a step is done, the WhatsApp help line and the Instagram card from the waiver PDF.
import { View } from 'react-native';
import { router } from 'expo-router';
import { AppText, Button, Card, Icon } from '@/components/common';
import { openLink } from '@/features/questionnaires/contact';
import { makeStyles, useTheme } from '@/theme';
import { instagram, stepAfter, steps, welcomeText, whatsAppLink, type StepDef } from './steps';

/** One numbered step: what it is, how long it takes, and the button that opens it. */
export function StepCard({ step }: { step: StepDef }) {
  const theme = useTheme();
  const styles = useStyles();
  return (
    <Card>
      <View style={styles.stepRow}>
        <View style={styles.number} accessibilityLabel={`Step ${step.n}`}>
          <AppText variant="bodyStrong" color="onPrimary">{step.n}</AppText>
        </View>
        <View style={styles.stepBody}>
          <AppText variant="label" color="textSubtle">{`Step ${step.n}`}</AppText>
          <AppText variant="subheading" accessibilityRole="header">{step.title}</AppText>
          <AppText variant="body" color="textMuted">{step.text}</AppText>
          <View style={styles.time}>
            <Icon name="clock-outline" color="textSubtle" size={theme.sizes.iconSm} />
            <AppText variant="caption">{step.time}</AppText>
          </View>
          <Button
            title={step.button}
            icon={step.icon}
            variant={step.n === 1 ? 'secondary' : 'outline'}
            onPress={() => router.push(step.href)}
            style={styles.stepButton}
          />
        </View>
      </View>
    </Card>
  );
}

/** "Step 1 of 3 · About 5 minutes" pill for the top of each step's page. */
export function StepPill({ n }: { n: StepDef['n'] }) {
  const styles = useStyles();
  const step = steps.find((s) => s.n === n);
  return (
    <View style={styles.pill}>
      <AppText variant="label" color="primaryText">{`Step ${n} of ${steps.length}${step ? ` · ${step.time}` : ''}`}</AppText>
    </View>
  );
}

/** Shown when step `n` is done: the next step's card (if any) and a link back to all steps. */
export function NextStep({ after }: { after: StepDef['n'] }) {
  const styles = useStyles();
  const next = stepAfter(after);
  return (
    <View style={styles.next}>
      {next && (
        <>
          <AppText variant="label" color="textSubtle" align="center">{welcomeText.nextStep}</AppText>
          <StepCard step={next} />
        </>
      )}
      <Button title={welcomeText.allSteps} variant="link" onPress={() => router.push('/welcome')} style={styles.center} />
    </View>
  );
}

/** "Stuck on anything? Message us on WhatsApp and we'll help." - a link when a business number is configured. */
export function WhatsAppHelp() {
  const theme = useTheme();
  const styles = useStyles();
  const [before, after] = welcomeText.footer.split(welcomeText.footerLink);
  return (
    <View style={styles.help}>
      <Icon name="whatsapp" color="success" size={theme.sizes.iconSm} />
      {whatsAppLink ? (
        <AppText variant="body" color="textMuted" align="center">
          {before}
          <AppText variant="bodyStrong" color="primaryText" accessibilityRole="link" onPress={() => void openLink(whatsAppLink)}>
            {welcomeText.footerLink}
          </AppText>
          {after}
        </AppText>
      ) : (
        <AppText variant="body" color="textMuted" align="center">{welcomeText.footer}</AppText>
      )}
    </View>
  );
}

/** "Ready for their close-up?" - Instagram card from the end of the waiver PDF. */
export function InstagramCard() {
  const theme = useTheme();
  const styles = useStyles();
  return (
    <View style={styles.insta}>
      <View style={styles.instaIcon}>
        <Icon name="instagram" color="primary" size={theme.sizes.iconLg} />
      </View>
      <View style={styles.stepBody}>
        <AppText variant="subheading" accessibilityRole="header">{instagram.title}</AppText>
        <AppText variant="body" color="textMuted">{instagram.text}</AppText>
        <Button
          title={instagram.button}
          icon="arrow-right"
          variant="secondary"
          size="sm"
          onPress={() => void openLink(instagram.url)}
          style={styles.stepButton}
        />
      </View>
    </View>
  );
}

const useStyles = makeStyles((t) => ({
  stepRow: { flexDirection: 'row', gap: t.spacing.md, alignItems: 'flex-start' },
  number: {
    width: t.sizes.controlSm,
    height: t.sizes.controlSm,
    borderRadius: t.radius.pill,
    backgroundColor: t.colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepBody: { flex: 1, gap: t.spacing.xs },
  time: { flexDirection: 'row', alignItems: 'center', gap: t.spacing.xxs },
  stepButton: { alignSelf: 'flex-start', marginTop: t.spacing.sm },
  pill: {
    backgroundColor: t.colors.primarySoft,
    borderRadius: t.radius.pill,
    paddingHorizontal: t.spacing.md,
    paddingVertical: t.spacing.xs,
  },
  next: { alignSelf: 'stretch', gap: t.spacing.sm },
  center: { alignSelf: 'center' },
  help: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: t.spacing.xs, flexWrap: 'wrap' },
  insta: {
    flexDirection: 'row',
    gap: t.spacing.md,
    padding: t.spacing.lg,
    borderRadius: t.radius.lg,
    backgroundColor: t.colors.primarySoft,
    alignItems: 'flex-start',
  },
  instaIcon: {
    width: t.sizes.controlLg,
    height: t.sizes.controlLg,
    borderRadius: t.radius.lg,
    backgroundColor: t.colors.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
}));
