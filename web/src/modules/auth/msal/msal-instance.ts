import { PublicClientApplication } from '@azure/msal-browser';
import { env } from '@/shared/config/env';

let cached: PublicClientApplication | null = null;

/** Ne cree l’instance MSAL que si Azure est configure (sinon MSAL plante au chargement). */
export function getMsalInstance(): PublicClientApplication | null {
  const clientId = env.azureClientId?.trim();
  if (!clientId) return null;
  if (!cached) {
    cached = new PublicClientApplication({
      auth: {
        clientId,
        authority: env.azureAuthority?.trim() || 'https://login.microsoftonline.com/common',
        redirectUri: env.azureRedirectUri,
      },
      cache: { cacheLocation: 'localStorage' },
    });
  }
  return cached;
}

export const loginRequest = {
  scopes: ['openid', 'profile', 'email', 'User.Read'],
};
