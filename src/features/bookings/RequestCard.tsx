// A dog parent's stay request with Confirm / Decline right on the card (admin). Confirming checks space on the
// server (closed dates and special capacity included); the reason is shown if it can't be confirmed.
import { useState } from 'react';
import { View } from 'react-native';
import type { Booking } from '@/api/types';
import { Button, InlineAlert } from '@/components/common';
import { showAlert } from '@/lib/dialog';
import { makeStyles } from '@/theme';
import { BookingCard } from './BookingCard';
import { useSetBookingStatus } from './hooks';

export function RequestCard({ booking, onOpen, canManage }: { booking: Booking; onOpen: () => void; canManage: boolean }) {
  const styles = useStyles();
  const setStatus = useSetBookingStatus();
  const [error, setError] = useState<string | null>(null);

  const run = (status: 'confirmed' | 'cancelled') => {
    setError(null);
    setStatus.mutate({ id: booking.id, status }, { onError: (e) => setError(e.message) });
  };
  const decline = () =>
    showAlert('Decline request?', `${booking.dog?.name ?? 'This dog'}'s request will be cancelled. Let the dog parent know.`, [
      { text: 'Keep request', style: 'cancel' },
      { text: 'Decline', style: 'destructive', onPress: () => run('cancelled') },
    ]);

  return (
    <View style={styles.wrap}>
      <BookingCard booking={booking} onPress={onOpen} />
      {canManage && (
        <View style={styles.actions}>
          <Button title="Confirm" icon="check" size="sm" onPress={() => run('confirmed')} loading={setStatus.isPending} disabled={setStatus.isPending} style={styles.flex} fullWidth />
          <Button title="Decline" variant="outline" size="sm" onPress={decline} disabled={setStatus.isPending} style={styles.flex} fullWidth />
        </View>
      )}
      {!!error && <InlineAlert message={error} />}
    </View>
  );
}

const useStyles = makeStyles((t) => ({
  wrap: { gap: t.spacing.sm },
  actions: { flexDirection: 'row', gap: t.spacing.sm },
  flex: { flex: 1 },
}));
