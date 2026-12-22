// Public intro page (/welcome): the three steps before a dog's stay - sign the waiver, fill the Know Your Dog
// questionnaire, check the drop-off list. No RoleGate and no session check (same as /know-your-dog and /waiver).
import { ScrollView, View, useWindowDimensions } from 'react-native';
import { Stack } from 'expo-router';
import { AppText, Logo, Screen } from '@/components/common';
import { PublicHeader } from '@/features/public/PublicHeader';
import { StepCard, WhatsAppHelp } from '@/features/public/PublicSteps';
import { steps, welcomeText } from '@/features/public/steps';
import { useDocumentTitle } from '@/lib/documentTitle';
import { makeStyles, useTheme } from '@/theme';

export default function WelcomeScreen() {
  const theme = useTheme();
  const styles = useStyles();
  const wide = useWindowDimensions().width >= theme.sizes.breakpointWide;
  useDocumentTitle(welcomeText.pageTitle);

  return (
    <Screen style={styles.screen}>
      <Stack.Screen options={{ title: welcomeText.pageTitle }} />
      <PublicHeader linkHome />
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.column}>
          <View style={styles.hero}>
            <Logo size={theme.sizes.logoLg} />
            <AppText variant={wide ? 'display' : 'title'} align="center" accessibilityRole="header">
              {welcomeText.heading}
            </AppText>
            <AppText variant="body" color="textMuted" align="center" style={styles.subline}>
              {welcomeText.subline}
            </AppText>
          </View>

          <View style={styles.steps} accessibilityRole="list">
            {steps.map((step) => (
              <StepCard key={step.n} step={step} />
            ))}
          </View>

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
  subline: { maxWidth: t.sizes.contentMaxWidth * 0.7 },
  steps: { gap: t.spacing.md },
  footer: { paddingTop: t.spacing.lg, paddingBottom: t.spacing.xxl },
}));
