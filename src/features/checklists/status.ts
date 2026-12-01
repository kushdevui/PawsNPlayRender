import type { ChecklistStatus } from '@/api/types';
import type { BadgeTone } from '@/components/common';

export const checklistStatusLabel: Record<ChecklistStatus, string> = { new: 'New', reviewed: 'Reviewed' };
export const checklistStatusTone: Record<ChecklistStatus, BadgeTone> = { new: 'brand', reviewed: 'success' };

/** Status chips on the checklists list. 'all' = no status filter. */
export type ChecklistStatusFilter = ChecklistStatus | 'all';
export const CHECKLIST_STATUS_FILTERS: Array<{ label: string; value: ChecklistStatusFilter }> = [
  { label: 'New', value: 'new' },
  { label: 'Reviewed', value: 'reviewed' },
  { label: 'All', value: 'all' },
];
