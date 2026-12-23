// Dog parent's home: greeting, notice board, quick actions, next stay, requests waiting for the team, money due,
// and the availability calendar (tap a day to start a booking from it).
import { RefreshControl, ScrollView, View } from 'react-native';
import { router } from 'expo-router';
import { useSession } from '@/auth/session';
import { AppText, Button, Card, InlineAlert, Screen, SectionHeader, StateView } from '@/components/common';
import { BookingCard } from '@/features/bookings/BookingCard';
import { AvailabilityCalendar } from '@/features/customer/AvailabilityCalendar';
import { useMyBookings, useMyDogs } from '@/features/customer/hooks';
import { greeting } from '@/features/customer/owner';
import { NoticeBoard } from '@/features/notices/NoticeBoard';
import { useNotices } from '@/features/notices/hooks';
import { makeStyles } from '@/theme';
import { formatPrice } from '@/utils/format';

export default function UserHome() {
  const styles = useStyles();
  const user = useSession((s) => s.user);
  const dogs = useMyDogs();
  const notices = useNotices();
  const upcoming = useMyBookings('upcoming');
  const stays = upcoming.data?.data ?? [];
  const requests = stays.filter((b) => b.status === 'pending');
  const next = stays.find((b) => b.status === 'checked_in') ?? stays.find((b) => b.status === 'confirmed');
  const due = stays.filter((b) => b.status !== 'pending').reduce((sum, b) => sum + Math.max(0, b.balanceDue), 0);
  const currency = stays[0]?.currency ?? 'INR';
  const firstName = user?.name.split(' ')[0] ?? '';
  const open = (id: string) => router.push({ pathname: '/user/booking/[id]', params: { id } });

  return (
    <Screen style={styles.screen}>
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={upcoming.isRefetching || dogs.isRefetching || notices.isRefetching}
            onRefresh={() => {
              void upcoming.refetch();
              void dogs.refetch();
              void notices.refetch();
            }}
          />
        }
      >
        <View>
          <AppText variant="title">{`${greeting()}${firstName ? `, ${firstName}` : ''}`}</AppText>
          <AppText variant="caption">Paws N&apos; Play Boarding</AppText>
        </View>

        {!user?.phone && (
          <InlineAlert tone="warning" message="Add your phone number in Profile so we can reach you and find dogs you have already stayed with us." />
        )}

        <NoticeBoard />

        <View style={styles.actions}>
          <Button title="Book a stay" icon="calendar-plus" onPress={() => router.push('/user/book')} size="sm" style={styles.flex} fullWidth />
          <Button title="Add dog" icon="paw" variant="outline" onPress={() => router.push('/user/dog/new')} size="sm" style={styles.flex} fullWidth />
        </View>

        {upcoming.isLoading ? (
          <StateView loading />
        ) : upcoming.error ? (
          <StateView error={upcoming.error} onRetry={upcoming.refetch} />
        ) : (
          <>
            {due > 0 && (
              <Card onPress={() => router.push('/user/stays')}>
                <AppText variant="label" color="textMuted">BALANCE DUE</AppText>
                <AppText variant="heading">{formatPrice(due, currency)}</AppText>
                <AppText variant="caption">For your upcoming stays · tap to see details</AppText>
              </Card>
            )}

            <SectionHeader title={next?.status === 'checked_in' ? 'Staying with us now' : 'Next stay'} />
            {next ? (
              <BookingCard booking={next} onPress={() => open(next.id)} />
            ) : (
              <AppText variant="caption">No confirmed stays coming up.</AppText>
            )}

            {requests.length > 0 && (
              <>
                <SectionHeader title="Waiting for confirmation" count={requests.length} />
                {requests.map((b) => (
                  <BookingCard key={b.id} booking={b} onPress={() => open(b.id)} />
                ))}
              </>
            )}
          </>
        )}

        <SectionHeader title="Check dates" />
        <AppText variant="caption">Tap a day to start booking from it.</AppText>
        <AvailabilityCalendar
          value={{ checkIn: null, checkOut: null }}
          onChange={(r) => {
            if (r.checkIn) router.push({ pathname: '/user/book', params: { checkIn: r.checkIn } });
          }}
        />

        {!dogs.isLoading && (dogs.data?.data.length ?? 0) === 0 && (
          <Card>
            <AppText variant="subheading">Add your dog</AppText>
            <AppText variant="caption">Tell us about your dog once and use it for every stay.</AppText>
            <Button title="Add your dog" icon="paw" size="sm" onPress={() => router.push('/user/dog/new')} style={styles.gapTop} />
          </Card>
        )}
      </ScrollView>
    </Screen>
  );
}

const useStyles = makeStyles((t) => ({
  screen: { paddingHorizontal: 0, paddingBottom: 0 },
  content: { paddingHorizontal: t.spacing.xl, gap: t.spacing.md, paddingBottom: t.spacing.xxxl },
  actions: { flexDirection: 'row', gap: t.spacing.sm },
  flex: { flex: 1 },
  gapTop: { marginTop: t.spacing.sm },
}));
