import crypto from 'node:crypto';

const EPHEMERAL_FALLBACK_SECRET = crypto.randomBytes(32).toString('hex');
const MAX_PASSWORD_LENGTH = 128;
let cachedDerivedSecret: string | null = null;

function getSigningSecret(): string {
  const explicit = process.env['SESSION_SECRET']?.trim();
  if (explicit) return explicit;

  if (cachedDerivedSecret) return cachedDerivedSecret;

  const runtimeMaterial = [
    process.env['SQL_PASSWORD'] || '',
    process.env['SQL_DB_NAME'] || '',
    process.env['SQL_USER'] || '',
    process.env['GEMINI_API_KEY'] || '',
  ]
    .map((v) => v.trim())
    .filter(Boolean);

  if (runtimeMaterial.length > 0) {
    cachedDerivedSecret = crypto
      .createHmac('sha256', 'utsarang-session-signing-v1')
      .update(runtimeMaterial.join('|'))
      .digest('hex');
    return cachedDerivedSecret;
  }

  return EPHEMERAL_FALLBACK_SECRET;
}

export function hashPassword(password: string): string {
  if (!password || password.length > MAX_PASSWORD_LENGTH) {
    throw new Error('Password length is out of allowed bounds.');
  }
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  if (!password || password.length > MAX_PASSWORD_LENGTH || !storedHash) {
    return false;
  }
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, expectedHex] = parts;
  if (!salt || !expectedHex || expectedHex.length !== 128 || !/^[0-9a-fA-F]+$/.test(expectedHex)) {
    return false;
  }
  const derived = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(expectedHex, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

export interface SessionTokenPayload {
  uid: string;
  email: string;
  exp: number;
}

export function signSessionToken(uid: string, email: string, ttlSeconds = 60 * 60 * 24 * 7): string {
  const payload: SessionTokenPayload = {
    uid,
    email,
    exp: Math.floor(Date.now() / 1000) + ttlSeconds,
  };
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto
    .createHmac('sha256', getSigningSecret())
    .update(encoded)
    .digest('base64url');
  return `ut.${encoded}.${sig}`;
}

export function verifySessionToken(token: string): SessionTokenPayload | null {
  if (!token || !token.startsWith('ut.')) return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [, encoded, sig] = parts;
  if (!encoded || !sig) return null;

  const expectedSig = crypto
    .createHmac('sha256', getSigningSecret())
    .update(encoded)
    .digest('base64url');

  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }

  try {
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as SessionTokenPayload;
    if (!parsed.uid || !parsed.email || typeof parsed.exp !== 'number') return null;
    if (parsed.exp < Math.floor(Date.now() / 1000)) return null;
    return parsed;
  } catch {
    return null;
  }
}
