import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { calendarRulesApi } from '@/api/endpoints';
import type { DateRuleInput } from '@/api/types';
import { queryKeys } from '../queryKeys';

/** Closed dates and special capacity that haven't ended yet (admin, staff). */
export const useDateRules = () => useQuery({ queryKey: queryKeys.calendarRules(), queryFn: () => calendarRulesApi.list() });

/** Rules change what dog parents can book, so availability is refreshed too. */
const useRefresh = () => {
  const qc = useQueryClient();
  return () => {
    qc.invalidateQueries({ queryKey: queryKeys.calendarRules() });
    qc.invalidateQueries({ queryKey: ['availability'] });
  };
};

export const useCreateDateRule = () => {
  const refresh = useRefresh();
  return useMutation({ mutationFn: (body: DateRuleInput) => calendarRulesApi.create(body), onSuccess: refresh });
};

export const useDeleteDateRule = () => {
  const refresh = useRefresh();
  return useMutation({ mutationFn: (id: string) => calendarRulesApi.remove(id), onSuccess: refresh });
};
