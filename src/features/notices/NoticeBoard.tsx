// Notice board on the dog parent's Home: notices the team posts (timings, reminders, daily updates). Pinned first.
import type { ReactNode } from 'react';
import { View } from 'react-native';
import type { Notice } from '@/api/types';
import { AppText, Card, Icon } from '@/components/common';
import { makeStyles, useTheme } from '@/theme';
import { formatDate } from '@/utils/date';
import { useNotices } from './hooks';

export function NoticeCard({ notice, footer }: { notice: Notice; footer?: ReactNode }) {
  const styles = useStyles();
  const theme = useTheme();
  return (
    <Card style={notice.pinned ? styles.pinned : undefined}>
      <View style={styles.titleRow}>
        <Icon name={notice.pinned ? 'pin' : 'bullhorn-outline'} size={theme.sizes.iconSm} color={notice.pinned ? 'primary' : 'textMuted'} />
        <AppText variant="subheading" style={styles.flex}>{notice.title}</AppText>
      </View>
      <AppText variant="body" style={styles.message}>{notice.message}</AppText>
      <AppText variant="caption">{notice.createdAt ? `Posted ${formatDate(notice.createdAt)}` : ''}</AppText>
      {footer}
    </Card>
  );
}

/** Current notices for dog parents. Renders nothing when there are none (or while loading). */
export function NoticeBoard() {
  const styles = useStyles();
  const { data } = useNotices();
  const notices = data?.data ?? [];
  if (notices.length === 0) return null;
  return (
    <View style={styles.board} accessibilityRole="summary" accessibilityLabel="Notice board">
      <AppText variant="label" color="textMuted">NOTICE BOARD</AppText>
      {notices.map((n) => (
        <NoticeCard key={n.id} notice={n} />
      ))}
    </View>
  );
}

const useStyles = makeStyles((t) => ({
  board: { gap: t.spacing.sm },
  pinned: { borderColor: t.colors.primary, borderWidth: 1.5 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: t.spacing.xs },
  flex: { flex: 1 },
  message: { marginTop: t.spacing.xs, marginBottom: t.spacing.xs },
}));
