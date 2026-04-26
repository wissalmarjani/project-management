import { apiClient } from '@/shared/api/client';

export type DashboardOverview = {
  kpis: {
    projectsCount: number;
    tasksCount: number;
    budgetConsumptionPercent: number;
    weeklyHours: number;
  };
  projectProgress: { project: string; progress: number }[];
  userLoad: { userId: string; name: string; loadPercent: number }[];
  budget: { name: string; value: number }[];
  burndown: { day: string; label: string; remaining: number; ideal: number }[];
};

export async function fetchDashboardOverview(): Promise<DashboardOverview> {
  const { data } = await apiClient.get<DashboardOverview>('/dashboard/overview');
  return data;
}
