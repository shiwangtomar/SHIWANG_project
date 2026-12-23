import type { Request, Response, NextFunction } from 'express';
import type { DecodedIdToken } from 'firebase-admin/auth';
import { and, eq } from 'drizzle-orm';
import { adminAuth } from '../lib/firebase-admin.ts';
import { db } from '../db/index.ts';
import { notifications, tokenTransactions, users } from '../db/schema.ts';
import { verifySessionToken } from '../utils/authCrypto.ts';
import {
  SIGNUP_BONUS_NOTIFICATION_TITLE,
  SIGNUP_BONUS_UTSARANG_TOKENS,
} from '../utils/aiStudioLogic.ts';

const DEFAULT_ADMIN_EMAIL = (process.env['ADMIN_EMAIL'] || 'shiwangtomar727@gmail.com')
  .trim()
  .toLowerCase();

export type DbUser = typeof users.$inferSelect;

export interface AuthRequest extends Request {
  user?: DecodedIdToken;
  dbUser?: DbUser;
}

export async function upsertAuthUser(decoded: DecodedIdToken): Promise<DbUser> {
  const email = (decoded.email || '').trim().toLowerCase();
  const displayName = decoded.name || (email ? email.split('@')[0] : 'CSE Student');
  const isEmailVerified = decoded.email_verified !== false;
  const isBootstrapAdmin = isEmailVerified && email !== '' && email === DEFAULT_ADMIN_EMAIL;
  const now = new Date();

  try {
    // 1. Primary lookup by Firebase UID
    const existingByUid = await db.select().from(users).where(eq(users.uid, decoded.uid)).limit(1);
    if (existingByUid.length > 0) {
      const current = existingByUid[0];
      const nextRole = isBootstrapAdmin ? 'admin' : current.role;
      const [updated] = await db
        .update(users)
        .set({
          email: email || current.email,
          displayName: current.displayName || displayName,
          role: nextRole,
          authProvider: 'google',
          lastLoginAt: now,
          updatedAt: now,
        })
        .where(eq(users.id, current.id))
        .returning();
      return updated;
    }

    // 2. Link existing email/password account with the same verified email to avoid duplicate rows
    if (isEmailVerified && email) {
      const existingByEmail = await db.select().from(users).where(eq(users.email, email)).limit(1);
      if (existingByEmail.length > 0) {
        const current = existingByEmail[0];
        const nextRole = isBootstrapAdmin ? 'admin' : current.role;
        const [linked] = await db
          .update(users)
          .set({
            uid: decoded.uid,
            displayName: current.displayName || displayName,
            role: nextRole,
            authProvider: 'google',
            lastLoginAt: now,
            updatedAt: now,
          })
          .where(eq(users.id, current.id))
          .returning();
        return linked;
      }
    }

    // 3. Create new Google-authenticated user row with 1,000,000 UTSARANG Tokens signup bonus
    const [inserted] = await db
      .insert(users)
      .values({
        uid: decoded.uid,
        email: email || `${decoded.uid}@student.utsarang.local`,
        displayName,
        role: isBootstrapAdmin ? 'admin' : 'student',
        authProvider: 'google',
        lastLoginAt: now,
        btechYear: 2,
        semester: 4,
        graduationYear: new Date().getFullYear() + 2,
        branch: 'CSE (AI & ML)',
        skillLevel: 'Intermediate',
        interests: ['AI & Machine Learning', 'Python', 'DSA & Competitive Programming'],
        preferredTypes: ['certification', 'hackathon', 'event', 'internship'],
        utsarangTokens: SIGNUP_BONUS_UTSARANG_TOKENS,
      })
      .onConflictDoUpdate({
        target: users.uid,
        set: {
          email: email || `${decoded.uid}@student.utsarang.local`,
          authProvider: 'google',
          lastLoginAt: now,
          updatedAt: now,
        },
      })
      .returning();

    const existingGrant = await db
      .select({ id: tokenTransactions.id })
      .from(tokenTransactions)
      .where(
        and(
          eq(tokenTransactions.userId, inserted.id),
          eq(tokenTransactions.reason, 'signup_bonus')
        )
      )
      .limit(1);

    if (existingGrant.length === 0) {
      await db.insert(tokenTransactions).values({
        userId: inserted.id,
        delta: SIGNUP_BONUS_UTSARANG_TOKENS,
        balanceAfter: inserted.utsarangTokens,
        reason: 'signup_bonus',
        modelId: 'utsarang-signup',
        provider: 'utsarang',
        summary: 'Signup Bonus: +1,000,000 UTSARANG Tokens credited on Google Sign-Up',
      });
      await db.insert(notifications).values({
        userId: inserted.id,
        category: 'saved_update',
        title: SIGNUP_BONUS_NOTIFICATION_TITLE,
        message:
          'Welcome to UTSARANG! Your account has been credited with +1,000,000 UTSARANG Tokens upon finishing signup.',
      });
    }

    return inserted;
  } catch (error) {
    console.error('Database user upsert failed:', error);
    throw new Error('Failed to synchronize user account.', { cause: error });
  }
}

async function resolveUserFromToken(token: string): Promise<{
  decoded?: DecodedIdToken;
  dbUser: DbUser;
} | null> {
  // 1. Check server-signed UTSARANG student session token (email/password signup)
  if (token.startsWith('ut.')) {
    const payload = verifySessionToken(token);
    if (!payload) return null;
    const rows = await db.select().from(users).where(eq(users.uid, payload.uid)).limit(1);
    if (rows.length === 0) return null;
    return { dbUser: rows[0] };
  }

  // 2. Verify Firebase Auth ID token (Google sign-in)
  const decoded = await adminAuth.verifyIdToken(token);
  const dbUser = await upsertAuthUser(decoded);
  return { decoded, dbUser };
}

export const SESSION_COOKIE_NAME = 'utsarang_session';

function extractCookieValue(cookieHeader: string | undefined, name: string): string | null {
  if (!cookieHeader) return null;
  const parts = cookieHeader.split(';');
  for (const part of parts) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    if (key === name) {
      try {
        return decodeURIComponent(part.slice(idx + 1).trim());
      } catch {
        return part.slice(idx + 1).trim();
      }
    }
  }
  return null;
}

function extractRequestToken(req: Request): string | null {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const bearer = authHeader.slice('Bearer '.length).trim();
    if (bearer) return bearer;
  }
  const cookieToken = extractCookieValue(req.headers.cookie, SESSION_COOKIE_NAME);
  if (cookieToken && cookieToken.startsWith('ut.')) {
    return cookieToken;
  }
  return null;
}

export const requireAuth = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  const token = extractRequestToken(req);
  if (!token) {
    res.status(401).json({ error: 'Authentication required. Please sign up or sign in to continue.' });
    return;
  }

  try {
    const resolved = await resolveUserFromToken(token);
    if (!resolved) {
      res.status(401).json({ error: 'Invalid or expired authentication session.' });
      return;
    }
    req.user = resolved.decoded;
    req.dbUser = resolved.dbUser;
    next();
  } catch (error) {
    console.error('Authentication token verification failed:', error);
    res.status(401).json({ error: 'Invalid or expired authentication session.' });
  }
};

export const optionalAuth = async (
  req: AuthRequest,
  _res: Response,
  next: NextFunction
): Promise<void> => {
  const token = extractRequestToken(req);
  if (!token) {
    next();
    return;
  }
  try {
    const resolved = await resolveUserFromToken(token);
    if (resolved) {
      req.user = resolved.decoded;
      req.dbUser = resolved.dbUser;
    }
  } catch {
    // Ignore invalid optional tokens
  }
  next();
};

export const requireAdmin = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  await requireAuth(req, res, () => {
    if (!req.dbUser || req.dbUser.role !== 'admin') {
      res.status(403).json({ error: 'Administrator privileges are required for this action.' });
      return;
    }
    next();
  });
};
