import { apiClient } from '@/shared/api/client';

export type UserListItem = {
  id: string;
  email: string;
  fullName: string;
  role: string;
};

export async function fetchUsers(): Promise<UserListItem[]> {
  const { data } = await apiClient.get<UserListItem[]>('/users');
  return data;
}
