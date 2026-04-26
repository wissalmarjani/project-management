import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { Role } from '@/shared/types/rbac';

type AuthUser = {
  id: string;
  name: string;
  email: string;
  role: Role;
};

type AuthState = {
  accessToken: string | null;
  user: AuthUser | null;
  setSession: (input: { token: string; user: AuthUser }) => void;
  logout: () => void;
};

export const authStore = create<AuthState>()(
  persist(
    (set) => ({
      accessToken: null,
      user: null,
      setSession: ({ token, user }) => set({ accessToken: token, user }),
      logout: () => set({ accessToken: null, user: null }),
    }),
    {
      name: 'si-pm-auth',
      storage: createJSONStorage(() => localStorage),
      partialize: (s) => ({ accessToken: s.accessToken, user: s.user }),
    },
  ),
);
