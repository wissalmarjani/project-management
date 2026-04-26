import { apiClient } from '@/shared/api/client';
import {
  CriticalPathResponse,
  SubTask,
  Task,
  TaskDependencyGraph,
} from '@/shared/types/api';

export async function fetchTasks(projectId?: string): Promise<Task[]> {
  const { data } = await apiClient.get<Task[]>('/tasks', { params: projectId ? { projectId } : {} });
  return data;
}

export async function createTask(payload: {
  projectId: string;
  title: string;
  description: string;
  status: string;
  priority: string;
  plannedStartDate: string;
  plannedEndDate: string;
}): Promise<Task> {
  const { data } = await apiClient.post<Task>('/tasks', payload);
  return data;
}

export async function updateTask(taskId: string, payload: Partial<Task>): Promise<Task> {
  const { data } = await apiClient.patch<Task>(`/tasks/${taskId}`, payload);
  return data;
}

export async function fetchTaskDependencyGraph(projectId: string): Promise<TaskDependencyGraph> {
  const { data } = await apiClient.get<TaskDependencyGraph>('/tasks/dependencies/graph', {
    params: { projectId },
  });
  return data;
}

export async function fetchTaskCriticalPath(projectId: string): Promise<CriticalPathResponse> {
  const { data } = await apiClient.get<CriticalPathResponse>('/tasks/planning/critical-path', {
    params: { projectId },
  });
  return data;
}

export async function planShiftTask(
  taskId: string,
  payload: { deltaDays: number; cascade?: boolean },
): Promise<{ updated: { id: string; plannedStartDate: string; plannedEndDate: string }[] }> {
  const { data } = await apiClient.post(`/tasks/${taskId}/plan-shift`, payload);
  return data;
}

export async function createTaskDependency(payload: {
  projectId: string;
  predecessorTaskId: string;
  successorTaskId: string;
  relation?: string;
}): Promise<{ id: string }> {
  const { data } = await apiClient.post('/tasks/dependencies', payload);
  return data;
}

export async function deleteTaskDependency(dependencyId: string): Promise<void> {
  await apiClient.delete(`/tasks/dependencies/${dependencyId}`);
}

export async function fetchSubtasks(taskId: string): Promise<SubTask[]> {
  const { data } = await apiClient.get<SubTask[]>(`/tasks/${taskId}/subtasks`);
  return data;
}

export async function createSubtask(
  taskId: string,
  payload: { title: string; description?: string; status?: string; sortOrder?: number },
): Promise<SubTask> {
  const { data } = await apiClient.post<SubTask>(`/tasks/${taskId}/subtasks`, payload);
  return data;
}

export async function updateSubtask(
  taskId: string,
  subTaskId: string,
  payload: Partial<SubTask>,
): Promise<SubTask> {
  const { data } = await apiClient.patch<SubTask>(`/tasks/${taskId}/subtasks/${subTaskId}`, payload);
  return data;
}

export async function deleteSubtask(taskId: string, subTaskId: string): Promise<void> {
  await apiClient.delete(`/tasks/${taskId}/subtasks/${subTaskId}`);
}
