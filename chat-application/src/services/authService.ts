import { api } from '@/services/api';
import type { AuthResponse, LoginRequest, RegisterRequest } from '@/types/auth.types';

export const authService = {
  async register(payload: RegisterRequest): Promise<AuthResponse> {
    const { data } = await api.post<AuthResponse>('/api/auth/register', payload);
    return data;
  },

  async login(payload: LoginRequest): Promise<AuthResponse> {
    const { data } = await api.post<AuthResponse>('/api/auth/login', payload);
    return data;
  },

  async logout(): Promise<void> {
    // Backend returns 204 No Content. We still call it as required.
    await api.post('/api/auth/logout');
  },
};
