// Header action on a drop-off checklist. It is filled by the dog parent and read-only here:
// the team can only mark it reviewed (PATCH /checklists/:id { status: 'reviewed' }).
import { View } from 'react-native';
import type { Checklist } from '@/api/types';
import { AppText, Button, Icon } from '@/components/common';
import { showAlert } from '@/lib/dialog';
import { makeStyles, useTheme } from '@/theme';
import { useUpdateChecklist } from './hooks';

/** "Mark reviewed" button (forms.manage), or a "Reviewed" tick once done. Goes in the screen header. */
export function ChecklistReviewAction({ checklist, canManage }: { checklist: Checklist; canManage: boolean }) {
  const styles = useStyles();
  const theme = useTheme();
  const update = useUpdateChecklist(checklist.id);

  if (checklist.status === 'reviewed') {
    return (
      <View style={styles.done} accessibilityLabel="Reviewed">
        <Icon name="check-circle" color="success" size={theme.sizes.iconSm} />
        <AppText variant="bodyStrong" color="success">Reviewed</AppText>
      </View>
    );
  }
  if (!canManage) return null;

  return (
    <Button
      title="Mark reviewed"
      icon="check"
      size="sm"
      onPress={() => update.mutate('reviewed', { onError: (e) => showAlert('Could not mark as reviewed', e.message) })}
      loading={update.isPending}
      disabled={update.isPending}
    />
  );
}

const useStyles = makeStyles((t) => ({
  done: { flexDirection: 'row', alignItems: 'center', gap: t.spacing.xxs, paddingHorizontal: t.spacing.sm },
}));
