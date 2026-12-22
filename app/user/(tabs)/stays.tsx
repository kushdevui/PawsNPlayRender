// The dog parent's stays: upcoming (requested, confirmed, checked in) and past (checked out, cancelled).
import { useState } from 'react';
import { FlatList, View } from 'react-native';
import { router } from 'expo-router';
import { AppText, Chip, Fab, Screen, StateView } from '@/components/common';
import { BookingCard } from '@/features/bookings/BookingCard';
import { useMyBookings } from '@/features/customer/hooks';
import { makeStyles } from '@/theme';
import { plural } from '@/utils/format';

export default function MyStays() {
  const styles = useStyles();
  const [scope, setScope] = useState<'upcoming' | 'past'>('upcoming');
  const { data, isLoading, error, refetch, isRefetching } = useMyBookings(scope);
  const stays = data?.data ?? [];

  return (
    <Screen style={styles.screen}>
      <View style={styles.header}>
        <AppText variant="heading">My stays</AppText>
        <View style={styles.chips}>
          <Chip label="Upcoming" selected={scope === 'upcoming'} onPress={() => setScope('upcoming')} />
          <Chip label="Past" selected={scope === 'past'} onPress={() => setScope('past')} />
        </View>
        {!isLoading && !error && stays.length > 0 && <AppText variant="caption">{plural(stays.length, 'stay')}</AppText>}
      </View>

      {isLoading || error || stays.length === 0 ? (
        <StateView
          loading={isLoading}
          error={error}
          empty={!stays.length}
          emptyText={scope === 'upcoming' ? 'No upcoming stays. Tap Book a stay to request one.' : 'No past stays yet.'}
          onRetry={refetch}
        />
      ) : (
        <FlatList
          data={stays}
          keyExtractor={(b) => b.id}
          onRefresh={refetch}
          refreshing={isRefetching}
          contentContainerStyle={styles.list}
          renderItem={({ item }) => <BookingCard booking={item} onPress={() => router.push({ pathname: '/user/booking/[id]', params: { id: item.id } })} />}
        />
      )}

      <Fab label="Book a stay" onPress={() => router.push('/user/book')} />
    </Screen>
  );
}

const useStyles = makeStyles((t) => ({
  screen: { paddingHorizontal: 0, paddingBottom: 0 },
  header: { paddingHorizontal: t.spacing.xl, gap: t.spacing.sm },
  chips: { flexDirection: 'row', gap: t.spacing.sm },
  list: { gap: t.spacing.md, paddingHorizontal: t.spacing.xl, paddingTop: t.spacing.sm, paddingBottom: 96 },
}));
