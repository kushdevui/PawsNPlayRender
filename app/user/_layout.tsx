import { Stack } from 'expo-router';
import { RoleGate } from '@/auth/RoleGate';
import { useStackScreenOptions } from '@/components/navigation';

// Dog parent's app (role user): tabs + stack screens for details on top.
export default function UserLayout() {
  const screenOptions = useStackScreenOptions();
  return (
    <RoleGate allow={['user']}>
      <Stack screenOptions={screenOptions}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="dog/new" options={{ title: 'Add your dog' }} />
        <Stack.Screen name="dog/[id]" options={{ title: 'Dog' }} />
        <Stack.Screen name="booking/[id]" options={{ title: 'Stay' }} />
      </Stack>
    </RoleGate>
  );
}
