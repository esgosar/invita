/**
 * Cuentas de acceso de anfitriones.
 *
 * Hay dos orígenes:
 *  - "env": la variable HOST_ACCOUNTS (usuario + clave fijos en Cloudflare).
 *  - "db":  cuentas creadas desde el panel, guardadas en la base con la clave cifrada.
 *
 * El admin puede vincular cualquier cuenta a cualquier anfitrión. Para las
 * cuentas "env" el vínculo se guarda en la base (sin clave) y tiene prioridad
 * sobre el hostId de HOST_ACCOUNTS.
 */

export interface EnvHostAccount {
  username: string;
  password: string;
  hostId: string;
  label?: string;
}

export interface StoredAccount {
  username: string;
  hostId: string;
  label?: string;
  /** Sin salt/hash: es un vínculo de una cuenta de HOST_ACCOUNTS. */
  salt?: string;
  hash?: string;
}

export interface AccountStore {
  listAccounts(): Promise<StoredAccount[]>;
  getAccount(username: string): Promise<StoredAccount | null>;
  putAccount(account: StoredAccount): Promise<void>;
  deleteAccount(username: string): Promise<void>;
}

export interface AccountSummary {
  username: string;
  hostId: string;
  label: string;
  source: 'env' | 'db';
}

const PBKDF2_ITERATIONS = 100_000;
const encoder = new TextEncoder();

export function normalizeUsername(raw: string): string {
  return String(raw || '').trim().toLowerCase();
}

export function parseEnvHostAccounts(raw: string | undefined): EnvHostAccount[] {
  const text = (raw || '').trim();
  if (!text) return [];
  try {
    const parsed = JSON.parse(text);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is EnvHostAccount =>
        Boolean(item) &&
        typeof item.username === 'string' &&
        typeof item.password === 'string' &&
        typeof item.hostId === 'string' &&
        item.username.trim().length > 0 &&
        item.password.length > 0,
    );
  } catch {
    return [];
  }
}

function toHex(bytes: Uint8Array): string {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

function fromHex(hex: string): Uint8Array<ArrayBuffer> {
  const out = new Uint8Array(new ArrayBuffer(hex.length / 2));
  for (let i = 0; i < out.length; i++) out[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  return out;
}

async function derive(password: string, salt: Uint8Array<ArrayBuffer>): Promise<string> {
  const key = await crypto.subtle.importKey('raw', encoder.encode(password), 'PBKDF2', false, [
    'deriveBits',
  ]);
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', hash: 'SHA-256', salt, iterations: PBKDF2_ITERATIONS },
    key,
    256,
  );
  return toHex(new Uint8Array(bits));
}

export async function hashPassword(password: string): Promise<{ salt: string; hash: string }> {
  const salt = new Uint8Array(new ArrayBuffer(16));
  crypto.getRandomValues(salt);
  return { salt: toHex(salt), hash: await derive(password, salt) };
}

async function sameText(a: string, b: string): Promise<boolean> {
  const [ha, hb] = await Promise.all([
    crypto.subtle.digest('SHA-256', encoder.encode(a)),
    crypto.subtle.digest('SHA-256', encoder.encode(b)),
  ]);
  const x = new Uint8Array(ha);
  const y = new Uint8Array(hb);
  let diff = 0;
  for (let i = 0; i < x.length; i++) diff |= x[i] ^ y[i];
  return diff === 0;
}

/** Todas las cuentas (HOST_ACCOUNTS + base), con el anfitrión vinculado actual. */
export async function listAllAccounts(
  env: EnvHostAccount[],
  store: AccountStore | null,
): Promise<AccountSummary[]> {
  const stored = store ? await store.listAccounts() : [];
  const byUser = new Map(stored.map((a) => [normalizeUsername(a.username), a]));
  const out: AccountSummary[] = [];
  const seen = new Set<string>();
  for (const e of env) {
    const username = normalizeUsername(e.username);
    if (seen.has(username)) continue;
    seen.add(username);
    const link = byUser.get(username);
    out.push({
      username,
      hostId: (link ? link.hostId : e.hostId || '').trim(),
      label: e.label?.trim() || username,
      source: 'env',
    });
  }
  for (const a of stored) {
    const username = normalizeUsername(a.username);
    if (seen.has(username) || !a.hash) continue;
    seen.add(username);
    out.push({ username, hostId: a.hostId, label: a.label || username, source: 'db' });
  }
  return out.sort((a, b) => a.username.localeCompare(b.username));
}

/** Verifica usuario y clave de un anfitrión. Devuelve la cuenta o null. */
export async function verifyHostLogin(
  rawUsername: string,
  password: string,
  env: EnvHostAccount[],
  store: AccountStore | null,
): Promise<AccountSummary | null> {
  const username = normalizeUsername(rawUsername);
  if (!username || !password) return null;
  let stored: StoredAccount | null = null;
  try {
    stored = store ? await store.getAccount(username) : null;
  } catch {
    stored = null; // sin base: se usan sólo las cuentas de HOST_ACCOUNTS
  }

  const envAcc = env.find((e) => normalizeUsername(e.username) === username);
  if (envAcc) {
    if (!(await sameText(password, envAcc.password))) return null;
    const hostId = (stored ? stored.hostId : envAcc.hostId || '').trim();
    if (!hostId) return null; // cuenta desvinculada
    return {
      username,
      hostId,
      label: (stored?.label || envAcc.label || username).trim(),
      source: 'env',
    };
  }

  if (stored?.hash && stored.salt) {
    const hash = await derive(password, fromHex(stored.salt));
    if (!(await sameText(hash, stored.hash)) || !stored.hostId) return null;
    return { username, hostId: stored.hostId, label: stored.label || username, source: 'db' };
  }
  return null;
}
