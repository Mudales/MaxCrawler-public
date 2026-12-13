// Holds the browser's install prompt so the drawer can offer "install the app".
type BIPEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };
let deferred: BIPEvent | null = null;
const subs = new Set<() => void>();
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); deferred = e as BIPEvent; subs.forEach(f => f()); });
window.addEventListener('appinstalled', () => { deferred = null; subs.forEach(f => f()); });

export const canPrompt = () => !!deferred;
export const onInstallChange = (f: () => void) => { subs.add(f); return () => { subs.delete(f); }; };
export async function promptInstall() {
  if (!deferred) return false;
  await deferred.prompt();
  const r = await deferred.userChoice;
  deferred = null;
  subs.forEach(f => f());
  return r.outcome === 'accepted';
}
export const isStandalone = () =>
  window.matchMedia('(display-mode: standalone)').matches || (navigator as unknown as { standalone?: boolean }).standalone === true;
export const isIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
