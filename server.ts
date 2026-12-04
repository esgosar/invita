import crypto from 'crypto';
import express, { type NextFunction, type Request, type Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { verifyHostLogin } from './shared/accounts';
import { handleInvitaApi } from './shared/invitaApi';
import { createMemoryStore } from './shared/memoryStore';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const port = 3000;

app.set('trust proxy', 1);

// API de datos, imágenes y reservas (la misma que usa Cloudflare Pages con D1).
// En desarrollo se guarda en .data/invita-dev.json.
const DEV_DATA_FILE = path.resolve(__dirname, '.data', 'invita-dev.json');
const devStore = createMemoryStore({
  load: () => {
    try {
      return JSON.parse(fs.readFileSync(DEV_DATA_FILE, 'utf8'));
    } catch {
      return null;
    }
  },
  save: (data) => {
    fs.mkdirSync(path.dirname(DEV_DATA_FILE), { recursive: true });
    fs.writeFileSync(DEV_DATA_FILE, JSON.stringify(data));
  },
});

app.use(['/api/data', '/api/img', '/api/reservas', '/api/cuentas', '/api/intereses'], async (req, res, next) => {
  try {
    const chunks: Buffer[] = [];
    let size = 0;
    for await (const chunk of req) {
      size += chunk.length;
      if (size > 25 * 1024 * 1024) {
        res.status(413).json({ error: 'La solicitud es demasiado grande.' });
        return;
      }
      chunks.push(chunk as Buffer);
    }
    const headers = new Headers();
    for (const [k, v] of Object.entries(req.headers)) {
      if (typeof v === 'string') headers.set(k, v);
    }
    const hasBody = !['GET', 'HEAD'].includes(req.method);
    const request = new globalThis.Request(`http://${req.headers.host || 'localhost'}${req.originalUrl}`, {
      method: req.method,
      headers,
      body: hasBody ? Buffer.concat(chunks) : undefined,
    });
    const response = await handleInvitaApi(request, {
      store: devStore,
      getSession: async (r) => {
        const auth = r.headers.get('authorization') || '';
        return getSessionForToken(auth.startsWith('Bearer ') ? auth.slice(7).trim() : null);
      },
      envAccounts: getEnvHostAccounts(),
    });
    if (!response) {
      next();
      return;
    }
    res.status(response.status);
    response.headers.forEach((value, key) => res.setHeader(key, value));
    res.send(Buffer.from(await response.arrayBuffer()));
  } catch (err) {
    next(err);
  }
});

app.use(express.json({ limit: '16kb' }));

const SESSION_TTL_MS = 24 * 60 * 60 * 1000;

type UserRole = 'admin' | 'host';

interface AuthSession {
  role: UserRole;
  username: string;
  label: string;
  hostId?: string;
}

interface SessionRecord {
  expiresAt: number;
  session: AuthSession;
}

interface ClaimedCreds {
  username: string;
  salt: Buffer;
  hash: Buffer;
}

interface EnvHostAccount {
  username: string;
  password: string;
  hostId: string;
  label?: string;
}

interface RuntimeHostAccount {
  username: string;
  hostId: string;
  label: string;
  salt: Buffer;
  hash: Buffer;
}

const sessions = new Map<string, SessionRecord>();
const loginAttempts = new Map<string, { count: number; resetAt: number }>();
let claimedCreds: ClaimedCreds | null = null;
const runtimeHostAccounts = new Map<string, RuntimeHostAccount>(); // keyed by hostId

function getAdminUsername(): string {
  return (process.env.ADMIN_USERNAME || 'admin').trim().toLowerCase() || 'admin';
}

function getEnvPasscode(): string {
  return (process.env.ADMIN_PASSCODE || '').trim();
}

function getEnvHostAccounts(): EnvHostAccount[] {
  const raw = (process.env.HOST_ACCOUNTS || '').trim();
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

function getBearerToken(req: Request): string | null {
  const auth = req.headers.authorization;
  if (!auth || !auth.startsWith('Bearer ')) return null;
  const token = auth.slice(7).trim();
  return token.length > 0 ? token : null;
}

function getSessionForToken(token: string | null): AuthSession | null {
  if (!token) return null;
  const rec = sessions.get(token);
  if (!rec) return null;
  if (Date.now() > rec.expiresAt) {
    sessions.delete(token);
    return null;
  }
  return rec.session;
}

function timingSafeCompareText(a: string, b: string): boolean {
  const ha = crypto.createHash('sha256').update(a, 'utf8').digest();
  const hb = crypto.createHash('sha256').update(b, 'utf8').digest();
  return crypto.timingSafeEqual(ha, hb);
}

function checkRateLimit(req: Request): boolean {
  const ip = req.ip || 'local';
  const now = Date.now();
  const entry = loginAttempts.get(ip);
  if (!entry || now > entry.resetAt) {
    return true;
  }
  return entry.count < 12;
}

function recordFailedAttempt(req: Request): void {
  const ip = req.ip || 'local';
  const now = Date.now();
  const entry = loginAttempts.get(ip);
  if (!entry || now > entry.resetAt) {
    loginAttempts.set(ip, { count: 1, resetAt: now + 5 * 60 * 1000 });
  } else {
    entry.count += 1;
  }
}

function clearAttempts(req: Request): void {
  loginAttempts.delete(req.ip || 'local');
}

function requireAuth(role?: UserRole) {
  return (req: Request, res: Response, next: NextFunction): void => {
    res.setHeader('Cache-Control', 'no-store');
    const session = getSessionForToken(getBearerToken(req));
    if (!session) {
      res.status(401).json({ error: 'No autenticado.' });
      return;
    }
    if (role && session.role !== role) {
      res.status(403).json({ error: 'Permisos insuficientes.' });
      return;
    }
    (req as Request & { authSession?: AuthSession }).authSession = session;
    next();
  };
}

// Auth endpoints
app.get('/api/admin/status', (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  const envPass = getEnvPasscode();
  const envHosts = getEnvHostAccounts();
  const session = getSessionForToken(getBearerToken(req));
  res.json({
    authenticated: Boolean(session),
    session: session || null,
    needsSetup: !envPass && !claimedCreds && envHosts.length === 0 && runtimeHostAccounts.size === 0,
    configured: true,
  });
});

app.post('/api/admin/claim', (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  const envPass = getEnvPasscode();
  if (envPass || claimedCreds) {
    res.status(409).json({ error: 'La cuenta principal ya está configurada.' });
    return;
  }
  const username =
    typeof req.body?.username === 'string' && req.body.username.trim()
      ? req.body.username.trim().toLowerCase()
      : getAdminUsername();
  const password = typeof req.body?.password === 'string' ? req.body.password : '';
  if (username.length < 2 || username.length > 64) {
    res.status(400).json({ error: 'Ingresá un usuario válido (mínimo 2 caracteres).' });
    return;
  }
  if (password.length < 6 || password.length > 128) {
    res.status(400).json({ error: 'Elegí una clave de entre 6 y 128 caracteres.' });
    return;
  }

  const salt = crypto.randomBytes(16);
  const hash = crypto.scryptSync(password, salt, 64);
  claimedCreds = { username, salt, hash };

  const session: AuthSession = {
    role: 'admin',
    username,
    label: 'Administrador INVITÁ',
  };
  const token = crypto.randomBytes(32).toString('hex');
  sessions.set(token, { expiresAt: Date.now() + SESSION_TTL_MS, session });
  res.json({ ok: true, token, session });
});

app.post('/api/admin/login', async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (!checkRateLimit(req)) {
    res.status(429).json({ error: 'Demasiados intentos. Esperá unos minutos.' });
    return;
  }

  const rawUsername = typeof req.body?.username === 'string' ? req.body.username.trim().toLowerCase() : '';
  const password = typeof req.body?.password === 'string' ? req.body.password : '';
  if (!rawUsername || !password || rawUsername.length > 64 || password.length > 128) {
    res.status(400).json({ error: 'Ingresá tu usuario y tu clave.' });
    return;
  }

  const envPass = getEnvPasscode();
  const adminUser = getAdminUsername();
  let matchedSession: AuthSession | null = null;

  // 1. Check Admin account
  if (envPass && rawUsername === adminUser && timingSafeCompareText(password, envPass)) {
    matchedSession = {
      role: 'admin',
      username: adminUser,
      label: 'Administrador INVITÁ',
    };
  } else if (!envPass && claimedCreds && rawUsername === claimedCreds.username) {
    const derived = crypto.scryptSync(password, claimedCreds.salt, 64);
    if (crypto.timingSafeEqual(derived, claimedCreds.hash)) {
      matchedSession = {
        role: 'admin',
        username: claimedCreds.username,
        label: 'Administrador INVITÁ',
      };
    }
  }

  // 2. Check Runtime Host Accounts (created by admin in panel)
  if (!matchedSession) {
    for (const acc of runtimeHostAccounts.values()) {
      if (acc.username === rawUsername) {
        const derived = crypto.scryptSync(password, acc.salt, 64);
        if (crypto.timingSafeEqual(derived, acc.hash)) {
          matchedSession = {
            role: 'host',
            username: acc.username,
            label: acc.label,
            hostId: acc.hostId,
          };
        }
        break;
      }
    }
  }

  // 3. Check Environment Host Accounts (HOST_ACCOUNTS)
  // 3. HOST_ACCOUNTS + cuentas creadas/vinculadas desde el panel (misma lógica que Cloudflare)
  if (!matchedSession) {
    const acc = await verifyHostLogin(rawUsername, password, getEnvHostAccounts(), devStore);
    if (acc) {
      matchedSession = { role: 'host', username: acc.username, label: acc.label, hostId: acc.hostId };
    }
  }

  if (!matchedSession) {
    recordFailedAttempt(req);
    res.status(401).json({ error: 'Usuario o clave incorrectos.' });
    return;
  }

  clearAttempts(req);
  const token = crypto.randomBytes(32).toString('hex');
  sessions.set(token, { expiresAt: Date.now() + SESSION_TTL_MS, session: matchedSession });
  res.json({ ok: true, token, session: matchedSession });
});

app.post('/api/admin/logout', (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  const token = getBearerToken(req);
  if (token) sessions.delete(token);
  res.json({ ok: true });
});

app.get('/api/admin/verify', requireAuth(), (req, res) => {
  const session = (req as Request & { authSession?: AuthSession }).authSession;
  res.json({ ok: true, session });
});

// Admin-only host credential management
app.get('/api/admin/host-accounts', requireAuth('admin'), (_req, res) => {
  const accounts = [
    ...Array.from(runtimeHostAccounts.values()).map((a) => ({
      hostId: a.hostId,
      username: a.username,
      label: a.label,
      source: 'runtime' as const,
    })),
    ...getEnvHostAccounts().map((a) => ({
      hostId: a.hostId.trim(),
      username: a.username.trim().toLowerCase(),
      label: a.label?.trim() || a.username.trim(),
      source: 'env' as const,
    })),
  ];
  res.json({ accounts });
});

app.post('/api/admin/host-accounts', requireAuth('admin'), (req, res) => {
  const hostId = typeof req.body?.hostId === 'string' ? req.body.hostId.trim() : '';
  const username = typeof req.body?.username === 'string' ? req.body.username.trim().toLowerCase() : '';
  const password = typeof req.body?.password === 'string' ? req.body.password : '';
  const label = typeof req.body?.label === 'string' ? req.body.label.trim() : username;

  if (!hostId || username.length < 2 || username.length > 64 || !/^[a-z0-9._-]+$/.test(username)) {
    res.status(400).json({ error: 'El usuario debe tener entre 2 y 64 caracteres (letras, números, punto, guion o guion bajo).' });
    return;
  }
  if (username === getAdminUsername() || (claimedCreds && username === claimedCreds.username)) {
    res.status(409).json({ error: 'Ese nombre de usuario está reservado para el administrador.' });
    return;
  }
  if (password.length < 6 || password.length > 128) {
    res.status(400).json({ error: 'La clave debe tener entre 6 y 128 caracteres.' });
    return;
  }

  for (const existing of runtimeHostAccounts.values()) {
    if (existing.username === username && existing.hostId !== hostId) {
      res.status(409).json({ error: 'Ese usuario ya está asignado a otro anfitrión.' });
      return;
    }
  }
  for (const envAcc of getEnvHostAccounts()) {
    if (envAcc.username.trim().toLowerCase() === username && envAcc.hostId.trim() !== hostId) {
      res.status(409).json({ error: 'Ese usuario ya está en HOST_ACCOUNTS para otro anfitrión.' });
      return;
    }
  }

  const salt = crypto.randomBytes(16);
  const hash = crypto.scryptSync(password, salt, 64);
  runtimeHostAccounts.set(hostId, {
    hostId,
    username,
    label: label || username,
    salt,
    hash,
  });

  res.status(201).json({
    ok: true,
    account: { hostId, username, label: label || username, source: 'runtime' as const },
  });
});

app.delete('/api/admin/host-accounts/:hostId', requireAuth('admin'), (req, res) => {
  const hostId = String(req.params.hostId || '').trim();
  if (hostId) {
    runtimeHostAccounts.delete(hostId);
  }
  res.json({ ok: true });
});

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`INVITÁ server running at http://0.0.0.0:${port}`);
  });
}

startServer();
