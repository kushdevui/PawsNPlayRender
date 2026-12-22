import type { DogInput, OwnerDogInput } from '@/api/types';

/** The dog form's values without the fields a dog parent can't set (owner comes from their profile). */
export const toOwnerInput = ({ ownerId: _o, ownerName: _n, ownerPhone: _p, status: _s, notes: _t, ...rest }: DogInput): OwnerDogInput =>
  rest;

/** "Good morning" / "Good afternoon" / "Good evening" by local time. */
export const greeting = (d = new Date()) => {
  const h = d.getHours();
  return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
};
