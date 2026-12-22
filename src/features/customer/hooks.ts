// Data for the dog parent's app (role user). Everything here is scoped to their own dogs on the server.
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { customerApi } from '@/api/endpoints';
import type { BookingRequestInput, MyBookingScope, OwnerDogInput } from '@/api/types';
import { queryKeys } from '../queryKeys';

export const useMyDogs = () => useQuery({ queryKey: queryKeys.myDogs(), queryFn: () => customerApi.dogs() });

export const useMyDog = (id: string | undefined) =>
  useQuery({ queryKey: queryKeys.myDog(id ?? ''), queryFn: () => customerApi.dog(id!), enabled: !!id });

/** Dog changes also show in stays (they embed the dog's name). */
const useInvalidateMine = () => {
  const qc = useQueryClient();
  return () => qc.invalidateQueries({ queryKey: ['me'] });
};

export const useCreateMyDog = () => {
  const invalidate = useInvalidateMine();
  return useMutation({ mutationFn: (body: OwnerDogInput) => customerApi.createDog(body), onSuccess: invalidate });
};

export const useUpdateMyDog = (id: string) => {
  const invalidate = useInvalidateMine();
  return useMutation({ mutationFn: (body: Partial<OwnerDogInput>) => customerApi.updateDog(id, body), onSuccess: invalidate });
};

export const useMyBookings = (scope: MyBookingScope = 'all') =>
  useQuery({ queryKey: queryKeys.myBookings(scope), queryFn: () => customerApi.bookings(scope) });

export const useMyBooking = (id: string | undefined) =>
  useQuery({ queryKey: queryKeys.myBooking(id ?? ''), queryFn: () => customerApi.booking(id!), enabled: !!id });

/** Send a stay request (pending until the team confirms it). */
export const useRequestBooking = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: BookingRequestInput) => customerApi.requestBooking(body),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['me', 'bookings'] });
      qc.invalidateQueries({ queryKey: ['availability'] });
    },
  });
};

/** A confirmed stay can be cancelled by the dog parent until this many hours before check-in (server enforces it). */
export const CANCEL_NOTICE_HOURS = 24;

/** Withdraw a request, or cancel a confirmed stay at least 24 hours before check-in. */
export const useCancelMyBooking = (id: string) => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => customerApi.cancelBooking(id),
    onSuccess: (data) => {
      qc.setQueryData(queryKeys.myBooking(id), data);
      qc.invalidateQueries({ queryKey: ['me', 'bookings', 'list'] });
      qc.invalidateQueries({ queryKey: ['availability'] }); // a cancelled confirmed stay frees its nights
    },
  });
};

/** Day-level availability for local dates [from, to). */
export const useAvailability = (from: string, to: string) =>
  useQuery({ queryKey: queryKeys.availability(from, to), queryFn: () => customerApi.availability(from, to), staleTime: 60_000 });
