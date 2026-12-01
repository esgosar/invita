export type CmsTab = 'experiences' | 'hosts';

export type AppRoute =
  | { mode: 'public'; query?: string }
  | { mode: 'experience'; id: string }
  | { mode: 'host'; id: string }
  | { mode: 'booking'; codigo: string }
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
    let search = '';
    let hash = '';

    if (urlOrPath.startsWith('http://') || urlOrPath.startsWith('https://')) {
      const parsedUrl = new URL(urlOrPath);
      pathname = parsedUrl.pathname;
      search = parsedUrl.search;
      hash = parsedUrl.hash;
    } else {
      const [beforeHash, hashPart] = urlOrPath.split('#');
      const [pathPart, searchPart] = (beforeHash || '/').split('?');
      pathname = pathPart || '/';
      search = searchPart ? `?${searchPart}` : '';
      hash = hashPart ? `#${hashPart}` : '';
    }

    const cleanPath = pathname.replace(/\/+$/, '') || '/';
    const cleanHash = hash.replace(/^#+/, '').replace(/\/+$/, '');
    const secret = normalizeSecretPath(secretPath);
    const params = new URLSearchParams(search);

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

    if (cleanPath === '/mi-reserva') {
      return {
        mode: 'booking',
        codigo: (params.get('codigo') || '').trim(),
      };
    }

    if (cleanPath === '/anfitrion') {
      return {
        mode: 'host',
        id: (params.get('id') || '').trim(),
      };
    }

    if (cleanPath === '/experiencia' || cleanPath === '/experiencia.html') {
      return {
        mode: 'experience',
        id: (params.get('id') || '').trim(),
      };
    }

    const q = (params.get('q') || '').trim();
    return q ? { mode: 'public', query: q } : { mode: 'public' };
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

export function buildExperiencePath(experienceId: string): string {
  const cleanId = experienceId.trim();
  return `/experiencia?id=${encodeURIComponent(cleanId)}`;
}

export function buildBookingPath(codigo = ''): string {
  const clean = codigo.trim();
  return clean ? `/mi-reserva?codigo=${encodeURIComponent(clean)}` : '/mi-reserva';
}

export function buildHostPath(hostId: string): string {
  return `/anfitrion?id=${encodeURIComponent(hostId.trim())}`;
}

export function buildPublicSearchPath(query: string): string {
  const trimmed = query.trim();
  return trimmed ? `/?q=${encodeURIComponent(trimmed)}` : '/';
}
