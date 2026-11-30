import crypto from 'crypto';
import express, { NextFunction, Request, Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const port = 3000;

app.set('trust proxy', 1);
app.use(express.json({ limit: '16kb' }));

const SESSION_TTL_MS = 24 * 60 * 60 * 1000;

interface SessionRecord {
  expiresAt: number;
}

interface ClaimedCreds {
  salt: Buffer;
  hash: Buffer;
}

const sessions = new Map<string, SessionRecord>();
const loginAttempts = new Map<string, { count: number; resetAt: number }>();
let claimedCreds: ClaimedCreds | null = null;

function getEnvPasscode(): string {
  return (process.env.ADMIN_PASSCODE || '').trim();
}

function getBearerToken(req: Request): string | null {
  const auth = req.headers.authorization;
  if (!auth || !auth.startsWith('Bearer ')) return null;
  const token = auth.slice(7).trim();
  return token.length > 0 ? token : null;
}

function isTokenValid(token: string | null): boolean {
  if (!token) return false;
  const rec = sessions.get(token);
  if (!rec) return false;
  if (Date.now() > rec.expiresAt) {
    sessions.delete(token);
    return false;
  }
  return true;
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
  return entry.count < 10;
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

function requireAdminBearer(req: Request, res: Response, next: NextFunction): void {
  res.setHeader('Cache-Control', 'no-store');
  const token = getBearerToken(req);
  if (!isTokenValid(token)) {
    res.status(401).json({ error: 'No autenticado.' });
    return;
  }
  next();
}

// Admin authentication API routes
app.get('/api/admin/status', (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  const envPass = getEnvPasscode();
  const token = getBearerToken(req);
  res.json({
    authenticated: isTokenValid(token),
    needsSetup: !envPass && !claimedCreds,
  });
});

app.post('/api/admin/claim', (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  const envPass = getEnvPasscode();
  if (envPass || claimedCreds) {
    res.status(409).json({ error: 'La clave de administrador ya está configurada.' });
    return;
  }
  const password = typeof req.body?.password === 'string' ? req.body.password : '';
  if (password.length < 6 || password.length > 128) {
    res.status(400).json({ error: 'Elegí una clave de entre 6 y 128 caracteres.' });
    return;
  }
  const salt = crypto.randomBytes(16);
  const hash = crypto.scryptSync(password, salt, 64);
  claimedCreds = { salt, hash };

  const token = crypto.randomBytes(32).toString('hex');
  sessions.set(token, { expiresAt: Date.now() + SESSION_TTL_MS });
  res.json({ ok: true, token });
});

app.post('/api/admin/login', (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (!checkRateLimit(req)) {
    res.status(429).json({ error: 'Demasiados intentos. Esperá unos minutos.' });
    return;
  }
  const password = typeof req.body?.password === 'string' ? req.body.password : '';
  if (!password || password.length > 128) {
    res.status(400).json({ error: 'Ingresá tu clave.' });
    return;
  }

  const envPass = getEnvPasscode();
  let valid = false;
  if (envPass) {
    valid = timingSafeCompareText(password, envPass);
  } else if (claimedCreds) {
    const derived = crypto.scryptSync(password, claimedCreds.salt, 64);
    valid = crypto.timingSafeEqual(derived, claimedCreds.hash);
  } else {
    res.status(409).json({ error: 'Primero configurá la clave de administrador.' });
    return;
  }

  if (!valid) {
    recordFailedAttempt(req);
    res.status(401).json({ error: 'Clave incorrecta. Revisala e intentá de nuevo.' });
    return;
  }

  clearAttempts(req);
  const token = crypto.randomBytes(32).toString('hex');
  sessions.set(token, { expiresAt: Date.now() + SESSION_TTL_MS });
  res.json({ ok: true, token });
});

app.post('/api/admin/logout', (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  const token = getBearerToken(req);
  if (token) sessions.delete(token);
  res.json({ ok: true });
});

app.get('/api/admin/verify', requireAdminBearer, (_req, res) => {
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
