// Closed dates and special capacity. Dog parents' calendar and requests follow these; confirming a request
// checks them too. Normal capacity lives in Boarding settings. Admin bookings are not blocked by these rules.
import { useState } from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import type { DateRule } from '@/api/types';
import { AppText, Badge, Button, Card, Chip, DateField, InlineAlert, NumberStepper, Screen, StateView, TextInput } from '@/components/common';
import { useCreateDateRule, useDateRules, useDeleteDateRule } from '@/features/calendarRules/hooks';
import { useSettings } from '@/features/dashboard/hooks';
import { showAlert } from '@/lib/dialog';
import { makeStyles } from '@/theme';
import { formatDateLong, fromDateKey, toDateKey } from '@/utils/date';

const range = (r: Pick<DateRule, 'from' | 'to'>) =>
  r.from === r.to ? formatDateLong(fromDateKey(r.from)) : `${formatDateLong(fromDateKey(r.from))} to ${formatDateLong(fromDateKey(r.to))}`;

export default function CalendarRules() {
  const styles = useStyles();
  const settings = useSettings();
  const rules = useDateRules();
  const create = useCreateDateRule();
  const remove = useDeleteDateRule();

  const today = toDateKey(new Date());
  const [kind, setKind] = useState<'closed' | 'capacity'>('closed');
  const [from, setFrom] = useState<string | null>(null);
  const [to, setTo] = useState<string | null>(null);
  const [capacity, setCapacity] = useState(5);
  const [note, setNote] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  const save = () => {
    setError(null);
    setSaved(false);
    if (!from) return setError('Choose the first date.');
    const end = to ?? from;
    if (end < from) return setError('The last date must be on or after the first date.');
    create.mutate(
      { from, to: end, kind, capacity: kind === 'capacity' ? capacity : null, note: note.trim() },
      {
        onSuccess: () => {
          setFrom(null);
          setTo(null);
          setNote('');
          setSaved(true);
        },
        onError: (e) => setError(e.message),
      },
    );
  };

  const confirmRemove = (r: DateRule) =>
    showAlert('Remove this rule?', `${range(r)} will go back to the normal capacity.`, [
      { text: 'Keep', style: 'cancel' },
      { text: 'Remove', style: 'destructive', onPress: () => remove.mutate(r.id, { onError: (e) => showAlert('Could not remove', e.message) }) },
    ]);

  const list = rules.data?.data ?? [];

  return (
    <Screen scroll keyboardAware edges={['bottom']}>
      <Card>
        <View style={styles.between}>
          <View style={styles.flex}>
            <AppText variant="label" color="textMuted">NORMAL CAPACITY</AppText>
            <AppText variant="heading">{settings.data ? `${settings.data.capacity} dogs a night` : '…'}</AppText>
          </View>
          <Button title="Change" variant="link" onPress={() => router.push('/admin/settings')} />
        </View>
        <AppText variant="caption">Dog parents see each day as Available, Few left, Full or Closed, worked out from your bookings and the rules below.</AppText>
      </Card>

      <Card>
        <AppText variant="subheading">Add closed dates or special capacity</AppText>
        <View style={styles.form}>
          <View style={styles.chips}>
            <Chip label="Closed" icon="close-circle-outline" selected={kind === 'closed'} onPress={() => setKind('closed')} />
            <Chip label="Special capacity" icon="account-group-outline" selected={kind === 'capacity'} onPress={() => setKind('capacity')} />
          </View>
          <DateField label="First date" value={from} onChange={setFrom} minDate={today} />
          <DateField label="Last date (optional)" value={to} onChange={setTo} minDate={from ?? today} rangeStart={from} helperText="Leave empty for a single day." />
          {kind === 'capacity' && (
            <NumberStepper label="Dogs a night on these dates" value={capacity} onChange={setCapacity} min={0} max={500} unit="dogs" />
          )}
          <TextInput label="Note (optional)" value={note} onChangeText={setNote} maxLength={200} placeholder="e.g. Diwali, staff holiday" />
          {!!error && <InlineAlert message={error} />}
          {saved && <InlineAlert tone="success" message="Saved. Dog parents' calendar is updated." />}
          <Button title={kind === 'closed' ? 'Mark closed' : 'Save capacity'} icon="calendar-check" onPress={save} loading={create.isPending} fullWidth />
        </View>
      </Card>

      <AppText variant="label" color="textMuted">UPCOMING RULES</AppText>
      {rules.isLoading || rules.error ? (
        <StateView loading={rules.isLoading} error={rules.error} onRetry={rules.refetch} />
      ) : list.length === 0 ? (
        <AppText variant="caption">No closed dates or special capacity coming up.</AppText>
      ) : (
        list.map((r) => (
          <Card key={r.id}>
            <View style={styles.between}>
              <View style={styles.flex}>
                <AppText variant="bodyStrong">{range(r)}</AppText>
                {!!r.note && <AppText variant="caption">{r.note}</AppText>}
              </View>
              <Badge label={r.kind === 'closed' ? 'Closed' : `${r.capacity} dogs`} tone={r.kind === 'closed' ? 'danger' : 'warning'} />
            </View>
            <Button title="Remove" variant="ghost" size="sm" onPress={() => confirmRemove(r)} style={styles.remove} />
          </Card>
        ))
      )}
    </Screen>
  );
}

const useStyles = makeStyles((t) => ({
  between: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: t.spacing.sm },
  flex: { flex: 1 },
  form: { gap: t.spacing.md, marginTop: t.spacing.sm },
  chips: { flexDirection: 'row', gap: t.spacing.sm, flexWrap: 'wrap' },
  remove: { alignSelf: 'flex-start', marginTop: t.spacing.xs },
}));
