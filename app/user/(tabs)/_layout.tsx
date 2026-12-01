import { Tabs } from 'expo-router';
import { tabIcon, useTabScreenOptions } from '@/components/navigation';

export default function UserTabsLayout() {
  const screenOptions = useTabScreenOptions();
  return (
    <Tabs screenOptions={screenOptions}>
      <Tabs.Screen name="index" options={{ title: 'Home', tabBarIcon: tabIcon('home-outline', 'home') }} />
      <Tabs.Screen name="book" options={{ title: 'Book', tabBarIcon: tabIcon('calendar-plus', 'calendar-plus') }} />
      <Tabs.Screen name="stays" options={{ title: 'My stays', tabBarIcon: tabIcon('calendar-blank-outline', 'calendar-blank') }} />
      <Tabs.Screen name="dogs" options={{ title: 'My dogs', tabBarIcon: tabIcon('paw-outline', 'paw') }} />
      <Tabs.Screen name="profile" options={{ title: 'Profile', tabBarIcon: tabIcon('account-outline', 'account') }} />
    </Tabs>
  );
}
