// Notice board: what dog parents see at the top of their Home (timings, reminders, daily updates).
// Pinned notices come first; a notice disappears for them after its "show until" date.
import { useState } from 'react';
import { View } from 'react-native';
import type { Notice } from '@/api/types';
import { AppText, Badge, Button, Card, CheckboxField, DateField, InlineAlert, Screen, StateView, TextInput } from '@/components/common';
import { NoticeCard } from '@/features/notices/NoticeBoard';
import { useCreateNotice, useDeleteNotice, useNotices, useUpdateNotice } from '@/features/notices/hooks';
import { showAlert } from '@/lib/dialog';
import { makeStyles } from '@/theme';
import { formatDateLong, fromDateKey, toDateKey } from '@/utils/date';

const EMPTY = { title: '', message: '', pinned: false, showUntil: null as string | null };

export default function AdminNotices() {
  const styles = useStyles();
  const notices = useNotices();
  const create = useCreateNotice();
  const update = useUpdateNotice();
  const remove = useDeleteNotice();
  const [form, setForm] = useState(EMPTY);
  const [error, setError] = useState<string | null>(null);
  const [posted, setPosted] = useState(false);

  const post = () => {
    setError(null);
    setPosted(false);
    if (!form.title.trim()) return setError('Enter a title.');
    if (!form.message.trim()) return setError('Enter the notice.');
    create.mutate(
      { title: form.title.trim(), message: form.message.trim(), pinned: form.pinned, showUntil: form.showUntil },
      {
        onSuccess: () => {
          setForm(EMPTY);
          setPosted(true);
        },
        onError: (e) => setError(e.message),
      },
    );
  };

  const confirmRemove = (n: Notice) =>
    showAlert('Delete this notice?', `"${n.title}" will be removed from the notice board.`, [
      { text: 'Keep', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => remove.mutate(n.id, { onError: (e) => showAlert('Could not delete', e.message) }) },
    ]);

  const list = notices.data?.data ?? [];

  return (
    <Screen scroll keyboardAware edges={['bottom']}>
      <Card>
        <AppText variant="subheading">Post a notice</AppText>
        <View style={styles.form}>
          <TextInput label="Title" value={form.title} onChangeText={(title) => setForm((f) => ({ ...f, title }))} maxLength={100} placeholder="e.g. Diwali timings" />
          <TextInput
            label="Notice"
            value={form.message}
            onChangeText={(message) => setForm((f) => ({ ...f, message }))}
            maxLength={1000}
            multiline
            placeholder="What dog parents should know"
          />
          <DateField
            label="Show until (optional)"
            value={form.showUntil}
            onChange={(showUntil) => setForm((f) => ({ ...f, showUntil }))}
            minDate={toDateKey(new Date())}
            helperText="Leave empty to keep it up until you delete it."
          />
          {!!form.showUntil && <Button title="Clear date" variant="link" onPress={() => setForm((f) => ({ ...f, showUntil: null }))} style={styles.left} />}
          <CheckboxField label="Pin to the top" value={form.pinned} onChange={(pinned) => setForm((f) => ({ ...f, pinned }))} />
          {!!error && <InlineAlert message={error} />}
          {posted && <InlineAlert tone="success" message="Posted. Dog parents see it on their Home." />}
          <Button title="Post notice" icon="bullhorn-outline" onPress={post} loading={create.isPending} fullWidth />
        </View>
      </Card>

      <AppText variant="label" color="textMuted">NOTICES</AppText>
      {notices.isLoading || notices.error ? (
        <StateView loading={notices.isLoading} error={notices.error} onRetry={notices.refetch} />
      ) : list.length === 0 ? (
        <AppText variant="caption">No notices yet.</AppText>
      ) : (
        list.map((n) => (
          <NoticeCard
            key={n.id}
            notice={n}
            footer={
              <View style={styles.footer}>
                <Badge
                  label={n.active ? (n.showUntil ? `Shown until ${formatDateLong(fromDateKey(n.showUntil))}` : 'Shown') : 'Expired'}
                  tone={n.active ? 'success' : 'neutral'}
                />
                <View style={styles.actions}>
                  <Button
                    title={n.pinned ? 'Unpin' : 'Pin'}
                    variant="ghost"
                    size="sm"
                    onPress={() => update.mutate({ id: n.id, pinned: !n.pinned }, { onError: (e) => showAlert('Could not update', e.message) })}
                  />
                  <Button title="Delete" variant="ghost" size="sm" onPress={() => confirmRemove(n)} />
                </View>
              </View>
            }
          />
        ))
      )}
    </Screen>
  );
}

const useStyles = makeStyles((t) => ({
  form: { gap: t.spacing.md, marginTop: t.spacing.sm },
  left: { alignSelf: 'flex-start' },
  footer: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: t.spacing.sm, marginTop: t.spacing.sm, flexWrap: 'wrap' },
  actions: { flexDirection: 'row', gap: t.spacing.xs },
}));
