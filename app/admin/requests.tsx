// Stay requests from dog parents (status pending, any dates), soonest first. Confirm or decline on the card,
// or tap for the full booking.
import { FlatList, View } from 'react-native';
import { router } from 'expo-router';
import { AppText, Screen, StateView } from '@/components/common';
import { usePermission } from '@/auth/permissions';
import { RequestCard } from '@/features/bookings/RequestCard';
import { useBookings } from '@/features/bookings/hooks';
import { makeStyles } from '@/theme';
import { plural } from '@/utils/format';

export default function AdminRequests() {
  const styles = useStyles();
  const can = usePermission();
  const { data, isLoading, error, refetch, isRefetching } = useBookings({ status: 'pending' });
  const requests = data?.data ?? [];

  return (
    <Screen style={styles.screen} edges={['bottom']}>
      <View style={styles.header}>
        {!isLoading && !error && (
          <AppText variant="caption">{`${plural(requests.length, 'request')} · requests don't hold a spot until you confirm them`}</AppText>
        )}
      </View>
      {isLoading || error || requests.length === 0 ? (
        <StateView loading={isLoading} error={error} empty={!requests.length} emptyText="No requests waiting. You are all caught up." onRetry={refetch} />
      ) : (
        <FlatList
          data={requests}
          keyExtractor={(b) => b.id}
          onRefresh={refetch}
          refreshing={isRefetching}
          contentContainerStyle={styles.list}
          renderItem={({ item }) => (
            <RequestCard
              booking={item}
              canManage={can('bookings.manage')}
              onOpen={() => router.push({ pathname: '/admin/booking/[id]', params: { id: item.id } })}
            />
          )}
        />
      )}
    </Screen>
  );
}

const useStyles = makeStyles((t) => ({
  screen: { paddingHorizontal: 0, paddingBottom: 0 },
  header: { paddingHorizontal: t.spacing.xl, gap: t.spacing.sm },
  list: { gap: t.spacing.lg, paddingHorizontal: t.spacing.xl, paddingTop: t.spacing.sm, paddingBottom: t.spacing.xxxl },
}));
