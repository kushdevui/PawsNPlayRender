// Drop-off checklists sent by dog parents (step 3): search, status filter, tap for every line.
import { useState } from 'react';
import { FlatList, ScrollView, View } from 'react-native';
import { router } from 'expo-router';
import { AppText, Chip, Screen, SearchBar, StateView } from '@/components/common';
import { ChecklistCard } from '@/features/checklists/ChecklistCard';
import { useChecklists } from '@/features/checklists/hooks';
import { CHECKLIST_STATUS_FILTERS, type ChecklistStatusFilter } from '@/features/checklists/status';
import { makeStyles } from '@/theme';
import { plural } from '@/utils/format';

const EMPTY_TEXT: Record<ChecklistStatusFilter, string> = {
  new: 'No new checklists. You are all caught up.',
  reviewed: 'No reviewed checklists.',
  all: 'No checklists yet. Dog parents send them from the drop-off checklist page.',
};

export default function AdminChecklists() {
  const styles = useStyles();
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<ChecklistStatusFilter>('new');
  const { data, isLoading, error, refetch, isRefetching } = useChecklists({
    search: search.trim() || undefined,
    status: status === 'all' ? undefined : status,
  });
  const items = data?.data ?? [];
  const total = data?.meta.total ?? items.length;

  return (
    <Screen style={styles.screen} edges={['bottom']}>
      <View style={styles.header}>
        <SearchBar value={search} onChangeText={setSearch} placeholder="Search dog, parent or phone" />
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
          {CHECKLIST_STATUS_FILTERS.map((f) => (
            <Chip key={f.value} label={f.label} selected={status === f.value} onPress={() => setStatus(f.value)} />
          ))}
        </ScrollView>
        {!isLoading && !error && <AppText variant="caption">{plural(total, 'checklist')}</AppText>}
      </View>

      {isLoading || error || items.length === 0 ? (
        <StateView
          loading={isLoading}
          error={error}
          empty={!items.length}
          emptyText={search ? 'No checklists match your search.' : EMPTY_TEXT[status]}
          onRetry={refetch}
        />
      ) : (
        <FlatList
          data={items}
          keyExtractor={(c) => c.id}
          onRefresh={refetch}
          refreshing={isRefetching}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={styles.list}
          renderItem={({ item }) => (
            <ChecklistCard item={item} onPress={() => router.push({ pathname: '/admin/checklists/[id]', params: { id: item.id } })} />
          )}
        />
      )}
    </Screen>
  );
}

const useStyles = makeStyles((t) => ({
  screen: { paddingHorizontal: 0, paddingBottom: 0 },
  header: { paddingHorizontal: t.spacing.xl, gap: t.spacing.sm },
  chips: { gap: t.spacing.sm, paddingVertical: t.spacing.xs },
  list: { gap: t.spacing.md, paddingHorizontal: t.spacing.xl, paddingTop: t.spacing.sm, paddingBottom: t.spacing.xxxl },
}));
