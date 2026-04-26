import { useEffect, useState, type ReactElement } from 'react';
import { Navigate } from 'react-router-dom';
import { authStore } from '@/modules/auth/store/auth.store';

export function ProtectedRoute({ children }: { children: ReactElement }) {
  const token = authStore((s) => s.accessToken);
  const [hydrated, setHydrated] = useState(() => authStore.persist.hasHydrated());

  useEffect(() => {
    if (authStore.persist.hasHydrated()) {
      setHydrated(true);
      return;
    }
    return authStore.persist.onFinishHydration(() => setHydrated(true));
  }, []);

  if (!hydrated) {
    return (
      <div className="flex min-h-screen items-center justify-center text-sm text-muted-foreground">
        Chargement de la session…
      </div>
    );
  }

  return token ? children : <Navigate to="/login" replace />;
}
