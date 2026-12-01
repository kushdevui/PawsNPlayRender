// One stay for the dog parent: dates, status, price, payments (view only). A request can be cancelled while
// it is still waiting for the team; anything else is changed by contacting the team.
import { View } from 'react-native';
import { Stack, router, useLocalSearchParams } from 'expo-router';
import { AppText, Badge, Button, Card, InfoRow, InlineAlert, Screen, StateView } from '@/components/common';
import { bookingStatusLabel, bookingStatusTone } from '@/features/bookings/status';
import { useCancelRequest, useMyBooking } from '@/features/customer/hooks';
import { PaymentCard } from '@/features/payments/PaymentCard';
import { showAlert } from '@/lib/dialog';
import { makeStyles } from '@/theme';
import { formatDateTime } from '@/utils/date';
import { formatPrice, plural } from '@/utils/format';

const STATUS_NOTE: Partial<Record<string, string>> = {
  pending: 'Waiting for the team to confirm. We will confirm or call you soon.',
  confirmed: 'Confirmed. See you at drop-off!',
  checked_in: 'Your dog is staying with us.',
  cancelled: 'This stay was cancelled.',
};

export default function MyStay() {
  const styles = useStyles();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data: b, isLoading, error, refetch } = useMyBooking(id);
  const cancel = useCancelRequest(id);

  if (isLoading || error || !b) {
    return (
      <Screen>
        <StateView loading={isLoading} error={error} onRetry={refetch} />
      </Screen>
    );
  }

  const confirmCancel = () =>
    showAlert('Cancel this request?', `Your request for ${b.dog?.name ?? 'your dog'} will be cancelled.`, [
      { text: 'Keep request', style: 'cancel' },
      { text: 'Cancel request', style: 'destructive', onPress: () => cancel.mutate() },
    ]);

  const note = STATUS_NOTE[b.status];

  return (
    <Screen scroll edges={['bottom']}>
      <Stack.Screen options={{ title: b.dog?.name ?? 'Stay' }} />
      <Card>
        <View style={styles.between}>
          <AppText variant="heading" style={styles.flex}>{b.dog?.name}</AppText>
          <Badge label={bookingStatusLabel[b.status]} tone={bookingStatusTone[b.status]} />
        </View>
        {!!note && <AppText variant="caption" style={styles.note}>{note}</AppText>}
        <InfoRow icon="login" label="Check-in" value={formatDateTime(b.checkIn)} />
        <InfoRow icon="logout" label="Check-out" value={formatDateTime(b.checkOut)} />
        <InfoRow
          icon="weather-night"
          label="Stay"
          value={`${plural(b.nights, 'night')} × ${formatPrice(b.pricePerNight, b.currency)} = ${formatPrice(b.totalAmount, b.currency)}`}
        />
        {!!b.notes && <InfoRow icon="note-text-outline" label="Notes" value={b.notes} />}
      </Card>

      <PaymentCard booking={b} readOnly />

      {!!cancel.error && <InlineAlert message={cancel.error.message} />}
      {b.status === 'pending' && (
        <Button title="Cancel request" variant="danger" fullWidth onPress={confirmCancel} loading={cancel.isPending} />
      )}
      {b.dog && (
        <Button title={`About ${b.dog.name}`} icon="paw" variant="outline" fullWidth onPress={() => router.push({ pathname: '/user/dog/[id]', params: { id: b.dogId } })} />
      )}
    </Screen>
  );
}

const useStyles = makeStyles((t) => ({
  between: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: t.spacing.sm },
  flex: { flex: 1 },
  note: { marginTop: t.spacing.xs, marginBottom: t.spacing.sm },
}));
