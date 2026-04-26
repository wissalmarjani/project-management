import { apiClient } from '@/shared/api/client';
import { ApiAuthResponse } from '@/shared/types/api';

export async function loginWithPassword(email: string, password: string): Promise<ApiAuthResponse> {
  const { data } = await apiClient.post<ApiAuthResponse>('/auth/login', { email, password });
  return data;
}

export async function loginWithAzureToken(token: string): Promise<ApiAuthResponse> {
  const { data } = await apiClient.post<ApiAuthResponse>('/auth/azure', { token });
  return data;
}
