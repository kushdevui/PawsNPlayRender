// Book a stay: pick the dog, see which days have space (Available / Few left / Full), pick check-in and
// check-out, add a note, and send the request. It stays "Requested" until the team confirms it.
import { useMemo, useState } from 'react';
import { View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import type { Booking } from '@/api/types';
import { AppText, Button, Card, Icon, InfoRow, InlineAlert, Screen, SelectField, StateView, TextInput } from '@/components/common';
import { AvailabilityCalendar, type StayRange } from '@/features/customer/AvailabilityCalendar';
import { useAvailability, useMyDogs, useRequestBooking } from '@/features/customer/hooks';
import { makeStyles, useTheme } from '@/theme';
import { addMonths, combineDateTime, formatDateLong, formatTime, fromDateKey, startOfMonth, toDateKey } from '@/utils/date';
import { formatPrice, plural } from '@/utils/format';

const nightsIn = (from: string, to: string) =>
  Math.round((fromDateKey(to).getTime() - fromDateKey(from).getTime()) / 86_400_000);

export default function BookStay() {
  const styles = useStyles();
  const theme = useTheme();
  const params = useLocalSearchParams<{ dogId?: string; checkIn?: string }>();
  const dogs = useMyDogs();
  const [picked, setPicked] = useState<string | null>(null);
  const [range, setRange] = useState<StayRange>({ checkIn: params.checkIn ?? null, checkOut: null });
  // Opened again from a day on Home: start from that check-in day.
  const [fromHome, setFromHome] = useState(params.checkIn);
  if (params.checkIn !== fromHome) {
    setFromHome(params.checkIn);
    if (params.checkIn) setRange({ checkIn: params.checkIn, checkOut: null });
  }
  const [notes, setNotes] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState<Booking | null>(null);
  const request = useRequestBooking();

  // Times and price come with availability (any month will do).
  const month = startOfMonth(new Date());
  const info = useAvailability(toDateKey(month), toDateKey(addMonths(month, 1))).data;

  const list = useMemo(() => dogs.data?.data ?? [], [dogs.data]);
  // The dog chosen here, else the one we came from (dog page), else the only dog.
  const dogId = picked ?? params.dogId ?? (list.length === 1 ? list[0]!.id : null);

  const options = useMemo(() => list.map((d) => ({ value: d.id, label: d.name, description: d.breed || undefined })), [list]);
  const nights = range.checkIn && range.checkOut ? nightsIn(range.checkIn, range.checkOut) : 0;

  const reset = () => {
    setRange({ checkIn: null, checkOut: null });
    setNotes('');
    setError(null);
    setSent(null);
  };

  const submit = () => {
    setError(null);
    if (!dogId) return setError('Choose which dog is staying.');
    if (!range.checkIn || !range.checkOut) return setError('Choose your check-in and check-out days on the calendar.');
    request.mutate(
      { dogId, checkInDate: range.checkIn, checkOutDate: range.checkOut, notes: notes.trim() },
      { onSuccess: setSent, onError: (e) => setError(e.message) },
    );
  };

  if (dogs.isLoading || dogs.error) {
    return (
      <Screen>
        <StateView loading={dogs.isLoading} error={dogs.error} onRetry={dogs.refetch} />
      </Screen>
    );
  }

  if (sent) {
    return (
      <Screen scroll>
        <View style={styles.done}>
          <View style={styles.tick}>
            <Icon name="check-bold" color="success" size={theme.sizes.iconLg * 1.5} />
          </View>
          <AppText variant="title" align="center">Request sent</AppText>
          <AppText variant="body" color="textMuted" align="center">
            {`We have your request for ${sent.dog?.name ?? 'your dog'}, ${formatDateLong(sent.checkIn)} to ${formatDateLong(sent.checkOut)}. We will confirm it soon. You can see it under My stays.`}
          </AppText>
          <Button title="View request" icon="calendar-blank-outline" fullWidth onPress={() => router.push({ pathname: '/user/booking/[id]', params: { id: sent.id } })} />
          <Button title="Book another stay" variant="outline" fullWidth onPress={reset} />
        </View>
      </Screen>
    );
  }

  if (list.length === 0) {
    return (
      <Screen scroll>
        <AppText variant="heading">Book a stay</AppText>
        <Card>
          <AppText variant="body">Add your dog first, then you can choose dates.</AppText>
          <Button title="Add your dog" icon="paw" onPress={() => router.push('/user/dog/new')} style={styles.gapTop} />
        </Card>
      </Screen>
    );
  }

  return (
    <Screen scroll keyboardAware>
      <AppText variant="heading">Book a stay</AppText>
      <SelectField label="Dog" value={dogId} options={options} onChange={setPicked} placeholder="Choose your dog" />

      <AvailabilityCalendar value={range} onChange={setRange} maxNights={info?.maxNights} />

      {range.checkIn && (
        <Card>
          <AppText variant="label" color="textMuted">YOUR STAY</AppText>
          <InfoRow
            icon="login"
            label="Check-in"
            value={`${formatDateLong(fromDateKey(range.checkIn))}${info ? ` · ${formatTime(combineDateTime(range.checkIn, info.checkInTime))}` : ''}`}
          />
          <InfoRow
            icon="logout"
            label="Check-out"
            value={range.checkOut ? `${formatDateLong(fromDateKey(range.checkOut))}${info ? ` · ${formatTime(combineDateTime(range.checkOut, info.checkOutTime))}` : ''}` : 'Tap your check-out day'}
          />
          {nights > 0 && info && (
            <InfoRow
              icon="weather-night"
              label="Estimate"
              value={`${plural(nights, 'night')} × ${formatPrice(info.pricePerNight, info.currency)} = ${formatPrice(nights * info.pricePerNight, info.currency)}`}
            />
          )}
          <AppText variant="caption" style={styles.gapTop}>
            Drop-off and pickup times can be changed with the team. The final amount is confirmed with your booking.
          </AppText>
        </Card>
      )}

      <TextInput
        label="Anything we should know? (optional)"
        value={notes}
        onChangeText={setNotes}
        multiline
        maxLength={1000}
        placeholder="e.g. preferred drop-off time, medicines during the stay"
      />

      {!!error && <InlineAlert message={error} />}
      <Button title="Send request" icon="send" size="lg" fullWidth onPress={submit} loading={request.isPending} disabled={request.isPending} />
      <AppText variant="caption" align="center">Your stay is confirmed only after the team accepts the request.</AppText>
    </Screen>
  );
}

const useStyles = makeStyles((t) => ({
  gapTop: { marginTop: t.spacing.sm },
  done: { alignItems: 'center', gap: t.spacing.md, paddingTop: t.spacing.xxxl },
  tick: {
    width: t.sizes.controlLg + t.spacing.lg,
    height: t.sizes.controlLg + t.spacing.lg,
    borderRadius: t.radius.pill,
    backgroundColor: t.colors.successSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
}));
