// Thank-you view after the drop-off checklist is sent (step 3, the last step).
import { View } from 'react-native';
import { AppText, Button, Icon } from '@/components/common';
import { checklistText } from '@/features/public/checklistData';
import { NextStep } from '@/features/public/PublicSteps';
import { makeStyles, useTheme } from '@/theme';

export function ChecklistDone({ dogName, onAnother }: { dogName: string; onAnother: () => void }) {
  const theme = useTheme();
  const styles = useStyles();
  return (
    <View style={styles.done} accessibilityRole="summary" accessibilityLiveRegion="polite">
      <View style={styles.tick}>
        <Icon name="check-bold" color="success" size={theme.sizes.iconLg * 1.5} />
      </View>
      <AppText variant="title" align="center" accessibilityRole="header">{checklistText.doneTitle}</AppText>
      <AppText variant="body" color="textMuted" align="center" style={styles.intro}>{checklistText.doneText(dogName)}</AppText>
      <View style={styles.actions}>
        <Button title={checklistText.another} variant="outline" onPress={onAnother} icon="paw" />
      </View>
      <NextStep after={3} />
    </View>
  );
}

const useStyles = makeStyles((t) => ({
  intro: { maxWidth: t.sizes.contentMaxWidth * 0.7 },
  done: { alignItems: 'center', gap: t.spacing.md, paddingTop: t.spacing.xxxl, paddingBottom: t.spacing.xxxl },
  tick: {
    width: t.sizes.controlLg + t.spacing.lg,
    height: t.sizes.controlLg + t.spacing.lg,
    borderRadius: t.radius.pill,
    backgroundColor: t.colors.successSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actions: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: t.spacing.sm, marginTop: t.spacing.sm },
}));
