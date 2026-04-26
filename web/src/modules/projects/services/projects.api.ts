import { apiClient } from '@/shared/api/client';
import { CreateProjectPayload, Project, ProjectHealth, ProjectHierarchy } from '@/shared/types/api';

export async function fetchProjects(): Promise<Project[]> {
  const { data } = await apiClient.get<Project[]>('/projects');
  return data;
}

export async function createProject(payload: CreateProjectPayload): Promise<Project> {
  const { data } = await apiClient.post<Project>('/projects', payload);
  return data;
}

export async function fetchProjectDetail(projectId: string): Promise<Project> {
  const { data } = await apiClient.get<Project>(`/projects/${projectId}`);
  return data;
}

export async function fetchProjectHierarchy(projectId: string): Promise<ProjectHierarchy> {
  const { data } = await apiClient.get<ProjectHierarchy>(`/projects/${projectId}/hierarchy`);
  return data;
}

export type ProjectMemberRow = {
  id: string;
  userId: string;
  email: string;
  fullName: string;
  role: string;
  createdAt: string;
};

export async function fetchProjectMembers(projectId: string): Promise<ProjectMemberRow[]> {
  const { data } = await apiClient.get<ProjectMemberRow[]>(`/projects/${projectId}/members`);
  return data;
}

export async function assignProjectMember(projectId: string, userId: string): Promise<ProjectMemberRow> {
  const { data } = await apiClient.post<ProjectMemberRow>(`/projects/${projectId}/members`, { userId });
  return data;
}

export async function removeProjectMember(projectId: string, userId: string): Promise<void> {
  await apiClient.delete(`/projects/${projectId}/members/${userId}`);
}

export async function fetchProjectHealth(projectId: string): Promise<ProjectHealth> {
  const { data } = await apiClient.get<ProjectHealth>(`/projects/${projectId}/health`);
  return data;
}
