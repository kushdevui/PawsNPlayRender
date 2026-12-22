import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { noticesApi } from '@/api/endpoints';
import type { NoticeInput } from '@/api/types';
import { queryKeys } from '../queryKeys';

/** Notice board. Dog parents get current notices; admin and staff get recent ones too (with `active`). */
export const useNotices = () => useQuery({ queryKey: queryKeys.notices(), queryFn: () => noticesApi.list() });

const useRefresh = () => {
  const qc = useQueryClient();
  return () => qc.invalidateQueries({ queryKey: queryKeys.notices() });
};

export const useCreateNotice = () => {
  const refresh = useRefresh();
  return useMutation({ mutationFn: (body: NoticeInput) => noticesApi.create(body), onSuccess: refresh });
};

export const useUpdateNotice = () => {
  const refresh = useRefresh();
  return useMutation({ mutationFn: ({ id, ...body }: Partial<NoticeInput> & { id: string }) => noticesApi.update(id, body), onSuccess: refresh });
};

export const useDeleteNotice = () => {
  const refresh = useRefresh();
  return useMutation({ mutationFn: (id: string) => noticesApi.remove(id), onSuccess: refresh });
};
