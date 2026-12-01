/**
 * Sesiones firmadas (HMAC) para Cloudflare Pages Functions.
 * Lo usan el login (/api/admin) y la API de datos y reservas.
 */
import type { D1Database } from './d1Store';

export interface Env {
  ADMIN_USERNAME?: string;
  ADMIN_PASSCODE?: string;
  HOST_ACCOUNTS?: string;
  SESSION_SECRET?: string;
  /** Binding D1 con la base de datos de INVITÁ. */
  DB?: D1Database;
}

export type UserRole = 'admin' | 'host';

export interface AuthSession {
  role: UserRole;
  username: string;
  label: string;
  hostId?: string;
}


const encoder = new TextEncoder();
const decoder = new TextDecoder();

export function toBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function fromBase64Url(str: string): Uint8Array<ArrayBuffer> | null {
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

export async function getSigningKey(env: Env): Promise<CryptoKey | null> {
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

export async function verifyBearerToken(request: Request, env: Env): Promise<AuthSession | null> {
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
