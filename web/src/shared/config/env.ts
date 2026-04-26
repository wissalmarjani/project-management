/**
 * API : par defaut `/api/v1` (relatif) — fonctionne avec le proxy Vite en `dev` et `preview`
 * si le backend tourne sur le port 3000 (voir vite.config.ts).
 * Pour une API sur un autre domaine, definissez VITE_API_BASE_URL au build.
 */
const fromEnv = import.meta.env.VITE_API_BASE_URL;
const explicitBase =
  typeof fromEnv === 'string' && fromEnv.trim() !== '' ? fromEnv.trim() : undefined;

export const env = {
  apiBaseUrl: explicitBase ?? '/api/v1',
  azureClientId: import.meta.env.VITE_AZURE_CLIENT_ID ?? '',
  azureAuthority: import.meta.env.VITE_AZURE_AUTHORITY ?? '',
  azureRedirectUri: import.meta.env.VITE_AZURE_REDIRECT_URI ?? 'http://localhost:5173',
};
