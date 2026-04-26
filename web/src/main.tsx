import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { MsalProvider } from '@azure/msal-react';
import { AppRouter } from '@/app/router';
import { getMsalInstance } from '@/modules/auth/msal/msal-instance';
import { PwaInstallBanner } from '@/shared/components/pwa-install-banner';
import '@/styles/globals.css';

/** Service worker uniquement en build prod (evite erreurs / comportements bizarres en `npm run dev`). */
if (import.meta.env.PROD) {
  void import('virtual:pwa-register').then(({ registerSW }) => registerSW({ immediate: true }));
}

function AppShell() {
  return (
    <BrowserRouter>
      <AppRouter />
      <PwaInstallBanner />
    </BrowserRouter>
  );
}

const msal = getMsalInstance();

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    {msal ? (
      <MsalProvider instance={msal}>
        <AppShell />
      </MsalProvider>
    ) : (
      <AppShell />
    )}
  </React.StrictMode>,
);
