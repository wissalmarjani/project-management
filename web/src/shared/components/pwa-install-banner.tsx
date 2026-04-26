import { useEffect, useState } from 'react';
import { Button } from '@/shared/ui/button';

type PromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
};

export function PwaInstallBanner() {
  const [deferredPrompt, setDeferredPrompt] = useState<PromptEvent | null>(null);
  const [offline, setOffline] = useState(false);

  useEffect(() => {
    const onBeforeInstall = (event: Event) => {
      event.preventDefault();
      setDeferredPrompt(event as PromptEvent);
    };
    const onOffline = () => setOffline(true);
    const onOnline = () => setOffline(false);

    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    window.addEventListener('offline', onOffline);
    window.addEventListener('online', onOnline);

    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      window.removeEventListener('offline', onOffline);
      window.removeEventListener('online', onOnline);
    };
  }, []);

  const install = async () => {
    if (!deferredPrompt) return;
    await deferredPrompt.prompt();
    await deferredPrompt.userChoice;
    setDeferredPrompt(null);
  };

  if (!deferredPrompt && !offline) return null;

  return (
    <div className="fixed bottom-4 left-4 right-4 z-50 rounded-lg border bg-card p-3 shadow-lg md:left-auto md:w-[380px]">
      <p className="text-sm font-medium">{offline ? 'Mode hors ligne actif' : 'Installer l application mobile (PWA)'}</p>
      <p className="mt-1 text-xs text-muted-foreground">
        {offline ? 'Certaines donnees proviennent du cache local.' : 'Acces rapide, plein ecran et meilleure experience mobile.'}
      </p>
      {deferredPrompt && !offline ? (
        <Button className="mt-3 w-full" onClick={install}>Installer</Button>
      ) : null}
    </div>
  );
}
