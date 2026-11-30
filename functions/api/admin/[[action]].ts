interface Env {
  ADMIN_USERNAME?: string;
  ADMIN_PASSCODE?: string;
  HOST_ACCOUNTS?: string;
  SESSION_SECRET?: string;
}

type UserRole = 'admin' | 'host';

interface AuthSession {
  role: UserRole;
  username: string;
  label: string;
  hostId?: string;
}

interface EnvHostAccount {
  username: string;
  password: string;
  hostId: string;
  label?: string;
}

const SESSION_TTL_MS = 24 * 60 * 60 * 1000;
const encoder = new TextEncoder();
const decoder = new TextDecoder();

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });
}

function toBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(str: string): Uint8Array<ArrayBuffer> | null {
  try {
    const padded = str.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((str.length + 3) % 4);
    const binary = atob(padded);
    const bytes = new Uint8Array(new ArrayBuffer(binary.length));
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes;
  } catch {
    return null;
  }
}

async function timingSafeEqualStrings(a: string, b: string): Promise<boolean> {
  const [hashA, hashB] = await Promise.all([
    crypto.subtle.digest('SHA-256', encoder.encode(a)),
    crypto.subtle.digest('SHA-256', encoder.encode(b)),
  ]);
  const bytesA = new Uint8Array(hashA);
  const bytesB = new Uint8Array(hashB);
  let diff = 0;
  for (let i = 0; i < bytesA.length; i++) {
    diff |= bytesA[i] ^ bytesB[i];
  }
  return diff === 0;
}

function getEnvHostAccounts(env: Env): EnvHostAccount[] {
  const raw = (env.HOST_ACCOUNTS || '').trim();
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is EnvHostAccount =>
        Boolean(item) &&
        typeof item.username === 'string' &&
        typeof item.password === 'string' &&
        typeof item.hostId === 'string' &&
        item.username.trim().length > 0 &&
        item.password.length > 0 &&
        item.hostId.trim().length > 0,
    );
  } catch {
    return [];
  }
}

async function getSigningKey(env: Env): Promise<CryptoKey | null> {
  const passcode = (env.ADMIN_PASSCODE || '').trim();
  const hostsRaw = (env.HOST_ACCOUNTS || '').trim();
  const rawSecret = (env.SESSION_SECRET || '').trim();
  if (!passcode && !hostsRaw && !rawSecret) return null;

  const keySource = rawSecret || `invita-pages-session:${passcode}:${hostsRaw}`;
  const digest = await crypto.subtle.digest('SHA-256', encoder.encode(keySource));
  return crypto.subtle.importKey(
    'raw',
    digest,
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign', 'verify'],
  );
}

async function issueToken(env: Env, session: AuthSession): Promise<string | null> {
  const key = await getSigningKey(env);
  if (!key) return null;

  const payloadObj = {
    exp: Date.now() + SESSION_TTL_MS,
    jti: crypto.randomUUID(),
    session,
  };
  const payloadB64 = toBase64Url(encoder.encode(JSON.stringify(payloadObj)));
  const sigBuf = await crypto.subtle.sign('HMAC', key, encoder.encode(payloadB64));
  const sigB64 = toBase64Url(new Uint8Array(sigBuf));
  return `${payloadB64}.${sigB64}`;
}

async function verifyBearerToken(request: Request, env: Env): Promise<AuthSession | null> {
  const auth = request.headers.get('Authorization') || '';
  if (!auth.startsWith('Bearer ')) return null;
  const token = auth.slice(7).trim();
  const dot = token.indexOf('.');
  if (dot <= 0) return null;

  const payloadB64 = token.slice(0, dot);
  const sigB64 = token.slice(dot + 1);
  const sigBytes = fromBase64Url(sigB64);
  const payloadBytes = fromBase64Url(payloadB64);
  if (!sigBytes || !payloadBytes) return null;

  const key = await getSigningKey(env);
  if (!key) return null;

  const sigValid = await crypto.subtle.verify('HMAC', key, sigBytes, encoder.encode(payloadB64));
  if (!sigValid) return null;

  try {
    const parsed = JSON.parse(decoder.decode(payloadBytes)) as {
      exp?: unknown;
      session?: AuthSession;
    };
    if (typeof parsed.exp !== 'number' || Date.now() > parsed.exp) return null;
    if (!parsed.session || (parsed.session.role !== 'admin' && parsed.session.role !== 'host')) {
      return null;
    }
    return parsed.session;
  } catch {
    return null;
  }
}

export async function onRequest(context: {
  request: Request;
  env: Env;
  params: { action?: string | string[] };
}): Promise<Response> {
  const { request, env, params } = context;
  const actionParts = Array.isArray(params.action)
    ? params.action
    : params.action
      ? [params.action]
      : [];
  const route = actionParts.join('/');
  const method = request.method.toUpperCase();
  const envPass = (env.ADMIN_PASSCODE || '').trim();
  const adminUser = (env.ADMIN_USERNAME || 'admin').trim().toLowerCase() || 'admin';
  const hostAccounts = getEnvHostAccounts(env);
  const hasAnyAuthConfigured = Boolean(envPass || hostAccounts.length > 0);

  if (route === 'status' && method === 'GET') {
    const session = hasAnyAuthConfigured ? await verifyBearerToken(request, env) : null;
    return jsonResponse({
      authenticated: Boolean(session),
      session,
      needsSetup: false,
      configured: hasAnyAuthConfigured,
    });
  }

  if (route === 'login' && method === 'POST') {
    if (!hasAnyAuthConfigured) {
      return jsonResponse(
        {
          error:
            'Falta configurar ADMIN_PASSCODE o HOST_ACCOUNTS en Cloudflare Pages (Settings → Environment variables).',
        },
        503,
      );
    }

    let body: { username?: unknown; password?: unknown } = {};
    try {
      body = (await request.json()) as { username?: unknown; password?: unknown };
    } catch {
      return jsonResponse({ error: 'Solicitud inválida.' }, 400);
    }

    const rawUsername = typeof body.username === 'string' ? body.username.trim().toLowerCase() : '';
    const password = typeof body.password === 'string' ? body.password : '';
    if (!rawUsername || !password || rawUsername.length > 64 || password.length > 128) {
      return jsonResponse({ error: 'Ingresá tu usuario y tu clave.' }, 400);
    }

    let matchedSession: AuthSession | null = null;

    if (envPass && rawUsername === adminUser && (await timingSafeEqualStrings(password, envPass))) {
      matchedSession = {
        role: 'admin',
        username: adminUser,
        label: 'Administrador INVITÁ',
      };
    }

    if (!matchedSession) {
      for (const acc of hostAccounts) {
        if (
          acc.username.trim().toLowerCase() === rawUsername &&
          (await timingSafeEqualStrings(password, acc.password))
        ) {
          matchedSession = {
            role: 'host',
            username: acc.username.trim().toLowerCase(),
            label: acc.label?.trim() || acc.username.trim(),
            hostId: acc.hostId.trim(),
          };
          break;
        }
      }
    }

    if (!matchedSession) {
      return jsonResponse({ error: 'Usuario o clave incorrectos.' }, 401);
    }

    const token = await issueToken(env, matchedSession);
    if (!token) {
      return jsonResponse({ error: 'No se pudo generar la sesión.' }, 500);
    }
    return jsonResponse({ ok: true, token, session: matchedSession });
  }

  if (route === 'claim' && method === 'POST') {
    if (hasAnyAuthConfigured) {
      return jsonResponse({ error: 'La cuenta principal ya está configurada.' }, 409);
    }
    return jsonResponse(
      {
        error:
          'Configurá ADMIN_PASSCODE o HOST_ACCOUNTS en Cloudflare Pages (Settings → Environment variables).',
      },
      503,
    );
  }

  if (route === 'logout' && method === 'POST') {
    return jsonResponse({ ok: true });
  }

  if (route === 'verify' && method === 'GET') {
    const session = hasAnyAuthConfigured ? await verifyBearerToken(request, env) : null;
    if (!session) {
      return jsonResponse({ error: 'No autenticado.' }, 401);
    }
    return jsonResponse({ ok: true, session });
  }

  if (route === 'host-accounts' && method === 'GET') {
    const session = hasAnyAuthConfigured ? await verifyBearerToken(request, env) : null;
    if (!session) return jsonResponse({ error: 'No autenticado.' }, 401);
    if (session.role !== 'admin') return jsonResponse({ error: 'Permisos insuficientes.' }, 403);

    return jsonResponse({
      accounts: hostAccounts.map((a) => ({
        hostId: a.hostId.trim(),
        username: a.username.trim().toLowerCase(),
        label: a.label?.trim() || a.username.trim(),
        source: 'env' as const,
      })),
    });
  }

  if (route === 'host-accounts' && method === 'POST') {
    const session = hasAnyAuthConfigured ? await verifyBearerToken(request, env) : null;
    if (!session) return jsonResponse({ error: 'No autenticado.' }, 401);
    if (session.role !== 'admin') return jsonResponse({ error: 'Permisos insuficientes.' }, 403);

    return jsonResponse(
      {
        error:
          'En Cloudflare Pages las cuentas de anfitriones se configuran en la variable HOST_ACCOUNTS (Settings → Environment variables).',
      },
      501,
    );
  }

  return jsonResponse({ error: 'Ruta no encontrada.' }, 404);
}
