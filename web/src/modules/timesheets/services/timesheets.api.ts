import { apiClient } from '@/shared/api/client';
import type { TimesheetAggregateWeek, TimesheetReminder, TimesheetWeekView } from '@/shared/types/api';

export async function submitWeeklyTimesheet(payload: {
  userId: string;
  projectId: string;
  weekStart: string;
  entries: { workDate: string; units: 0.5 | 1 }[];
}) {
  const { data } = await apiClient.post<{ inserted: number; validated: boolean }>('/timesheets/submit-week', payload);
  return data;
}

/** Grille semaine + totaux (prioritaire). */
export async function fetchTimesheetWeek(params: {
  userId: string;
  weekStart: string;
  projectId: string;
}): Promise<TimesheetWeekView> {
  const { data } = await apiClient.get<TimesheetWeekView>('/timesheets/week', { params });
  return data;
}

export async function getTimesheetSummary(params: {
  userId: string;
  weekStart: string;
  projectId: string;
}): Promise<TimesheetWeekView> {
  const { data } = await apiClient.get<TimesheetWeekView>('/timesheets/summary', { params });
  return data;
}

export async function getTimesheetReminder(params: {
  userId: string;
  weekStart: string;
  projectId: string;
}): Promise<TimesheetReminder> {
  const { data } = await apiClient.get<TimesheetReminder>('/timesheets/reminder', { params });
  return data;
}

/** Pilotage : agregation par utilisateur pour une semaine. */
export async function fetchTimesheetAggregateWeek(weekStart: string): Promise<TimesheetAggregateWeek> {
  const { data } = await apiClient.get<TimesheetAggregateWeek>('/timesheets/aggregate-week', {
    params: { weekStart },
  });
  return data;
}
