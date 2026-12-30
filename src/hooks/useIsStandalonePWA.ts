import {useEffect, useState} from 'react';

const COMPACT_MEDIA_QUERY = '(max-width: 767px)';
const STANDALONE_MEDIA_QUERY = '(display-mode: standalone)';

function checkStandalone(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    window.matchMedia(STANDALONE_MEDIA_QUERY).matches ||
    (window.navigator as unknown as {standalone?: boolean}).standalone === true
  );
}

function checkCompactViewport(): boolean {
  if (typeof window === 'undefined') return false;
  return window.matchMedia(COMPACT_MEDIA_QUERY).matches;
}

/**
 * Tracks whether the app is running inside an installed standalone PWA
 * and whether the current viewport is a compact mobile screen (< 768px).
 */
export function useIsStandalonePWA() {
  const [isStandalone, setIsStandalone] = useState<boolean>(checkStandalone);
  const [isCompactViewport, setIsCompactViewport] = useState<boolean>(checkCompactViewport);

  useEffect(() => {
    const standaloneMql = window.matchMedia(STANDALONE_MEDIA_QUERY);
    const compactMql = window.matchMedia(COMPACT_MEDIA_QUERY);

    const sync = () => {
      setIsStandalone(checkStandalone());
      setIsCompactViewport(compactMql.matches);
    };

    sync();
    standaloneMql.addEventListener('change', sync);
    compactMql.addEventListener('change', sync);
    window.addEventListener('appinstalled', sync);

    return () => {
      standaloneMql.removeEventListener('change', sync);
      compactMql.removeEventListener('change', sync);
      window.removeEventListener('appinstalled', sync);
    };
  }, []);

  return {
    isStandalone,
    isCompactViewport,
    isNativeMobile: isCompactViewport,
  };
}
