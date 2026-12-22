// Dog parent adds their dog. Owner name and phone come from their profile.
import { router } from 'expo-router';
import { InlineAlert, Screen } from '@/components/common';
import { useSession } from '@/auth/session';
import { useCreateMyDog } from '@/features/customer/hooks';
import { toOwnerInput } from '@/features/customer/owner';
import { DogForm } from '@/features/dogs/DogForm';

export default function NewMyDog() {
  const create = useCreateMyDog();
  const phone = useSession((s) => s.user?.phone);
  return (
    <Screen scroll keyboardAware edges={['bottom']}>
      {!phone?.trim() && (
        <InlineAlert tone="warning" message="Please add your phone number in your profile first, so we can reach you during the stay." />
      )}
      <DogForm
        mode="owner"
        submitLabel="Save dog"
        submitting={create.isPending}
        onSubmit={async (input) => {
          await create.mutateAsync(toOwnerInput(input));
          router.back();
        }}
      />
    </Screen>
  );
}
