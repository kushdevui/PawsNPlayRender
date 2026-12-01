import { View } from 'react-native';
import type { ChecklistListItem } from '@/api/types';
import { AppText, Avatar, Badge, Card, Icon } from '@/components/common';
import { makeStyles, useTheme } from '@/theme';
import { formatDateTime } from '@/utils/date';
import { checklistStatusLabel, checklistStatusTone } from './status';

/** One drop-off checklist in the admin list. */
export function ChecklistCard({ item, onPress }: { item: ChecklistListItem; onPress?: () => void }) {
  const theme = useTheme();
  const styles = useStyles();
  const ticked = `${item.checkedCount} of ${item.totalCount} ticked`;
  return (
    <Card onPress={onPress} accessibilityLabel={`${item.dogName}, ${item.parentName}, ${ticked}, ${checklistStatusLabel[item.status]}`}>
      <View style={styles.row}>
        <Avatar name={item.dogName} size={44} />
        <View style={styles.body}>
          <View style={styles.titleRow}>
            <AppText variant="subheading" numberOfLines={1} style={styles.shrink}>{item.dogName}</AppText>
            <Badge label={checklistStatusLabel[item.status]} tone={checklistStatusTone[item.status]} />
          </View>
          <AppText variant="caption" numberOfLines={1}>{[item.parentName, item.phone].filter(Boolean).join(' · ')}</AppText>
          <View style={styles.metaRow}>
            <AppText variant="caption" style={styles.shrink} numberOfLines={1}>
              {item.createdAt ? `Sent ${formatDateTime(item.createdAt)}` : ''}
            </AppText>
            <View style={styles.count}>
              <Icon name="checkbox-marked-outline" size={theme.sizes.iconSm} color="textMuted" />
              <AppText variant="caption">{`${item.checkedCount}/${item.totalCount}`}</AppText>
            </View>
          </View>
        </View>
      </View>
    </Card>
  );
}

const useStyles = makeStyles((t) => ({
  row: { flexDirection: 'row', gap: t.spacing.md, alignItems: 'flex-start' },
  body: { flex: 1, gap: t.spacing.xxs },
  titleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: t.spacing.sm },
  shrink: { flexShrink: 1 },
  metaRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: t.spacing.sm, marginTop: t.spacing.xxs },
  count: { flexDirection: 'row', alignItems: 'center', gap: t.spacing.xxs },
}));
