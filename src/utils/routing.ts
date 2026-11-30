export type CmsTab = 'experiences' | 'hosts';

export type AppRoute =
  | { mode: 'public' }
  | { mode: 'cms'; tab: CmsTab };

export const DEFAULT_CMS_SECRET_PATH = 'estudio-invita-gt';

export function normalizeSecretPath(raw?: string): string {
  const cleaned = (raw ?? '').trim().replace(/^\/+|\/+$/g, '');
  return cleaned.length > 0 ? cleaned : DEFAULT_CMS_SECRET_PATH;
}

export function getCmsSecretPath(): string {
  const envVal =
    typeof import.meta !== 'undefined' &&
    import.meta.env &&
    typeof import.meta.env.VITE_CMS_SECRET_PATH === 'string'
      ? import.meta.env.VITE_CMS_SECRET_PATH
      : undefined;
  return normalizeSecretPath(envVal);
}

export function parseAppRoute(
  urlOrPath: string = typeof window !== 'undefined' ? window.location.href : '/',
  secretPath: string = getCmsSecretPath(),
): AppRoute {
  try {
    let pathname = '/';
    let hash = '';

    if (urlOrPath.startsWith('http://') || urlOrPath.startsWith('https://')) {
      const parsedUrl = new URL(urlOrPath);
      pathname = parsedUrl.pathname;
      hash = parsedUrl.hash;
    } else {
      const parts = urlOrPath.split('#');
      pathname = parts[0] || '/';
      hash = parts[1] ? `#${parts[1]}` : '';
    }

    const cleanPath = pathname.replace(/\/+$/, '') || '/';
    const cleanHash = hash.replace(/^#+/, '').replace(/\/+$/, '');
    const secret = normalizeSecretPath(secretPath);

    // Check pathname or hash for secret path
    const isCmsPath =
      cleanPath === `/${secret}` ||
      cleanPath === `/${secret}/experiencias` ||
      cleanPath === `/${secret}/anfitriones`;

    const isCmsHash =
      cleanHash === secret ||
      cleanHash === `${secret}/experiencias` ||
      cleanHash === `${secret}/anfitriones` ||
      cleanHash === `/${secret}` ||
      cleanHash === `/${secret}/experiencias` ||
      cleanHash === `/${secret}/anfitriones`;

    if (isCmsPath || isCmsHash) {
      const target = isCmsPath ? cleanPath : cleanHash;
      if (target.includes('anfitriones')) {
        return { mode: 'cms', tab: 'hosts' };
      }
      return { mode: 'cms', tab: 'experiences' };
    }

    return { mode: 'public' };
  } catch {
    return { mode: 'public' };
  }
}

export function buildCmsPath(
  tab: CmsTab,
  secretPath: string = getCmsSecretPath(),
): string {
  const secret = normalizeSecretPath(secretPath);
  // Use hash routing for bulletproof static hosting and Vite dev server compatibility
  return tab === 'hosts' ? `/#${secret}/anfitriones` : `/#${secret}/experiencias`;
}
