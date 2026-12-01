import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { checklistsApi } from '@/api/endpoints';
import type { ChecklistFilters, ChecklistStatus, ChecklistSubmission } from '@/api/types';
import { queryKeys } from '../queryKeys';

/** POST /checklists (public, JSON). */
export const useSubmitChecklist = () => useMutation({ mutationFn: (body: ChecklistSubmission) => checklistsApi.submit(body) });

/** Drop-off checklists, newest first (admin, staff). */
export const useChecklists = (filters?: ChecklistFilters, options?: { enabled?: boolean; limit?: number }) =>
  useQuery({
    queryKey: queryKeys.checklists({ ...filters, limit: options?.limit }),
    queryFn: () => checklistsApi.list({ limit: options?.limit ?? 500, ...filters }),
    enabled: options?.enabled ?? true,
  });

/** Number of checklists nobody has reviewed yet (dashboard card). */
export const useNewChecklistsCount = () => {
  const q = useChecklists({ status: 'new' }, { limit: 1 });
  return { count: q.data?.meta.total, isLoading: q.isLoading, error: q.error, refetch: q.refetch };
};

export const useChecklist = (id: string | undefined) =>
  useQuery({ queryKey: queryKeys.checklist(id ?? ''), queryFn: () => checklistsApi.get(id!), enabled: !!id });

/** PATCH status (Mark reviewed). The response is the full checklist, so the detail is updated without another GET. */
export const useUpdateChecklist = (id: string) => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (status: ChecklistStatus) => checklistsApi.update(id, { status }),
    onSuccess: (data) => {
      qc.setQueryData(queryKeys.checklist(id), data);
      qc.invalidateQueries({ queryKey: ['checklists', 'list'] });
    },
  });
};
