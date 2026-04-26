import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { useMsal } from '@azure/msal-react';
import { loginRequest } from '@/modules/auth/msal/msal-instance';
import { loginWithAzureToken, loginWithPassword } from '@/modules/auth/services/auth.api';
import { authStore } from '@/modules/auth/store/auth.store';
import { env } from '@/shared/config/env';
import { Button } from '@/shared/ui/button';
import { Card } from '@/shared/ui/card';

async function hardResetLocalSession() {
  try {
    await authStore.persist.clearStorage();
  } catch {
    /* ignore */
  }
  authStore.getState().logout();
  if ('serviceWorker' in navigator) {
    const regs = await navigator.serviceWorker.getRegistrations();
    await Promise.all(regs.map((r) => r.unregister()));
  }
  window.location.reload();
}

function AzureLoginSection() {
  const navigate = useNavigate();
  const { instance } = useMsal();
  const setSession = authStore((state) => state.setSession);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleMicrosoftLogin = async () => {
    setError(null);
    setLoading(true);
    try {
      const result = await instance.loginPopup(loginRequest);
      const backendSession = await loginWithAzureToken(result.idToken);
      setSession({
        token: backendSession.accessToken,
        user: {
          id: backendSession.user.id,
          name: backendSession.user.fullName,
          email: backendSession.user.email,
          role: backendSession.user.role,
        },
      });
      navigate('/dashboard');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Echec de la connexion Microsoft');
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      {error ? <p className="mt-3 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">{error}</p> : null}
      <div className="relative my-6">
        <div className="absolute inset-0 flex items-center">
          <span className="w-full border-t" />
        </div>
        <div className="relative flex justify-center text-xs uppercase">
          <span className="bg-card px-2 text-muted-foreground">ou</span>
        </div>
      </div>
      <Button type="button" variant="outline" className="w-full" disabled={loading} onClick={() => void handleMicrosoftLogin()}>
        Se connecter avec Microsoft
      </Button>
    </>
  );
}

export function LoginPage() {
  const navigate = useNavigate();
  const accessToken = authStore((s) => s.accessToken);
  const setSession = authStore((state) => state.setSession);
  const [email, setEmail] = useState('admin@local.test');
  const [password, setPassword] = useState('Admin123!');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [apiHealth, setApiHealth] = useState<'checking' | 'ok' | 'down'>('checking');

  const azureConfigured = Boolean(env.azureClientId?.trim());

  useEffect(() => {
    const base = env.apiBaseUrl.replace(/\/$/, '');
    void fetch(`${base}/health`)
      .then(async (r) => {
        if (!r.ok) {
          setApiHealth('down');
          return;
        }
        const j = (await r.json().catch(() => null)) as { ok?: boolean } | null;
        setApiHealth(j?.ok ? 'ok' : 'down');
      })
      .catch(() => setApiHealth('down'));
  }, []);

  useEffect(() => {
    const go = () => {
      if (authStore.getState().accessToken) navigate('/dashboard', { replace: true });
    };
    if (authStore.persist.hasHydrated()) go();
    return authStore.persist.onFinishHydration(go);
  }, [navigate]);

  useEffect(() => {
    if (accessToken) navigate('/dashboard', { replace: true });
  }, [accessToken, navigate]);

  const handleLocalLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const backendSession = await loginWithPassword(email.trim(), password);
      setSession({
        token: backendSession.accessToken,
        user: {
          id: backendSession.user.id,
          name: backendSession.user.fullName,
          email: backendSession.user.email,
          role: backendSession.user.role,
        },
      });
      navigate('/dashboard');
    } catch (err) {
      let msg: string | null = null;
      if (axios.isAxiosError(err)) {
        if (!err.response) {
          msg =
            'Serveur injoignable. Verifiez : 1) backend `npm run start:local` sur le port 3000, 2) front en `npm run dev` (proxy /api vers 3000).';
        } else {
          const data = err.response.data as { message?: string | string[] } | undefined;
          const m = data?.message;
          msg = Array.isArray(m) ? m.join(', ') : m ?? null;
        }
      }
      setError(
        msg ??
          'Identifiants invalides. Compte par defaut : admin@local.test / Admin123! (apres `npm run start:local` dans backend/).',
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center px-4">
      <Card className="w-full max-w-md p-6">
        <h1 className="text-xl font-semibold">Connexion</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Mode local par email / mot de passe (JWT). Sans Docker ni Azure : dans <code className="rounded bg-muted px-1 text-xs">backend/</code> lancez{' '}
          <code className="rounded bg-muted px-1 text-xs">npm run start:local</code>.
        </p>

        {apiHealth === 'checking' ? (
          <p className="mt-2 text-xs text-muted-foreground">Verification de l&apos;API…</p>
        ) : apiHealth === 'ok' ? (
          <p className="mt-2 rounded-md border border-emerald-200 bg-emerald-50 px-2 py-1.5 text-xs text-emerald-900">
            API joignable (<code className="text-[11px]">{env.apiBaseUrl}/health</code>)
          </p>
        ) : (
          <p className="mt-2 rounded-md border border-amber-300 bg-amber-50 px-2 py-1.5 text-xs text-amber-950">
            API non joignable sur <code className="text-[11px]">{env.apiBaseUrl}/health</code>. Demarrez le backend sur le port 3000, puis rechargez. En dev,
            utilisez <code className="text-[11px]">npm run dev</code> (proxy vers 3000).
          </p>
        )}

        {error ? <p className="mt-3 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">{error}</p> : null}

        <form className="mt-4 space-y-3" onSubmit={handleLocalLogin}>
          <div>
            <label className="text-xs font-medium text-muted-foreground" htmlFor="email">
              Email
            </label>
            <input
              id="email"
              type="email"
              autoComplete="username"
              className="mt-1 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
              value={email}
              onChange={(ev) => setEmail(ev.target.value)}
              required
            />
          </div>
          <div>
            <label className="text-xs font-medium text-muted-foreground" htmlFor="password">
              Mot de passe
            </label>
            <input
              id="password"
              type="password"
              autoComplete="current-password"
              className="mt-1 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
              value={password}
              onChange={(ev) => setPassword(ev.target.value)}
              required
              minLength={6}
            />
          </div>
          <Button type="submit" className="w-full" disabled={loading}>
            {loading ? 'Connexion…' : 'Se connecter (JWT local)'}
          </Button>
        </form>

        {azureConfigured ? (
          <AzureLoginSection />
        ) : (
          <p className="mt-4 text-center text-xs text-muted-foreground">
            Azure desactive : definissez <code className="rounded bg-muted px-1">VITE_AZURE_CLIENT_ID</code> pour activer la connexion Microsoft.
          </p>
        )}

        <Button
          type="button"
          variant="outline"
          className="mt-4 w-full text-xs text-muted-foreground"
          onClick={() => void hardResetLocalSession()}
        >
          Reinitialiser session locale + desactiver le service worker
        </Button>
      </Card>
    </div>
  );
}
