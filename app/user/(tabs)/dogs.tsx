// The dog parent's dogs. Dogs the team already registered with their phone number show up here automatically.
import { FlatList, View } from 'react-native';
import { router } from 'expo-router';
import { AppText, Fab, Screen, StateView } from '@/components/common';
import { useMyDogs } from '@/features/customer/hooks';
import { DogCard } from '@/features/dogs/DogCard';
import { makeStyles } from '@/theme';
import { plural } from '@/utils/format';

export default function MyDogs() {
  const styles = useStyles();
  const { data, isLoading, error, refetch, isRefetching } = useMyDogs();
  const dogs = data?.data ?? [];

  return (
    <Screen style={styles.screen}>
      <View style={styles.header}>
        <AppText variant="heading">My dogs</AppText>
        {!isLoading && !error && dogs.length > 0 && <AppText variant="caption">{plural(dogs.length, 'dog')}</AppText>}
      </View>

      {isLoading || error || dogs.length === 0 ? (
        <StateView
          loading={isLoading}
          error={error}
          empty={!dogs.length}
          emptyText="No dogs yet. Add your dog to book a stay. If you have stayed with us before, check that your profile has the same phone number."
          onRetry={refetch}
        />
      ) : (
        <FlatList
          data={dogs}
          keyExtractor={(d) => d.id}
          onRefresh={refetch}
          refreshing={isRefetching}
          contentContainerStyle={styles.list}
          renderItem={({ item }) => <DogCard dog={item} onPress={() => router.push({ pathname: '/user/dog/[id]', params: { id: item.id } })} />}
        />
      )}

      <Fab label="Add dog" onPress={() => router.push('/user/dog/new')} />
    </Screen>
  );
}

const useStyles = makeStyles((t) => ({
  screen: { paddingHorizontal: 0, paddingBottom: 0 },
  header: { paddingHorizontal: t.spacing.xl, gap: t.spacing.sm },
  list: { gap: t.spacing.md, paddingHorizontal: t.spacing.xl, paddingTop: t.spacing.sm, paddingBottom: 96 },
}));
