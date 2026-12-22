// One drop-off checklist, read-only: who sent it and every line, ticked or not, grouped by section.
// Everything comes from one call (GET /checklists/:id); the only action is Mark reviewed (header).
import { useMemo } from 'react';
import { RefreshControl, ScrollView, View } from 'react-native';
import { Stack, useLocalSearchParams } from 'expo-router';
import { usePermission } from '@/auth/permissions';
import type { ChecklistLine } from '@/api/types';
import { AppText, Badge, Card, Icon, InlineAlert, Screen, StateView } from '@/components/common';
import { ChecklistReviewAction } from '@/features/checklists/ChecklistReviewAction';
import { useChecklist } from '@/features/checklists/hooks';
import { checklistStatusLabel, checklistStatusTone } from '@/features/checklists/status';
import { PhoneLinks } from '@/features/questionnaires/AnswerSections';
import { makeStyles, useTheme } from '@/theme';
import { formatDateTime } from '@/utils/date';
import { plural } from '@/utils/format';

/** Lines grouped by section, in the order they were sent. */
const bySection = (items: ChecklistLine[]) => {
  const groups: Array<{ title: string; lines: ChecklistLine[] }> = [];
  for (const line of items) {
    const last = groups[groups.length - 1];
    if (last && last.title === line.section) last.lines.push(line);
    else groups.push({ title: line.section, lines: [line] });
  }
  return groups;
};

export default function ChecklistDetail() {
  const styles = useStyles();
  const theme = useTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const can = usePermission();
  const { data: c, isLoading, error, refetch, isRefetching } = useChecklist(id);
  const groups = useMemo(() => bySection(c?.items ?? []), [c]);

  if (isLoading || error || !c) {
    return (
      <Screen>
        <StateView loading={isLoading} error={error} onRetry={refetch} />
      </Screen>
    );
  }

  const missing = c.totalCount - c.checkedCount;

  return (
    <Screen edges={['bottom']} style={styles.noPad}>
      <Stack.Screen
        options={{ title: c.dogName, headerRight: () => <ChecklistReviewAction checklist={c} canManage={can('forms.manage')} /> }}
      />
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={() => void refetch()} />}
        showsVerticalScrollIndicator={false}
      >
        <Card>
          <View style={styles.between}>
            <AppText variant="heading" style={styles.flex}>{c.dogName}</AppText>
            <Badge label={checklistStatusLabel[c.status]} tone={checklistStatusTone[c.status]} />
          </View>
          <AppText variant="caption">
            {[
              c.createdAt && `Sent ${formatDateTime(c.createdAt)}`,
              c.reviewedAt &&
                c.status === 'reviewed' &&
                `Reviewed${c.reviewedByName ? ` by ${c.reviewedByName}` : ''} ${formatDateTime(c.reviewedAt)}`,
            ]
              .filter(Boolean)
              .join(' · ')}
          </AppText>
          <View style={styles.owner}>
            <AppText variant="label" color="textMuted">DOG PARENT</AppText>
            <AppText variant="bodyStrong">{[c.parentName, c.phone].filter(Boolean).join(' · ')}</AppText>
            {!!c.phone && <PhoneLinks phone={c.phone} />}
          </View>
        </Card>

        {missing > 0 ? (
          <InlineAlert tone="warning" message={`${plural(missing, 'item')} not ticked - check at drop-off.`} />
        ) : (
          <InlineAlert tone="success" message="Every item was ticked." />
        )}

        {groups.map((g) => (
          <Card key={g.title}>
            <AppText variant="label" color="textMuted">{g.title.toUpperCase()}</AppText>
            <View style={styles.lines}>
              {g.lines.map((line) => (
                <View
                  key={line.id}
                  style={styles.line}
                  accessibilityLabel={`${line.text}: ${line.checked ? 'ticked' : 'not ticked'}`}
                >
                  <Icon
                    name={line.checked ? 'checkbox-marked' : 'checkbox-blank-outline'}
                    color={line.checked ? 'success' : 'danger'}
                    size={theme.sizes.iconLg}
                  />
                  <AppText variant="body" color={line.checked ? 'text' : 'textMuted'} style={styles.flex}>
                    {line.text}
                  </AppText>
                </View>
              ))}
            </View>
          </Card>
        ))}
      </ScrollView>
    </Screen>
  );
}

const useStyles = makeStyles((t) => ({
  noPad: { padding: 0 },
  content: { padding: t.spacing.xl, gap: t.spacing.md, paddingBottom: t.spacing.xxxl },
  between: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: t.spacing.sm },
  flex: { flex: 1 },
  owner: { gap: t.spacing.xxs, marginTop: t.spacing.sm },
  lines: { gap: t.spacing.sm, marginTop: t.spacing.sm },
  line: { flexDirection: 'row', alignItems: 'flex-start', gap: t.spacing.sm },
}));
