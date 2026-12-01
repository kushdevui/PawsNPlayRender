// Shared profile screen used by every role's "Profile" tab.
import { useState } from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';
import { authApi } from '@/api/endpoints';
import { usePermission } from '@/auth/permissions';
import { useSession } from '@/auth/session';
import { roleLabel } from '@/auth/roles';
import { AppText, Avatar, Badge, Button, Card, InlineAlert, Screen, TextInput } from '@/components/common';
import { makeStyles } from '@/theme';

export function ProfileScreen() {
  const styles = useStyles();
  const { user, signOut, setUser } = useSession();
  const can = usePermission();
  const qc = useQueryClient();
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({ name: '', phone: '' });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  if (!user) return null;

  const startEdit = () => {
    setForm({ name: user.name, phone: user.phone ?? '' });
    setError(null);
    setEditing(true);
  };
  const save = async () => {
    if (!form.name.trim()) return setError('Enter your name.');
    if (form.phone.trim() && form.phone.replace(/\D/g, '').length < 10) return setError('Enter a valid phone number.');
    setSaving(true);
    setError(null);
    try {
      setUser(await authApi.updateMe({ name: form.name.trim(), phone: form.phone.trim() || null }));
      qc.invalidateQueries({ queryKey: ['me'] }); // a new phone can bring in dogs the team registered with it
      setEditing(false);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Screen scroll>
      <View style={styles.header}>
        <Avatar name={user.name} imageUrl={user.avatarUrl} size={80} />
        <AppText variant="heading">{user.name}</AppText>
        <Badge label={roleLabel[user.role]} tone="brand" />
      </View>
      {editing ? (
        <Card>
          <View style={styles.form}>
            {!!error && <InlineAlert message={error} />}
            <TextInput label="Name" value={form.name} onChangeText={(name) => setForm((f) => ({ ...f, name }))} autoCapitalize="words" autoComplete="name" />
            <TextInput
              label="Phone"
              value={form.phone}
              onChangeText={(phone) => setForm((f) => ({ ...f, phone }))}
              keyboardType="phone-pad"
              autoComplete="tel"
              helperText={user.role === 'user' ? 'Use the number you gave us before, so your dogs show up here.' : undefined}
            />
            <Button title="Save" onPress={save} loading={saving} fullWidth />
            <Button title="Cancel" variant="ghost" onPress={() => setEditing(false)} fullWidth />
          </View>
        </Card>
      ) : (
        <Card>
          <AppText variant="caption">Email</AppText>
          <AppText>{user.email}</AppText>
          <AppText variant="caption" style={styles.gap}>Phone</AppText>
          <AppText>{user.phone ?? '-'}</AppText>
          <Button title="Edit name or phone" icon="pencil-outline" variant="outline" size="sm" onPress={startEdit} style={styles.gap} />
        </Card>
      )}
      {can('settings.manage') && (
        <Button title="Boarding settings" icon="cog-outline" variant="outline" fullWidth onPress={() => router.push('/admin/settings')} />
      )}
      <Button title="Log out" variant="danger" icon="logout" fullWidth onPress={signOut} />
    </Screen>
  );
}

const useStyles = makeStyles((t) => ({
  header: { alignItems: 'center', gap: t.spacing.sm, paddingVertical: t.spacing.lg },
  gap: { marginTop: t.spacing.sm },
  form: { gap: t.spacing.md },
}));
