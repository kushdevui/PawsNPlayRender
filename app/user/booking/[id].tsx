// One stay for the dog parent: dates, status, price, payments (view only). A waiting request can be withdrawn any
// time; a confirmed stay can be cancelled until 24 hours before check-in (then the button is disabled and says why).
import { useState } from 'react';
import { View } from 'react-native';
import { Stack, router, useLocalSearchParams } from 'expo-router';
import { AppText, Badge, Button, Card, InfoRow, InlineAlert, Screen, StateView } from '@/components/common';
import { bookingStatusLabel, bookingStatusTone } from '@/features/bookings/status';
import { CANCEL_NOTICE_HOURS, useCancelMyBooking, useMyBooking } from '@/features/customer/hooks';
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
  const cancel = useCancelMyBooking(id);
  const [openedAt] = useState(() => Date.now()); // read once, so drawing the screen doesn't read the clock

  if (isLoading || error || !b) {
    return (
      <Screen>
        <StateView loading={isLoading} error={error} onRetry={refetch} />
      </Screen>
    );
  }

  const isRequest = b.status === 'pending';
  const cancellable = isRequest || b.status === 'confirmed';
  const insideNotice = b.status === 'confirmed' && new Date(b.checkIn).getTime() - openedAt < CANCEL_NOTICE_HOURS * 3_600_000;
  const paid = b.amountPaid > 0;

  const confirmCancel = () =>
    showAlert(
      isRequest ? 'Cancel this request?' : 'Cancel this stay?',
      isRequest
        ? `Your request for ${b.dog?.name ?? 'your dog'} will be withdrawn.`
        : `${b.dog?.name ?? 'Your dog'}'s stay on ${formatDateTime(b.checkIn)} will be cancelled.${paid ? ' The team will contact you about the amount already paid.' : ''}`,
      [
        { text: isRequest ? 'Keep request' : 'Keep stay', style: 'cancel' },
        { text: isRequest ? 'Cancel request' : 'Cancel stay', style: 'destructive', onPress: () => cancel.mutate() },
      ],
    );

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
      {cancellable && (
        <View style={styles.cancel}>
          <Button
            title={isRequest ? 'Cancel request' : 'Cancel stay'}
            variant="danger"
            fullWidth
            onPress={confirmCancel}
            loading={cancel.isPending}
            disabled={insideNotice || cancel.isPending}
          />
          <AppText variant="caption" align="center">
            {insideNotice
              ? `You can't cancel within ${CANCEL_NOTICE_HOURS} hours of check-in. Please call us if your plans have changed.`
              : isRequest
                ? 'You can withdraw a request at any time.'
                : `You can cancel until ${CANCEL_NOTICE_HOURS} hours before check-in.`}
          </AppText>
        </View>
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
  cancel: { gap: t.spacing.xs },
}));
