import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { and, asc, desc, eq, gte, inArray, isNull, notLike, or, sql } from 'drizzle-orm';
import { createServer as createViteServer } from 'vite';
import crypto from 'node:crypto';
import { GoogleGenAI, Type } from '@google/genai';
import { db } from './src/db/index.ts';
import {
  bookmarks,
  categories,
  codingContests,
  contestAlerts,
  discoveryJobs,
  freelanceGigs,
  hackathonTeamMembers,
  hackathonTeamMessages,
  hackathonTeams,
  meetRoomMessages,
  meetRoomParticipants,
  meetRooms,
  meetSignals,
  notifications,
  opportunities,
  quizAttempts,
  redditPerkThreads,
  resumeAnalyses,
  roadmapProgress,
  studentPerkClaims,
  studioApps,
  studyMaterialRatings,
  studyMaterials,
  tokenTransactions,
  typingSessions,
  users,
} from './src/db/schema.ts';
import {
  AI_STUDIO_BUILD_OUTPUT_TOKEN_LIMIT,
  AI_STUDIO_OUTPUT_TOKEN_LIMIT,
  calculateStudioTokensSpent,
  calculateTokenBalanceAfter,
  deriveStudioAppTitle,
  formatOpenAiFriendlyError,
  GEMINI_CONTEXT_TOKEN_LIMIT,
  getLlmModelSpec,
  isOpenAiCreditsError,
  parseBuildAssistantResponse,
  PROVIDER_KEY_CONSOLES,
  resolveGeminiBuildCandidates,
  resolveOpenAiCandidateModels,
  SIGNUP_BONUS_NOTIFICATION_TITLE,
  SIGNUP_BONUS_UTSARANG_TOKENS,
  UNLIMITED_STUDIO_TOKENS,
  usesMaxCompletionTokens,
  usesOpenAiResponsesApi,
  UTSARANG_LLM_MODELS,
  type LlmProviderId,
  type StudioBuildCategory,
  type StudioBuildSpeed,
} from './src/utils/aiStudioLogic.ts';
import {
  calculateTypingXp,
  isValidTypingMode,
} from './src/utils/typingGameLogic.ts';
import { ensureDatabaseSeeded } from './src/db/seedData.ts';
import {
  optionalAuth,
  requireAdmin,
  requireAuth,
  type AuthRequest,
} from './src/middleware/auth.ts';
import {
  hashPassword,
  signSessionToken,
  verifyPassword,
} from './src/utils/authCrypto.ts';
import {
  computeUpdatedRating,
  getAverageRating,
} from './src/utils/studyMaterialLogic.ts';
import {
  getLatestDiscoveryStatus,
  runDiscoveryJob,
  startWeeklyDiscoveryScheduler,
  verifySingleUrl,
} from './src/services/discoveryEngine.ts';
import {
  getUpcomingContestsList,
  syncCodingContests,
} from './src/services/contestSyncService.ts';
import {
  buildDedupeHash,
  computeOpportunityStatus,
} from './src/utils/opportunityLogic.ts';
import {
  gradeQuizSubmission,
  isValidRoadmapStep,
  normalizeCertificatePolicy,
} from './src/utils/learningHubData.ts';
import { gradeAptitudeMockTest } from './src/utils/interviewPrepData.ts';
import {
  buildAssistantInteractionInput,
  computeMeetRoomRemaining,
  estimateBase64ByteLength,
  extractBase64FromDataUrl,
  isValidPdfBase64,
  MAX_RESUME_PDF_BYTES,
  MEET_DURATION_MS,
  parseSiriWorkspaceAction,
  sanitizeResumeText,
  type StatelessAssistantHistoryItem,
} from './src/utils/careerToolsLogic.ts';
import { isBasicProfileComplete } from './src/utils/communityLogic.ts';
import { isSafeExternalUrl } from './src/utils/urlGuard.ts';
import {
  calculateStudentPerksSummary,
  STUDENT_PERK_PLAYBOOKS,
} from './src/utils/studentPerksData.ts';
import {
  getStoredRedditPerkThreads,
  searchLiveRedditForTool,
  syncRedditStudentPerkThreads,
} from './src/services/redditPerksService.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.set('trust proxy', 1);
app.use(express.json({ limit: '10mb' }));

// Return clean JSON 400 on malformed JSON payloads instead of HTML error pages
app.use(
  (
    err: unknown,
    _req: express.Request,
    res: express.Response,
    next: express.NextFunction
  ) => {
    if (err && typeof err === 'object' && 'type' in err && (err as { type?: string }).type === 'entity.parse.failed') {
      res.status(400).json({ error: 'Malformed JSON request body.' });
      return;
    }
    next(err);
  }
);

// Security headers
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

// Start Monday 8:00 AM IST cron scheduler (does not hit DB on startup)
startWeeklyDiscoveryScheduler();

function parsePositiveInt(val: unknown): number | null {
  const n = Number(val);
  if (!Number.isInteger(n) || n <= 0) return null;
  return n;
}

// --- PUBLIC CATALOG & DISCOVERY STATUS ---
app.get('/api/opportunities', async (req, res) => {
  try {
    await ensureDatabaseSeeded();
    const rows = await db
      .select()
      .from(opportunities)
      .orderBy(desc(opportunities.createdAt));

    const now = new Date();
    const normalized = rows.map((row) => ({
      ...row,
      status:
        row.status === 'closed'
          ? 'closed'
          : computeOpportunityStatus(row.deadline, row.startDate, now),
    }));

    const typeFilter = typeof req.query['type'] === 'string' ? req.query['type'] : 'all';
    const filtered =
      typeFilter && typeFilter !== 'all'
        ? normalized.filter((item) => item.type === typeFilter)
        : normalized;

    const discoveryStatus = await getLatestDiscoveryStatus();

    res.json({
      opportunities: filtered,
      discoveryStatus,
    });
  } catch (error) {
    console.error('GET /api/opportunities failed:', error);
    res.status(500).json({ error: 'Unable to load opportunities right now. Please try again.' });
  }
});

app.get('/api/categories', async (_req, res) => {
  try {
    await ensureDatabaseSeeded();
    const rows = await db
      .select()
      .from(categories)
      .orderBy(categories.opportunityType, categories.name);
    res.json({ categories: rows });
  } catch (error) {
    console.error('GET /api/categories failed:', error);
    res.status(500).json({ error: 'Unable to load categories.' });
  }
});

app.get('/api/discovery/status', async (_req, res) => {
  try {
    await ensureDatabaseSeeded();
    const status = await getLatestDiscoveryStatus();
    res.json(status);
  } catch (error) {
    console.error('GET /api/discovery/status failed:', error);
    res.status(500).json({ error: 'Unable to load discovery engine status.' });
  }
});

app.post('/api/opportunities/:id/click', async (req, res) => {
  const id = parsePositiveInt(req.params['id']);
  if (!id) {
    res.status(400).json({ error: 'Invalid opportunity ID.' });
    return;
  }
  try {
    const updated = await db
      .update(opportunities)
      .set({ clickCount: sql`${opportunities.clickCount} + 1` })
      .where(eq(opportunities.id, id))
      .returning({ id: opportunities.id });
    if (updated.length === 0) {
      res.status(404).json({ error: 'Opportunity not found.' });
      return;
    }
    res.json({ ok: true });
  } catch (error) {
    console.error('POST /api/opportunities/:id/click failed:', error);
    res.status(500).json({ error: 'Could not record click.' });
  }
});

// --- NOTIFICATIONS ---
app.get('/api/notifications', optionalAuth, async (req: AuthRequest, res) => {
  try {
    await ensureDatabaseSeeded();
    const userId = req.dbUser?.id;
    const rows = userId
      ? await db
          .select()
          .from(notifications)
          .where(or(isNull(notifications.userId), eq(notifications.userId, userId)))
          .orderBy(desc(notifications.createdAt))
          .limit(25)
      : await db
          .select()
          .from(notifications)
          .where(isNull(notifications.userId))
          .orderBy(desc(notifications.createdAt))
          .limit(15);

    res.json({ notifications: rows });
  } catch (error) {
    console.error('GET /api/notifications failed:', error);
    res.status(500).json({ error: 'Unable to load notifications.' });
  }
});

app.patch('/api/notifications/:id/read', requireAuth, async (req: AuthRequest, res) => {
  const id = parsePositiveInt(req.params['id']);
  if (!id) {
    res.status(400).json({ error: 'Invalid notification ID.' });
    return;
  }
  try {
    await db
      .update(notifications)
      .set({ isRead: true })
      .where(
        and(
          eq(notifications.id, id),
          or(eq(notifications.userId, req.dbUser!.id), isNull(notifications.userId))
        )
      );
    res.json({ ok: true });
  } catch (error) {
    console.error('PATCH /api/notifications/:id/read failed:', error);
    res.status(500).json({ error: 'Failed to update notification.' });
  }
});

function sanitizeUserProfile(user: typeof users.$inferSelect) {
  const { passwordHash: _ignored, ...safeProfile } = user;
  return safeProfile;
}

function setSessionCookie(req: express.Request, res: express.Response, token: string): void {
  const isHttps = req.secure || req.headers['x-forwarded-proto'] === 'https';
  const sameSite = isHttps ? 'None; Secure' : 'Lax';
  res.setHeader(
    'Set-Cookie',
    `utsarang_session=${encodeURIComponent(token)}; HttpOnly; Path=/; Max-Age=604800; SameSite=${sameSite}`
  );
}

function clearSessionCookie(req: express.Request, res: express.Response): void {
  const isHttps = req.secure || req.headers['x-forwarded-proto'] === 'https';
  const sameSite = isHttps ? 'None; Secure' : 'Lax';
  res.setHeader(
    'Set-Cookie',
    `utsarang_session=; HttpOnly; Path=/; Max-Age=0; SameSite=${sameSite}`
  );
}

// --- STUDENT SIGN UP & SIGN IN (PostgreSQL + scrypt) ---
app.post('/api/auth/signup', async (req, res) => {
  try {
    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
    const displayName = String(body['displayName'] || '').trim();
    const email = String(body['email'] || '').trim().toLowerCase();
    const password = String(body['password'] || '');
    const phone = String(body['phone'] || '').trim().slice(0, 30);
    const college = String(body['college'] || '').trim().slice(0, 140);
    const rollNumber = String(body['rollNumber'] || '').trim().slice(0, 60);
    const city = String(body['city'] || '').trim().slice(0, 80);
    const githubUrl = String(body['githubUrl'] || '').trim().slice(0, 220);
    const linkedinUrl = String(body['linkedinUrl'] || '').trim().slice(0, 220);
    const btechYear = Math.min(4, Math.max(1, Number(body['btechYear']) || 2));
    const semester = Math.min(8, Math.max(1, Number(body['semester']) || btechYear * 2));
    const defaultGradYear = new Date().getFullYear() + Math.max(0, 4 - btechYear);
    const rawGradYear = Number(body['graduationYear']);
    const graduationYear =
      Number.isInteger(rawGradYear) && rawGradYear >= 2024 && rawGradYear <= 2034
        ? rawGradYear
        : defaultGradYear;
    const branch = String(body['branch'] || 'CSE (Core)').trim().slice(0, 80);
    const skillLevel = ['Beginner', 'Intermediate', 'Advanced'].includes(String(body['skillLevel']))
      ? String(body['skillLevel'])
      : 'Beginner';

    if (displayName.length < 2) {
      res.status(400).json({ error: 'Please enter your full name (at least 2 characters).' });
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      res.status(400).json({ error: 'Please enter a valid college or personal email address.' });
      return;
    }
    if (password.length < 8 || password.length > 128) {
      res.status(400).json({ error: 'Password must be between 8 and 128 characters long.' });
      return;
    }
    if (phone.replace(/\D/g, '').length < 7) {
      res.status(400).json({ error: 'Please enter a valid phone number (at least 7 digits).' });
      return;
    }
    if (college.length < 2) {
      res.status(400).json({ error: 'Please enter your college or university name.' });
      return;
    }
    if (rollNumber.length < 2) {
      res.status(400).json({ error: 'Please enter your college roll or enrollment number.' });
      return;
    }
    if (city.length < 2) {
      res.status(400).json({ error: 'Please enter your city or state.' });
      return;
    }
    if (githubUrl && !isSafeExternalUrl(githubUrl)) {
      res.status(400).json({ error: 'GitHub URL must be a valid https:// link.' });
      return;
    }
    if (linkedinUrl && !isSafeExternalUrl(linkedinUrl)) {
      res.status(400).json({ error: 'LinkedIn URL must be a valid https:// link.' });
      return;
    }

    const existing = await db.select().from(users).where(eq(users.email, email)).limit(1);
    if (existing.length > 0) {
      res.status(409).json({
        error: 'An account with this email already exists. Switch to Sign In or continue with Google.',
      });
      return;
    }

    const uid = `student_${crypto.randomUUID()}`;
    const passwordHash = hashPassword(password);
    const defaultInterests =
      branch.toLowerCase().includes('ai') || branch.toLowerCase().includes('ml')
        ? ['AI & Machine Learning', 'Python', 'Generative AI', 'DSA & Competitive Programming']
        : branch.toLowerCase().includes('cyber')
          ? ['Cybersecurity', 'DevOps & Linux', 'Python']
          : ['DSA & Competitive Programming', 'Full Stack Web Dev', 'Python'];

    const now = new Date();
    const created = await db.transaction(async (tx) => {
      const [insertedUser] = await tx
        .insert(users)
        .values({
          uid,
          email,
          displayName: displayName.slice(0, 100),
          passwordHash,
          role: 'student',
          authProvider: 'email',
          lastLoginAt: now,
          phone,
          college,
          rollNumber,
          city,
          githubUrl,
          linkedinUrl,
          btechYear,
          semester,
          graduationYear,
          branch,
          skillLevel,
          interests: defaultInterests,
          preferredTypes: ['certification', 'hackathon', 'event', 'internship'],
          onboardingCompleted: true,
          utsarangTokens: SIGNUP_BONUS_UTSARANG_TOKENS,
        })
        .returning();

      await tx.insert(tokenTransactions).values({
        userId: insertedUser.id,
        delta: SIGNUP_BONUS_UTSARANG_TOKENS,
        balanceAfter: insertedUser.utsarangTokens,
        reason: 'signup_bonus',
        modelId: 'utsarang-signup',
        provider: 'utsarang',
        summary: 'Signup Bonus: +1,000,000 UTSARANG Tokens credited!',
      });

      await tx.insert(notifications).values({
        userId: insertedUser.id,
        category: 'saved_update',
        title: SIGNUP_BONUS_NOTIFICATION_TITLE,
        message:
          'Welcome to UTSARANG! Your account has been credited with +1,000,000 UTSARANG Tokens upon finishing signup.',
      });

      return insertedUser;
    });

    const token = signSessionToken(created.uid, created.email);
    setSessionCookie(req, res, token);
    res.status(201).json({
      token,
      profile: sanitizeUserProfile(created),
      signupBonusAwarded: SIGNUP_BONUS_UTSARANG_TOKENS,
    });
  } catch (error) {
    console.error('POST /api/auth/signup failed:', error);
    res.status(500).json({ error: 'Unable to create your account right now. Please try again.' });
  }
});

app.post('/api/auth/login', async (req, res) => {
  try {
    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
    const email = String(body['email'] || '').trim().toLowerCase();
    const password = String(body['password'] || '');

    if (!email || !password || password.length > 128) {
      res.status(400).json({ error: 'Please enter both your email and password.' });
      return;
    }

    const rows = await db.select().from(users).where(eq(users.email, email)).limit(1);
    const user = rows[0];
    if (!user || !user.passwordHash || !verifyPassword(password, user.passwordHash)) {
      res.status(401).json({
        error: 'Invalid email or password. If you signed up with Google, use Continue with Google.',
      });
      return;
    }

    const [updated] = await db
      .update(users)
      .set({ lastLoginAt: new Date(), updatedAt: new Date() })
      .where(eq(users.id, user.id))
      .returning();

    const activeUser = updated || user;
    const token = signSessionToken(activeUser.uid, activeUser.email);
    setSessionCookie(req, res, token);
    res.json({
      token,
      profile: sanitizeUserProfile(activeUser),
    });
  } catch (error) {
    console.error('POST /api/auth/login failed:', error);
    res.status(500).json({ error: 'Unable to sign in right now. Please try again.' });
  }
});

app.get('/api/auth/session', optionalAuth, (req: AuthRequest, res) => {
  if (!req.dbUser) {
    res.json({ authenticated: false, profile: null });
    return;
  }
  res.json({
    authenticated: true,
    profile: sanitizeUserProfile(req.dbUser),
  });
});

app.post('/api/auth/logout', (req, res) => {
  clearSessionCookie(req, res);
  res.json({ ok: true });
});

// --- FREE TOP-RATED STUDY MATERIALS ---
app.get('/api/study-materials', optionalAuth, async (req: AuthRequest, res) => {
  try {
    await ensureDatabaseSeeded();
    const rows = await db
      .select()
      .from(studyMaterials)
      .orderBy(desc(studyMaterials.ratingCount));

    let userRatingsMap = new Map<number, number>();
    if (req.dbUser) {
      const userRatings = await db
        .select()
        .from(studyMaterialRatings)
        .where(eq(studyMaterialRatings.userId, req.dbUser.id));
      userRatingsMap = new Map(userRatings.map((r) => [r.materialId, r.stars]));
    }

    const materials = rows
      .map((row) => ({
        ...row,
        averageRating: getAverageRating(row.ratingSum, row.ratingCount),
        userRating: userRatingsMap.get(row.id) ?? null,
      }))
      .sort((a, b) => b.averageRating - a.averageRating || b.ratingCount - a.ratingCount);

    res.json({ materials });
  } catch (error) {
    console.error('GET /api/study-materials failed:', error);
    res.status(500).json({ error: 'Unable to load free study materials right now.' });
  }
});

app.post('/api/study-materials/:id/rate', requireAuth, async (req: AuthRequest, res) => {
  const materialId = parsePositiveInt(req.params['id']);
  const stars = Number((req.body as Record<string, unknown>)['stars']);
  if (!materialId || !Number.isInteger(stars) || stars < 1 || stars > 5) {
    res.status(400).json({ error: 'Please provide a valid rating between 1 and 5 stars.' });
    return;
  }

  try {
    const [material] = await db
      .select()
      .from(studyMaterials)
      .where(eq(studyMaterials.id, materialId))
      .limit(1);

    if (!material) {
      res.status(404).json({ error: 'Study material not found.' });
      return;
    }

    const existingRatingRows = await db
      .select()
      .from(studyMaterialRatings)
      .where(
        and(
          eq(studyMaterialRatings.userId, req.dbUser!.id),
          eq(studyMaterialRatings.materialId, materialId)
        )
      )
      .limit(1);

    const prevStars = existingRatingRows[0]?.stars ?? null;
    const nextStats = computeUpdatedRating(
      material.ratingSum,
      material.ratingCount,
      stars,
      prevStars
    );

    await db
      .insert(studyMaterialRatings)
      .values({
        userId: req.dbUser!.id,
        materialId,
        stars,
      })
      .onConflictDoUpdate({
        target: [studyMaterialRatings.userId, studyMaterialRatings.materialId],
        set: { stars, updatedAt: new Date() },
      });

    const [updated] = await db
      .update(studyMaterials)
      .set({
        ratingSum: nextStats.ratingSum,
        ratingCount: nextStats.ratingCount,
        updatedAt: new Date(),
      })
      .where(eq(studyMaterials.id, materialId))
      .returning();

    res.json({
      material: {
        ...updated,
        averageRating: nextStats.averageRating,
        userRating: stars,
      },
    });
  } catch (error) {
    console.error('POST /api/study-materials/:id/rate failed:', error);
    res.status(500).json({ error: 'Unable to save your rating right now.' });
  }
});

// --- AUTHENTICATED STUDENT PROFILE & PERSONALIZATION ---
app.get('/api/profile', requireAuth, async (req: AuthRequest, res) => {
  res.json({ profile: sanitizeUserProfile(req.dbUser!) });
});

app.put('/api/profile', requireAuth, async (req: AuthRequest, res) => {
  try {
    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
    const btechYear = Math.min(4, Math.max(1, Number(body['btechYear']) || req.dbUser!.btechYear || 2));
    const semester = Math.min(8, Math.max(1, Number(body['semester']) || req.dbUser!.semester || btechYear * 2));
    const rawGradYear = Number(body['graduationYear']);
    const graduationYear =
      Number.isInteger(rawGradYear) && rawGradYear >= 2024 && rawGradYear <= 2034
        ? rawGradYear
        : req.dbUser!.graduationYear ?? new Date().getFullYear() + Math.max(0, 4 - btechYear);
    const branch = String(body['branch'] || req.dbUser!.branch || 'CSE (Core)').slice(0, 80);
    const skillLevel = ['Beginner', 'Intermediate', 'Advanced'].includes(String(body['skillLevel']))
      ? String(body['skillLevel'])
      : req.dbUser!.skillLevel || 'Intermediate';
    const interests = Array.isArray(body['interests'])
      ? body['interests'].map(String).slice(0, 15)
      : req.dbUser!.interests || [];
    const allowedTypes = new Set(['certification', 'hackathon', 'event', 'internship', 'interview']);
    const preferredTypes = Array.isArray(body['preferredTypes'])
      ? body['preferredTypes'].map(String).filter((t) => allowedTypes.has(t))
      : req.dbUser!.preferredTypes || ['certification', 'hackathon'];

    const phone =
      typeof body['phone'] === 'string' ? body['phone'].trim().slice(0, 30) : req.dbUser!.phone ?? '';
    const college =
      typeof body['college'] === 'string'
        ? body['college'].trim().slice(0, 140)
        : req.dbUser!.college ?? '';
    const rollNumber =
      typeof body['rollNumber'] === 'string'
        ? body['rollNumber'].trim().slice(0, 60)
        : req.dbUser!.rollNumber ?? '';
    const city =
      typeof body['city'] === 'string' ? body['city'].trim().slice(0, 80) : req.dbUser!.city ?? '';
    const githubUrl =
      typeof body['githubUrl'] === 'string'
        ? body['githubUrl'].trim().slice(0, 220)
        : req.dbUser!.githubUrl ?? '';
    const linkedinUrl =
      typeof body['linkedinUrl'] === 'string'
        ? body['linkedinUrl'].trim().slice(0, 220)
        : req.dbUser!.linkedinUrl ?? '';
    const bio =
      typeof body['bio'] === 'string' ? body['bio'].trim().slice(0, 400) : req.dbUser!.bio ?? '';
    const rawDisplayName =
      typeof body['displayName'] === 'string' ? body['displayName'].trim().slice(0, 100) : '';

    if (rawDisplayName && rawDisplayName.length < 2) {
      res.status(400).json({ error: 'Display name must be at least 2 characters.' });
      return;
    }
    if (phone && phone.replace(/\D/g, '').length < 7) {
      res.status(400).json({ error: 'Phone number must contain at least 7 digits.' });
      return;
    }
    if (githubUrl && !isSafeExternalUrl(githubUrl)) {
      res.status(400).json({ error: 'GitHub URL must be a valid public https:// URL.' });
      return;
    }
    if (linkedinUrl && !isSafeExternalUrl(linkedinUrl)) {
      res.status(400).json({ error: 'LinkedIn URL must be a valid public https:// URL.' });
      return;
    }

    const [updated] = await db
      .update(users)
      .set({
        displayName: rawDisplayName || req.dbUser!.displayName,
        phone,
        college,
        rollNumber,
        city,
        githubUrl,
        linkedinUrl,
        bio,
        btechYear,
        semester,
        graduationYear,
        branch,
        skillLevel,
        interests,
        preferredTypes,
        onboardingCompleted: true,
        notifyNewCerts: Boolean(body['notifyNewCerts'] ?? req.dbUser!.notifyNewCerts ?? true),
        notifyHackathons: Boolean(body['notifyHackathons'] ?? req.dbUser!.notifyHackathons ?? true),
        notifyEvents: Boolean(body['notifyEvents'] ?? req.dbUser!.notifyEvents ?? true),
        notifyDeadlines: Boolean(body['notifyDeadlines'] ?? req.dbUser!.notifyDeadlines ?? true),
        notifyWeeklyDigest: Boolean(body['notifyWeeklyDigest'] ?? req.dbUser!.notifyWeeklyDigest ?? true),
        notifySavedUpdates: Boolean(body['notifySavedUpdates'] ?? req.dbUser!.notifySavedUpdates ?? true),
        emailNotifications: Boolean(body['emailNotifications'] ?? req.dbUser!.emailNotifications ?? true),
        browserPushEnabled: Boolean(body['browserPushEnabled'] ?? req.dbUser!.browserPushEnabled ?? false),
        updatedAt: new Date(),
      })
      .where(eq(users.id, req.dbUser!.id))
      .returning();

    res.json({ profile: sanitizeUserProfile(updated) });
  } catch (error) {
    console.error('PUT /api/profile failed:', error);
    res.status(500).json({ error: 'Unable to save student preferences.' });
  }
});

// --- AUTHENTICATED BOOKMARKS & TRACKING ---
app.get('/api/bookmarks', requireAuth, async (req: AuthRequest, res) => {
  try {
    const rows = await db
      .select({
        id: bookmarks.id,
        opportunityId: bookmarks.opportunityId,
        trackingStatus: bookmarks.trackingStatus,
        notes: bookmarks.notes,
        createdAt: bookmarks.createdAt,
        updatedAt: bookmarks.updatedAt,
        opportunity: opportunities,
      })
      .from(bookmarks)
      .innerJoin(opportunities, eq(bookmarks.opportunityId, opportunities.id))
      .where(eq(bookmarks.userId, req.dbUser!.id))
      .orderBy(desc(bookmarks.updatedAt));

    res.json({ bookmarks: rows });
  } catch (error) {
    console.error('GET /api/bookmarks failed:', error);
    res.status(500).json({ error: 'Unable to load saved bookmarks.' });
  }
});

app.post('/api/bookmarks', requireAuth, async (req: AuthRequest, res) => {
  const opportunityId = parsePositiveInt((req.body as Record<string, unknown>)['opportunityId']);
  if (!opportunityId) {
    res.status(400).json({ error: 'Valid opportunityId is required.' });
    return;
  }

  const allowedStatuses = new Set(['saved', 'in_progress', 'applied', 'completed']);
  const trackingStatusRaw = String((req.body as Record<string, unknown>)['trackingStatus'] || 'saved');
  const trackingStatus = allowedStatuses.has(trackingStatusRaw) ? trackingStatusRaw : 'saved';
  const notes = String((req.body as Record<string, unknown>)['notes'] || '').slice(0, 1000);

  try {
    const [targetOpp] = await db
      .select({ id: opportunities.id })
      .from(opportunities)
      .where(eq(opportunities.id, opportunityId))
      .limit(1);

    if (!targetOpp) {
      res.status(404).json({ error: 'Opportunity not found.' });
      return;
    }

    const existing = await db
      .select()
      .from(bookmarks)
      .where(
        and(eq(bookmarks.userId, req.dbUser!.id), eq(bookmarks.opportunityId, opportunityId))
      )
      .limit(1);

    const [saved] = await db
      .insert(bookmarks)
      .values({
        userId: req.dbUser!.id,
        opportunityId,
        trackingStatus,
        notes,
      })
      .onConflictDoUpdate({
        target: [bookmarks.userId, bookmarks.opportunityId],
        set: { trackingStatus, notes, updatedAt: new Date() },
      })
      .returning();

    if (existing.length === 0) {
      await db
        .update(opportunities)
        .set({ bookmarkCount: sql`${opportunities.bookmarkCount} + 1` })
        .where(eq(opportunities.id, opportunityId));
    }

    res.status(201).json({ bookmark: saved });
  } catch (error) {
    console.error('POST /api/bookmarks failed:', error);
    res.status(500).json({ error: 'Unable to bookmark opportunity.' });
  }
});

app.patch('/api/bookmarks/:opportunityId', requireAuth, async (req: AuthRequest, res) => {
  const opportunityId = parsePositiveInt(req.params['opportunityId']);
  if (!opportunityId) {
    res.status(400).json({ error: 'Invalid opportunity ID.' });
    return;
  }

  const body = req.body as Record<string, unknown>;
  const allowedStatuses = new Set(['saved', 'in_progress', 'applied', 'completed']);
  const trackingStatus = allowedStatuses.has(String(body['trackingStatus']))
    ? String(body['trackingStatus'])
    : undefined;
  const notes = typeof body['notes'] === 'string' ? body['notes'].slice(0, 1000) : undefined;

  try {
    const [updated] = await db
      .update(bookmarks)
      .set({
        ...(trackingStatus ? { trackingStatus } : {}),
        ...(notes !== undefined ? { notes } : {}),
        updatedAt: new Date(),
      })
      .where(
        and(eq(bookmarks.userId, req.dbUser!.id), eq(bookmarks.opportunityId, opportunityId))
      )
      .returning();

    if (!updated) {
      res.status(404).json({ error: 'Bookmark not found.' });
      return;
    }
    res.json({ bookmark: updated });
  } catch (error) {
    console.error('PATCH /api/bookmarks/:opportunityId failed:', error);
    res.status(500).json({ error: 'Unable to update tracking status.' });
  }
});

app.delete('/api/bookmarks/:opportunityId', requireAuth, async (req: AuthRequest, res) => {
  const opportunityId = parsePositiveInt(req.params['opportunityId']);
  if (!opportunityId) {
    res.status(400).json({ error: 'Invalid opportunity ID.' });
    return;
  }

  try {
    const deleted = await db
      .delete(bookmarks)
      .where(
        and(eq(bookmarks.userId, req.dbUser!.id), eq(bookmarks.opportunityId, opportunityId))
      )
      .returning();

    if (deleted.length > 0) {
      await db
        .update(opportunities)
        .set({ bookmarkCount: sql`GREATEST(0, ${opportunities.bookmarkCount} - 1)` })
        .where(eq(opportunities.id, opportunityId));
    }

    res.json({ ok: true });
  } catch (error) {
    console.error('DELETE /api/bookmarks/:opportunityId failed:', error);
    res.status(500).json({ error: 'Unable to remove bookmark.' });
  }
});

// --- HACKATHON TEAM FORMATION & STUDENT INTERACTION ---
async function buildEnrichedTeams(currentUserId: number, singleTeamId?: number) {
  const teamRows = singleTeamId
    ? await db
        .select()
        .from(hackathonTeams)
        .where(eq(hackathonTeams.id, singleTeamId))
        .limit(1)
    : await db
        .select()
        .from(hackathonTeams)
        .orderBy(desc(hackathonTeams.updatedAt), desc(hackathonTeams.createdAt));

  if (teamRows.length === 0) return [];

  const teamIds = teamRows.map((t) => t.id);

  // Join ONLY public collaboration fields (never phone, rollNumber, email, or passwordHash)
  const memberRows = await db
    .select({
      id: hackathonTeamMembers.id,
      teamId: hackathonTeamMembers.teamId,
      userId: hackathonTeamMembers.userId,
      memberRole: hackathonTeamMembers.memberRole,
      isLeader: hackathonTeamMembers.isLeader,
      joinedAt: hackathonTeamMembers.joinedAt,
      displayName: users.displayName,
      college: users.college,
      branch: users.branch,
      btechYear: users.btechYear,
      skillLevel: users.skillLevel,
      githubUrl: users.githubUrl,
      linkedinUrl: users.linkedinUrl,
    })
    .from(hackathonTeamMembers)
    .innerJoin(users, eq(hackathonTeamMembers.userId, users.id))
    .where(inArray(hackathonTeamMembers.teamId, teamIds))
    .orderBy(desc(hackathonTeamMembers.isLeader), asc(hackathonTeamMembers.joinedAt));

  const msgCounts = await db
    .select({
      teamId: hackathonTeamMessages.teamId,
      total: sql<number>`count(*)::int`,
    })
    .from(hackathonTeamMessages)
    .where(inArray(hackathonTeamMessages.teamId, teamIds))
    .groupBy(hackathonTeamMessages.teamId);

  const countMap = new Map<number, number>(msgCounts.map((m) => [m.teamId, Number(m.total)]));
  const membersByTeam = new Map<number, typeof memberRows>();
  for (const m of memberRows) {
    const list = membersByTeam.get(m.teamId) || [];
    list.push(m);
    membersByTeam.set(m.teamId, list);
  }

  return teamRows.map((team) => {
    const members = (membersByTeam.get(team.id) || []).map((m) => ({
      id: m.id,
      userId: m.userId,
      displayName: m.displayName || 'CSE Student',
      college: m.college || null,
      branch: m.branch || null,
      btechYear: m.btechYear ?? null,
      skillLevel: m.skillLevel || null,
      githubUrl: m.githubUrl || null,
      linkedinUrl: m.linkedinUrl || null,
      memberRole: m.memberRole,
      isLeader: m.isLeader,
      joinedAt: m.joinedAt,
    }));
    const isMember = members.some((m) => m.userId === currentUserId);
    const isLeader = team.leaderUserId === currentUserId;
    return {
      ...team,
      members,
      messageCount: countMap.get(team.id) || 0,
      isMember,
      isLeader,
    };
  });
}

app.get('/api/teams', requireAuth, async (req: AuthRequest, res) => {
  try {
    await ensureDatabaseSeeded();
    const teams = await buildEnrichedTeams(req.dbUser!.id);
    res.json({ teams });
  } catch (error) {
    console.error('GET /api/teams failed:', error);
    res.status(500).json({ error: 'Unable to load hackathon teams right now.' });
  }
});

app.post('/api/teams', requireAuth, async (req: AuthRequest, res) => {
  try {
    const body = req.body as Record<string, unknown>;
    const name = String(body['name'] || '').trim();
    const hackathonName = String(body['hackathonName'] || '').trim();
    const description = String(body['description'] || '').trim();
    const maxMembers = Math.min(6, Math.max(2, Number(body['maxMembers']) || 4));
    const memberRole = String(body['memberRole'] || 'Full Stack Developer').trim().slice(0, 60);
    const opportunityId = parsePositiveInt(body['opportunityId']);

    const neededRoles = Array.isArray(body['neededRoles'])
      ? body['neededRoles'].map(String).map((r) => r.trim()).filter(Boolean).slice(0, 8)
      : [];
    const techStack = Array.isArray(body['techStack'])
      ? body['techStack'].map(String).map((s) => s.trim()).filter(Boolean).slice(0, 10)
      : typeof body['techStack'] === 'string'
        ? body['techStack']
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean)
            .slice(0, 10)
        : [];

    if (name.length < 2) {
      res.status(400).json({ error: 'Please enter a team name (at least 2 characters).' });
      return;
    }
    if (hackathonName.length < 2) {
      res.status(400).json({ error: 'Please choose or enter a target hackathon name.' });
      return;
    }
    if (description.length < 10) {
      res.status(400).json({ error: 'Please add a short project pitch or idea (at least 10 characters).' });
      return;
    }

    const [created] = await db
      .insert(hackathonTeams)
      .values({
        name: name.slice(0, 90),
        hackathonName: hackathonName.slice(0, 150),
        opportunityId: opportunityId ?? null,
        description: description.slice(0, 900),
        neededRoles,
        techStack,
        maxMembers,
        status: 'recruiting',
        leaderUserId: req.dbUser!.id,
      })
      .returning();

    await db.insert(hackathonTeamMembers).values({
      teamId: created.id,
      userId: req.dbUser!.id,
      memberRole,
      isLeader: true,
    });

    await db.insert(hackathonTeamMessages).values({
      teamId: created.id,
      userId: req.dbUser!.id,
      content: `Created team "${created.name}" for ${created.hackathonName}. Looking forward to collaborating!`,
    });

    const [enriched] = await buildEnrichedTeams(req.dbUser!.id, created.id);
    res.status(201).json({ team: enriched });
  } catch (error) {
    console.error('POST /api/teams failed:', error);
    res.status(500).json({ error: 'Unable to create hackathon team right now.' });
  }
});

app.post('/api/teams/:id/join', requireAuth, async (req: AuthRequest, res) => {
  const teamId = parsePositiveInt(req.params['id']);
  if (!teamId) {
    res.status(400).json({ error: 'Invalid team ID.' });
    return;
  }

  const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
  const memberRole = String(body['memberRole'] || 'Full Stack Developer').trim().slice(0, 60);
  const introNote = String(body['introNote'] || '').trim().slice(0, 400);

  try {
    // Wrap row lock + capacity check + insert in a transaction to eliminate TOCTOU race conditions
    const txOutcome = await db.transaction(async (tx) => {
      const [team] = await tx
        .select()
        .from(hackathonTeams)
        .where(eq(hackathonTeams.id, teamId))
        .for('update')
        .limit(1);

      if (!team) {
        return { errorStatus: 404 as const, error: 'Hackathon team not found.' };
      }

      const existingMembers = await tx
        .select()
        .from(hackathonTeamMembers)
        .where(eq(hackathonTeamMembers.teamId, teamId));

      if (existingMembers.some((m) => m.userId === req.dbUser!.id)) {
        return { errorStatus: 409 as const, error: 'You are already a member of this team.' };
      }
      if (team.status !== 'recruiting') {
        return { errorStatus: 400 as const, error: 'This team is no longer accepting new members.' };
      }
      if (existingMembers.length >= team.maxMembers) {
        return {
          errorStatus: 400 as const,
          error: 'This team has already reached its maximum member size.',
        };
      }

      await tx.insert(hackathonTeamMembers).values({
        teamId,
        userId: req.dbUser!.id,
        memberRole,
        isLeader: false,
      });

      const nextCount = existingMembers.length + 1;
      await tx
        .update(hackathonTeams)
        .set({
          status: nextCount >= team.maxMembers ? 'full' : 'recruiting',
          updatedAt: new Date(),
        })
        .where(eq(hackathonTeams.id, teamId));

      const joinText = introNote
        ? `Joined as ${memberRole}: ${introNote}`
        : `Joined the team as ${memberRole}! Ready to build together.`;

      await tx.insert(hackathonTeamMessages).values({
        teamId,
        userId: req.dbUser!.id,
        content: joinText,
      });

      return { errorStatus: null as null, error: null as null };
    });

    if (txOutcome.errorStatus) {
      res.status(txOutcome.errorStatus).json({ error: txOutcome.error });
      return;
    }

    const [enriched] = await buildEnrichedTeams(req.dbUser!.id, teamId);
    res.json({ team: enriched });
  } catch (error) {
    console.error('POST /api/teams/:id/join failed:', error);
    res.status(500).json({ error: 'Unable to join team right now.' });
  }
});

app.post('/api/teams/:id/leave', requireAuth, async (req: AuthRequest, res) => {
  const teamId = parsePositiveInt(req.params['id']);
  if (!teamId) {
    res.status(400).json({ error: 'Invalid team ID.' });
    return;
  }

  try {
    const [team] = await db
      .select()
      .from(hackathonTeams)
      .where(eq(hackathonTeams.id, teamId))
      .limit(1);

    if (!team) {
      res.status(404).json({ error: 'Hackathon team not found.' });
      return;
    }

    const members = await db
      .select()
      .from(hackathonTeamMembers)
      .where(eq(hackathonTeamMembers.teamId, teamId))
      .orderBy(asc(hackathonTeamMembers.joinedAt));

    const callerMember = members.find((m) => m.userId === req.dbUser!.id);
    if (!callerMember) {
      res.status(400).json({ error: 'You are not a member of this team.' });
      return;
    }

    const remaining = members.filter((m) => m.userId !== req.dbUser!.id);
    if (remaining.length === 0) {
      await db.delete(hackathonTeams).where(eq(hackathonTeams.id, teamId));
      res.json({ ok: true, deleted: true });
      return;
    }

    await db
      .delete(hackathonTeamMembers)
      .where(
        and(eq(hackathonTeamMembers.teamId, teamId), eq(hackathonTeamMembers.userId, req.dbUser!.id))
      );

    let nextLeaderId = team.leaderUserId;
    if (team.leaderUserId === req.dbUser!.id) {
      nextLeaderId = remaining[0].userId;
      await db
        .update(hackathonTeamMembers)
        .set({ isLeader: true })
        .where(eq(hackathonTeamMembers.id, remaining[0].id));
    }

    await db
      .update(hackathonTeams)
      .set({
        leaderUserId: nextLeaderId,
        status: team.status === 'full' ? 'recruiting' : team.status,
        updatedAt: new Date(),
      })
      .where(eq(hackathonTeams.id, teamId));

    const [enriched] = await buildEnrichedTeams(req.dbUser!.id, teamId);
    res.json({ ok: true, deleted: false, team: enriched });
  } catch (error) {
    console.error('POST /api/teams/:id/leave failed:', error);
    res.status(500).json({ error: 'Unable to leave team right now.' });
  }
});

app.patch('/api/teams/:id/status', requireAuth, async (req: AuthRequest, res) => {
  const teamId = parsePositiveInt(req.params['id']);
  if (!teamId) {
    res.status(400).json({ error: 'Invalid team ID.' });
    return;
  }

  const nextStatus = String((req.body as Record<string, unknown>)['status'] || '');
  if (!['recruiting', 'closed'].includes(nextStatus)) {
    res.status(400).json({ error: 'Status must be recruiting or closed.' });
    return;
  }

  try {
    const [team] = await db
      .select()
      .from(hackathonTeams)
      .where(eq(hackathonTeams.id, teamId))
      .limit(1);

    if (!team) {
      res.status(404).json({ error: 'Hackathon team not found.' });
      return;
    }

    if (team.leaderUserId !== req.dbUser!.id && req.dbUser!.role !== 'admin') {
      res.status(403).json({ error: 'Only the team leader can change recruitment status.' });
      return;
    }

    await db
      .update(hackathonTeams)
      .set({ status: nextStatus, updatedAt: new Date() })
      .where(eq(hackathonTeams.id, teamId));

    const [enriched] = await buildEnrichedTeams(req.dbUser!.id, teamId);
    res.json({ team: enriched });
  } catch (error) {
    console.error('PATCH /api/teams/:id/status failed:', error);
    res.status(500).json({ error: 'Unable to update team status.' });
  }
});

app.get('/api/teams/:id/messages', requireAuth, async (req: AuthRequest, res) => {
  const teamId = parsePositiveInt(req.params['id']);
  if (!teamId) {
    res.status(400).json({ error: 'Invalid team ID.' });
    return;
  }

  try {
    const membership = await db
      .select()
      .from(hackathonTeamMembers)
      .where(
        and(eq(hackathonTeamMembers.teamId, teamId), eq(hackathonTeamMembers.userId, req.dbUser!.id))
      )
      .limit(1);

    if (membership.length === 0 && req.dbUser!.role !== 'admin') {
      res.status(403).json({ error: 'Join this team first to read and interact in team chat.' });
      return;
    }

    const teamMembers = await db
      .select({
        userId: hackathonTeamMembers.userId,
        memberRole: hackathonTeamMembers.memberRole,
      })
      .from(hackathonTeamMembers)
      .where(eq(hackathonTeamMembers.teamId, teamId));

    const roleByUser = new Map<number, string>(teamMembers.map((m) => [m.userId, m.memberRole]));

    const rows = await db
      .select({
        id: hackathonTeamMessages.id,
        teamId: hackathonTeamMessages.teamId,
        userId: hackathonTeamMessages.userId,
        content: hackathonTeamMessages.content,
        createdAt: hackathonTeamMessages.createdAt,
        senderName: users.displayName,
        senderBranch: users.branch,
        senderYear: users.btechYear,
      })
      .from(hackathonTeamMessages)
      .innerJoin(users, eq(hackathonTeamMessages.userId, users.id))
      .where(eq(hackathonTeamMessages.teamId, teamId))
      .orderBy(asc(hackathonTeamMessages.createdAt))
      .limit(150);

    const messages = rows.map((r) => ({
      id: r.id,
      teamId: r.teamId,
      userId: r.userId,
      senderName: r.senderName || 'CSE Student',
      senderRole: roleByUser.get(r.userId) || 'Teammate',
      senderBranch: r.senderBranch || null,
      senderYear: r.senderYear ?? null,
      content: r.content,
      createdAt: r.createdAt,
    }));

    res.json({ messages });
  } catch (error) {
    console.error('GET /api/teams/:id/messages failed:', error);
    res.status(500).json({ error: 'Unable to load team messages.' });
  }
});

app.post('/api/teams/:id/messages', requireAuth, async (req: AuthRequest, res) => {
  const teamId = parsePositiveInt(req.params['id']);
  if (!teamId) {
    res.status(400).json({ error: 'Invalid team ID.' });
    return;
  }

  const content = String((req.body as Record<string, unknown>)['content'] || '').trim();
  if (!content || content.length > 1000) {
    res.status(400).json({ error: 'Message must be between 1 and 1000 characters.' });
    return;
  }

  try {
    const [membership] = await db
      .select()
      .from(hackathonTeamMembers)
      .where(
        and(eq(hackathonTeamMembers.teamId, teamId), eq(hackathonTeamMembers.userId, req.dbUser!.id))
      )
      .limit(1);

    if (!membership) {
      res.status(403).json({ error: 'Join this team first to post messages.' });
      return;
    }

    const [created] = await db
      .insert(hackathonTeamMessages)
      .values({
        teamId,
        userId: req.dbUser!.id,
        content,
      })
      .returning();

    await db
      .update(hackathonTeams)
      .set({ updatedAt: new Date() })
      .where(eq(hackathonTeams.id, teamId));

    res.status(201).json({
      message: {
        id: created.id,
        teamId: created.teamId,
        userId: created.userId,
        senderName: req.dbUser!.displayName || 'CSE Student',
        senderRole: membership.memberRole,
        senderBranch: req.dbUser!.branch || null,
        senderYear: req.dbUser!.btechYear ?? null,
        content: created.content,
        createdAt: created.createdAt,
      },
    });
  } catch (error) {
    console.error('POST /api/teams/:id/messages failed:', error);
    res.status(500).json({ error: 'Unable to send message right now.' });
  }
});

// --- AVAILABLE STUDENT FREELANCE WORK ---
app.get('/api/freelance', optionalAuth, async (_req: AuthRequest, res) => {
  try {
    await ensureDatabaseSeeded();
    const gigs = await db
      .select()
      .from(freelanceGigs)
      .orderBy(desc(freelanceGigs.createdAt));
    res.json({ gigs });
  } catch (error) {
    console.error('GET /api/freelance failed:', error);
    res.status(500).json({ error: 'Unable to load freelance projects right now.' });
  }
});

app.post('/api/admin/freelance', requireAdmin, async (req: AuthRequest, res) => {
  try {
    const body = req.body as Record<string, unknown>;
    const title = String(body['title'] || '').trim();
    const clientName = String(body['clientName'] || '').trim();
    const clientType = String(body['clientType'] || 'Tech Startup').trim().slice(0, 80);
    const category = String(body['category'] || 'Web & Full Stack').trim().slice(0, 80);
    const description = String(body['description'] || '').trim();
    const budget = String(body['budget'] || '').trim().slice(0, 80);
    const duration = String(body['duration'] || '2–3 weeks').trim().slice(0, 80);
    const weeklyHours = String(body['weeklyHours'] || '10–15 hrs/week').trim().slice(0, 80);
    const applyUrl = String(body['applyUrl'] || '').trim();
    const contactEmail = String(body['contactEmail'] || '').trim().slice(0, 120);

    if (!title || !clientName || !description || !budget) {
      res.status(400).json({ error: 'Title, client name, budget, and description are required.' });
      return;
    }
    if (!isSafeExternalUrl(applyUrl)) {
      res.status(400).json({ error: 'A valid public https:// application URL is required.' });
      return;
    }

    const deliverables = Array.isArray(body['deliverables'])
      ? body['deliverables'].map(String).filter(Boolean)
      : typeof body['deliverables'] === 'string'
        ? body['deliverables'].split('\n').map((s) => s.trim()).filter(Boolean)
        : [];
    const skills = Array.isArray(body['skills'])
      ? body['skills'].map(String).filter(Boolean)
      : typeof body['skills'] === 'string'
        ? body['skills'].split(',').map((s) => s.trim()).filter(Boolean)
        : [];

    const paymentType = ['Fixed Price', 'Hourly', 'Milestone-Based'].includes(
      String(body['paymentType'])
    )
      ? String(body['paymentType'])
      : 'Fixed Price';
    const workMode = ['Remote', 'Hybrid'].includes(String(body['workMode']))
      ? String(body['workMode'])
      : 'Remote';
    const experienceLevel = ['Beginner', 'Intermediate', 'Advanced'].includes(
      String(body['experienceLevel'])
    )
      ? String(body['experienceLevel'])
      : 'Intermediate';
    const location = String(body['location'] || 'Remote (India)').trim().slice(0, 100);
    const deadline =
      typeof body['deadline'] === 'string' && body['deadline'] ? new Date(body['deadline']) : null;
    const slug = `gig-${Date.now()}-${title.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 40)}`;

    const [created] = await db
      .insert(freelanceGigs)
      .values({
        title: title.slice(0, 160),
        clientName: clientName.slice(0, 100),
        clientType,
        category,
        description: description.slice(0, 1200),
        deliverables,
        skills,
        budget,
        paymentType,
        duration,
        weeklyHours,
        workMode,
        location,
        experienceLevel,
        deadline: deadline && !Number.isNaN(deadline.getTime()) ? deadline : null,
        applyUrl,
        contactEmail,
        status: 'open',
        isDemo: false,
        slug,
      })
      .returning();

    res.status(201).json({ gig: created });
  } catch (error) {
    console.error('POST /api/admin/freelance failed:', error);
    res.status(500).json({ error: 'Unable to publish freelance project.' });
  }
});

// --- CSE CAREER ROADMAPS PROGRESS ---
app.get('/api/roadmaps/progress', requireAuth, async (req: AuthRequest, res) => {
  try {
    const rows = await db
      .select({
        roadmapSlug: roadmapProgress.roadmapSlug,
        stepId: roadmapProgress.stepId,
        completedAt: roadmapProgress.completedAt,
      })
      .from(roadmapProgress)
      .where(eq(roadmapProgress.userId, req.dbUser!.id))
      .orderBy(desc(roadmapProgress.completedAt));

    res.json({ completed: rows });
  } catch (error) {
    console.error('GET /api/roadmaps/progress failed:', error);
    res.status(500).json({ error: 'Unable to load roadmap progress.' });
  }
});

app.post('/api/roadmaps/progress/toggle', requireAuth, async (req: AuthRequest, res) => {
  try {
    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
    const roadmapSlug = String(body['roadmapSlug'] || '').trim();
    const stepId = String(body['stepId'] || '').trim();

    if (!isValidRoadmapStep(roadmapSlug, stepId)) {
      res.status(400).json({ error: 'Invalid roadmap or milestone step.' });
      return;
    }

    const existing = await db
      .select()
      .from(roadmapProgress)
      .where(
        and(
          eq(roadmapProgress.userId, req.dbUser!.id),
          eq(roadmapProgress.roadmapSlug, roadmapSlug),
          eq(roadmapProgress.stepId, stepId)
        )
      )
      .limit(1);

    let toggled: 'completed' | 'removed' = 'completed';
    if (existing.length > 0) {
      await db.delete(roadmapProgress).where(eq(roadmapProgress.id, existing[0].id));
      toggled = 'removed';
    } else {
      await db
        .insert(roadmapProgress)
        .values({
          userId: req.dbUser!.id,
          roadmapSlug,
          stepId,
        })
        .onConflictDoNothing();
      toggled = 'completed';
    }

    const completed = await db
      .select({
        roadmapSlug: roadmapProgress.roadmapSlug,
        stepId: roadmapProgress.stepId,
        completedAt: roadmapProgress.completedAt,
      })
      .from(roadmapProgress)
      .where(eq(roadmapProgress.userId, req.dbUser!.id))
      .orderBy(desc(roadmapProgress.completedAt));

    res.json({ toggled, completed });
  } catch (error) {
    console.error('POST /api/roadmaps/progress/toggle failed:', error);
    res.status(500).json({ error: 'Unable to update roadmap milestone.' });
  }
});

// --- SKILL PRACTICE QUIZZES & CAMPUS LEADERBOARD ---
app.get('/api/quizzes/summary', requireAuth, async (req: AuthRequest, res) => {
  try {
    const [myAttempts, leaderboardRows] = await Promise.all([
      db
        .select()
        .from(quizAttempts)
        .where(eq(quizAttempts.userId, req.dbUser!.id))
        .orderBy(desc(quizAttempts.createdAt))
        .limit(40),
      // Public campus leaderboard: strictly select ONLY public fields (never email, phone, rollNumber)
      db
        .select({
          userId: users.id,
          displayName: users.displayName,
          college: users.college,
          branch: users.branch,
          btechYear: users.btechYear,
          totalXp: sql<number>`coalesce(sum(${quizAttempts.xpEarned}), 0)::int`,
          quizzesCompleted: sql<number>`count(${quizAttempts.id})::int`,
          avgAccuracy: sql<number>`round(avg(${quizAttempts.accuracyPercent}))::int`,
        })
        .from(quizAttempts)
        .innerJoin(users, eq(quizAttempts.userId, users.id))
        .where(notLike(users.uid, 'seed_lead_%'))
        .groupBy(users.id, users.displayName, users.college, users.branch, users.btechYear)
        .orderBy(
          desc(sql`coalesce(sum(${quizAttempts.xpEarned}), 0)`),
          desc(sql`avg(${quizAttempts.accuracyPercent})`)
        )
        .limit(15),
    ]);

    const bestByTopic: Record<
      string,
      { bestScore: number; totalQuestions: number; bestAccuracy: number; attempts: number }
    > = {};
    let totalXp = 0;

    for (const a of myAttempts) {
      totalXp += a.xpEarned;
      const existing = bestByTopic[a.topicSlug];
      if (!existing) {
        bestByTopic[a.topicSlug] = {
          bestScore: a.score,
          totalQuestions: a.totalQuestions,
          bestAccuracy: a.accuracyPercent,
          attempts: 1,
        };
      } else {
        existing.attempts += 1;
        if (a.score > existing.bestScore) existing.bestScore = a.score;
        if (a.accuracyPercent > existing.bestAccuracy) existing.bestAccuracy = a.accuracyPercent;
      }
    }

    res.json({
      totalXp,
      attempts: myAttempts,
      bestByTopic,
      leaderboard: leaderboardRows.map((row) => ({
        userId: row.userId,
        displayName: row.displayName || 'CSE Student',
        college: row.college || 'B.Tech CSE Campus',
        branch: row.branch || 'CSE',
        btechYear: row.btechYear ?? 2,
        totalXp: Number(row.totalXp),
        quizzesCompleted: Number(row.quizzesCompleted),
        avgAccuracy: Number(row.avgAccuracy),
      })),
    });
  } catch (error) {
    console.error('GET /api/quizzes/summary failed:', error);
    res.status(500).json({ error: 'Unable to load quiz stats and leaderboard.' });
  }
});

app.post('/api/quizzes/submit', requireAuth, async (req: AuthRequest, res) => {
  try {
    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
    const topicSlug = String(body['topicSlug'] || '').trim();
    const rawAnswers = body['answers'];
    const answers: Record<string, number> = {};

    if (rawAnswers && typeof rawAnswers === 'object' && !Array.isArray(rawAnswers)) {
      for (const [k, v] of Object.entries(rawAnswers as Record<string, unknown>)) {
        const parsed = Number(v);
        if (Number.isInteger(parsed)) {
          answers[k] = parsed;
        }
      }
    }

    const report = gradeQuizSubmission(topicSlug, answers);
    if (!report) {
      res.status(400).json({ error: 'Unknown quiz topic.' });
      return;
    }

    const [attempt] = await db
      .insert(quizAttempts)
      .values({
        userId: req.dbUser!.id,
        topicSlug: report.topicSlug,
        topicName: report.topicName,
        score: report.score,
        totalQuestions: report.totalQuestions,
        accuracyPercent: report.accuracyPercent,
        xpEarned: report.xpEarned,
      })
      .returning();

    res.status(201).json({ attempt, report });
  } catch (error) {
    console.error('POST /api/quizzes/submit failed:', error);
    res.status(500).json({ error: 'Unable to submit quiz right now.' });
  }
});

// --- TYPING ARENA & CAMPUS WPM LEADERBOARD ---
app.get('/api/typing/summary', requireAuth, async (req: AuthRequest, res) => {
  try {
    const [mySessions, leaderboardRows] = await Promise.all([
      db
        .select()
        .from(typingSessions)
        .where(eq(typingSessions.userId, req.dbUser!.id))
        .orderBy(desc(typingSessions.createdAt))
        .limit(30),
      // Public campus typing leaderboard: strictly select ONLY public fields (never email, phone, rollNumber)
      db
        .select({
          userId: users.id,
          displayName: users.displayName,
          college: users.college,
          branch: users.branch,
          btechYear: users.btechYear,
          bestWpm: sql<number>`max(${typingSessions.wpm})::int`,
          avgAccuracy: sql<number>`round(avg(${typingSessions.accuracyPercent}))::int`,
          totalXp: sql<number>`coalesce(sum(${typingSessions.xpEarned}), 0)::int`,
          sessionsCount: sql<number>`count(${typingSessions.id})::int`,
        })
        .from(typingSessions)
        .innerJoin(users, eq(typingSessions.userId, users.id))
        .where(notLike(users.uid, 'seed_lead_%'))
        .groupBy(users.id, users.displayName, users.college, users.branch, users.btechYear)
        .orderBy(
          desc(sql`max(${typingSessions.wpm})`),
          desc(sql`coalesce(sum(${typingSessions.xpEarned}), 0)`)
        )
        .limit(20),
    ]);

    let bestWpm = 0;
    let totalXp = 0;
    let accSum = 0;
    const bestByMode: Record<string, { bestWpm: number; bestScore: number; runs: number }> = {};

    for (const s of mySessions) {
      if (s.wpm > bestWpm) bestWpm = s.wpm;
      totalXp += s.xpEarned;
      accSum += s.accuracyPercent;
      const prev = bestByMode[s.mode];
      if (!prev) {
        bestByMode[s.mode] = { bestWpm: s.wpm, bestScore: s.score, runs: 1 };
      } else {
        prev.runs += 1;
        if (s.wpm > prev.bestWpm) prev.bestWpm = s.wpm;
        if (s.score > prev.bestScore) prev.bestScore = s.score;
      }
    }

    res.json({
      bestWpm,
      avgAccuracy: mySessions.length > 0 ? Math.round(accSum / mySessions.length) : 0,
      totalXp,
      totalRuns: mySessions.length,
      bestByMode,
      sessions: mySessions,
      leaderboard: leaderboardRows.map((row) => ({
        userId: row.userId,
        displayName: row.displayName || 'CSE Student',
        college: row.college || 'B.Tech CSE Campus',
        branch: row.branch || 'CSE',
        btechYear: row.btechYear ?? 2,
        bestWpm: Number(row.bestWpm),
        avgAccuracy: Number(row.avgAccuracy),
        totalXp: Number(row.totalXp),
        sessionsCount: Number(row.sessionsCount),
      })),
    });
  } catch (error) {
    console.error('GET /api/typing/summary failed:', error);
    res.status(500).json({ error: 'Unable to load typing stats and leaderboard.' });
  }
});

app.post('/api/typing/sessions', requireAuth, async (req: AuthRequest, res) => {
  try {
    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
    const rawMode = String(body['mode'] || '').trim();
    if (!isValidTypingMode(rawMode)) {
      res.status(400).json({ error: 'Invalid typing game mode.' });
      return;
    }

    const theme = String(body['theme'] || 'dsa').trim().slice(0, 40) || 'dsa';
    const wpm = Math.min(240, Math.max(0, Math.round(Number(body['wpm']) || 0)));
    const accuracyPercent = Math.min(100, Math.max(0, Math.round(Number(body['accuracyPercent']) || 0)));
    const score = Math.min(100000, Math.max(0, Math.round(Number(body['score']) || 0)));
    const maxCombo = Math.min(300, Math.max(0, Math.round(Number(body['maxCombo']) || 0)));
    const wordsTyped = Math.min(1000, Math.max(0, Math.round(Number(body['wordsTyped']) || 0)));
    const durationSeconds = Math.min(600, Math.max(5, Math.round(Number(body['durationSeconds']) || 30)));
    const rawOutcome = String(body['outcome'] || 'completed');
    const outcome: 'completed' | 'victory' | 'defeated' =
      rawOutcome === 'victory' || rawOutcome === 'defeated' ? rawOutcome : 'completed';

    // Server-authoritative XP calculation
    const xpEarned = calculateTypingXp({
      mode: rawMode,
      wpm,
      accuracyPercent,
      wordsTyped,
      maxCombo,
      outcome,
    });

    const [session] = await db
      .insert(typingSessions)
      .values({
        userId: req.dbUser!.id,
        mode: rawMode,
        theme,
        wpm,
        accuracyPercent,
        score,
        maxCombo,
        wordsTyped,
        durationSeconds,
        xpEarned,
        outcome,
      })
      .returning();

    res.status(201).json({ session });
  } catch (error) {
    console.error('POST /api/typing/sessions failed:', error);
    res.status(500).json({ error: 'Unable to save your typing session right now.' });
  }
});

// --- AI RESUME ANALYZER (SERVER-SIDE GEMINI) ---
let hydrogenDegradedUntil = 0;

function createGeminiClient(timeoutMs = 15000): GoogleGenAI | null {
  const apiKey = process.env['GEMINI_API_KEY'];
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      timeout: timeoutMs,
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function generateContentWithFallback(
  _ai: GoogleGenAI,
  params: {
    contents: string;
    config?: Record<string, unknown>;
  }
) {
  const modelChain =
    Date.now() < hydrogenDegradedUntil
      ? [
          { model: 'gemini-3.5-flash-lite', timeout: 14000 },
          { model: 'gemini-2.5-flash', timeout: 16000 },
        ]
      : [
          { model: 'gemini-4-hydrogen', timeout: 6500 },
          { model: 'gemini-3.5-flash-lite', timeout: 14000 },
          { model: 'gemini-2.5-flash', timeout: 16000 },
        ];

  let lastErr: unknown = null;
  for (const candidate of modelChain) {
    const client = createGeminiClient(candidate.timeout);
    if (!client) continue;
    try {
      return await client.models.generateContent({
        model: candidate.model,
        ...params,
      });
    } catch (err) {
      lastErr = err;
      if (candidate.model === 'gemini-4-hydrogen') {
        hydrogenDegradedUntil = Date.now() + 60_000;
      }
    }
  }

  throw lastErr instanceof Error ? lastErr : new Error('AI service is temporarily unavailable.');
}

app.get('/api/resume/analyses', requireAuth, async (req: AuthRequest, res) => {
  try {
    const analyses = await db
      .select()
      .from(resumeAnalyses)
      .where(eq(resumeAnalyses.userId, req.dbUser!.id))
      .orderBy(desc(resumeAnalyses.createdAt))
      .limit(12);
    res.json({ analyses });
  } catch (error) {
    console.error('GET /api/resume/analyses failed:', error);
    res.status(500).json({ error: 'Unable to load your resume analyses.' });
  }
});

async function analyzeResumePdfWithFallback(params: {
  pdfBase64: string;
  targetRole: string;
  extraNotes: string;
}): Promise<string> {
  const promptText = `You are an expert Indian & global B.Tech CSE technical recruiter and ATS resume specialist.
Read the attached PDF resume thoroughly (every section, project, skill, internship, metric, education, and achievement) and evaluate it for the target role: "${params.targetRole}".
Give a strict, honest, constructive ATS evaluation (score 0-100), a concise 2-sentence executive summary, 3-5 clear strengths, 5-8 missing high-impact technical keywords for "${params.targetRole}", 4-6 prioritized actionable improvements, and 3 strong rewritten STAR/XYZ resume bullet points with measurable impact.${
    params.extraNotes ? `\n\nADDITIONAL STUDENT NOTES:\n${params.extraNotes}` : ''
  }`;

  const interactionsCandidates =
    Date.now() < hydrogenDegradedUntil
      ? [{ model: 'gemini-3.5-flash-lite', timeout: 22000 }]
      : [
          { model: 'gemini-4-hydrogen', timeout: 6500 },
          { model: 'gemini-3.5-flash-lite', timeout: 22000 },
        ];

  let lastErr: unknown = null;
  for (const candidate of interactionsCandidates) {
    const client = createGeminiClient(candidate.timeout);
    if (!client) continue;
    try {
      const interaction = await withWallTimeout(
        client.interactions.create({
          model: candidate.model,
          input: [
            {
              type: 'document',
              mime_type: 'application/pdf',
              data: params.pdfBase64,
            },
            {
              type: 'text',
              text: promptText,
            },
          ],
          generation_config:
            candidate.model === 'gemini-3.5-flash-lite'
              ? { thinking_level: 'minimal' }
              : { thinking_level: 'low' },
          response_format: {
            type: 'text',
            mime_type: 'application/json',
            schema: {
              type: 'object',
              properties: {
                atsScore: { type: 'integer' },
                summary: { type: 'string' },
                strengths: { type: 'array', items: { type: 'string' } },
                missingKeywords: { type: 'array', items: { type: 'string' } },
                improvements: { type: 'array', items: { type: 'string' } },
                rewrittenBullets: { type: 'array', items: { type: 'string' } },
              },
              required: [
                'atsScore',
                'summary',
                'strengths',
                'missingKeywords',
                'improvements',
                'rewrittenBullets',
              ],
            },
          },
          store: false,
        }),
        candidate.timeout + 1000,
        candidate.model
      );
      const rawOut = interaction.output_text?.trim();
      if (rawOut) return rawOut;
    } catch (err) {
      lastErr = err;
      if (candidate.model === 'gemini-4-hydrogen') {
        hydrogenDegradedUntil = Date.now() + 60_000;
      }
    }
  }

  // Final multimodal fallback via gemini-2.5-flash
  const fallbackClient = createGeminiClient(24000);
  if (fallbackClient) {
    const response = await fallbackClient.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: [
        {
          inlineData: {
            mimeType: 'application/pdf',
            data: params.pdfBase64,
          },
        },
        promptText,
      ],
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            atsScore: { type: Type.INTEGER },
            summary: { type: Type.STRING },
            strengths: { type: Type.ARRAY, items: { type: Type.STRING } },
            missingKeywords: { type: Type.ARRAY, items: { type: Type.STRING } },
            improvements: { type: Type.ARRAY, items: { type: Type.STRING } },
            rewrittenBullets: { type: Type.ARRAY, items: { type: Type.STRING } },
          },
          required: [
            'atsScore',
            'summary',
            'strengths',
            'missingKeywords',
            'improvements',
            'rewrittenBullets',
          ],
        },
      },
    });
    if (response.text?.trim()) return response.text.trim();
  }

  throw lastErr instanceof Error ? lastErr : new Error('Unable to analyze PDF resume right now.');
}

app.post('/api/resume/analyze', requireAuth, async (req: AuthRequest, res) => {
  try {
    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
    const rawResumeText = String(body['resumeText'] || '');
    const resumeText = sanitizeResumeText(rawResumeText);
    const rawPdfBase64 = typeof body['pdfBase64'] === 'string' ? body['pdfBase64'] : '';
    const pdfBase64 = rawPdfBase64 ? extractBase64FromDataUrl(rawPdfBase64) : '';
    const targetRole = String(body['targetRole'] || 'SDE Intern / B.Tech CSE').trim().slice(0, 120);
    const fileName = String(body['fileName'] || (pdfBase64 ? 'Resume.pdf' : 'Pasted Resume'))
      .trim()
      .slice(0, 120);

    if (pdfBase64) {
      if (!isValidPdfBase64(pdfBase64)) {
        res.status(400).json({
          error: 'The uploaded file does not appear to be a valid PDF document.',
        });
        return;
      }
      if (estimateBase64ByteLength(pdfBase64) > MAX_RESUME_PDF_BYTES) {
        res.status(400).json({
          error: 'PDF resume is too large. Please upload a PDF under 5 MB.',
        });
        return;
      }
    } else if (resumeText.length < 80) {
      res.status(400).json({
        error: 'Please upload a PDF resume or paste at least 80 characters of resume text for an accurate ATS audit.',
      });
      return;
    }

    const ai = createGeminiClient();
    if (!ai) {
      res.status(503).json({ error: 'AI resume analyzer is temporarily unavailable. Please configure GEMINI_API_KEY.' });
      return;
    }

    let rawJsonText = '{}';
    if (pdfBase64) {
      rawJsonText = await analyzeResumePdfWithFallback({
        pdfBase64,
        targetRole,
        extraNotes: resumeText,
      });
    } else {
      const response = await generateContentWithFallback(ai, {
        contents: `You are an expert Indian & global B.Tech CSE technical recruiter and ATS resume specialist.
Evaluate the following student resume for the target role: "${targetRole}".
Give a strict, honest, constructive ATS evaluation (score 0-100), a concise 2-sentence executive summary, 3-5 clear strengths, 5-8 missing high-impact technical keywords for "${targetRole}", 4-6 prioritized actionable improvements, and 3 strong rewritten STAR/XYZ resume bullet points with measurable impact.

RESUME TEXT:
${resumeText}`,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              atsScore: { type: Type.INTEGER },
              summary: { type: Type.STRING },
              strengths: { type: Type.ARRAY, items: { type: Type.STRING } },
              missingKeywords: { type: Type.ARRAY, items: { type: Type.STRING } },
              improvements: { type: Type.ARRAY, items: { type: Type.STRING } },
              rewrittenBullets: { type: Type.ARRAY, items: { type: Type.STRING } },
            },
            required: [
              'atsScore',
              'summary',
              'strengths',
              'missingKeywords',
              'improvements',
              'rewrittenBullets',
            ],
          },
        },
      });
      rawJsonText = response.text || '{}';
    }

    const cleanedJson = rawJsonText
      .replace(/^```(?:json)?\s*/i, '')
      .replace(/\s*```$/i, '')
      .trim();

    const parsed = JSON.parse(cleanedJson || '{}') as {
      atsScore?: number;
      summary?: string;
      strengths?: string[];
      missingKeywords?: string[];
      improvements?: string[];
      rewrittenBullets?: string[];
    };

    const atsScore = Math.min(100, Math.max(0, Math.round(Number(parsed.atsScore) || 68)));
    const summary = String(parsed.summary || 'Resume evaluated for ATS readiness and technical clarity.').slice(0, 800);
    const strengths = Array.isArray(parsed.strengths)
      ? parsed.strengths.map((s) => String(s).slice(0, 260)).slice(0, 6)
      : [];
    const missingKeywords = Array.isArray(parsed.missingKeywords)
      ? parsed.missingKeywords.map((s) => String(s).slice(0, 60)).slice(0, 12)
      : [];
    const improvements = Array.isArray(parsed.improvements)
      ? parsed.improvements.map((s) => String(s).slice(0, 320)).slice(0, 8)
      : [];
    const rewrittenBullets = Array.isArray(parsed.rewrittenBullets)
      ? parsed.rewrittenBullets.map((s) => String(s).slice(0, 320)).slice(0, 5)
      : [];

    const [analysis] = await db
      .insert(resumeAnalyses)
      .values({
        userId: req.dbUser!.id,
        fileName,
        targetRole,
        atsScore,
        summary,
        strengths,
        missingKeywords,
        improvements,
        rewrittenBullets,
      })
      .returning();

    res.status(201).json({ analysis });
  } catch (error) {
    console.error('POST /api/resume/analyze failed:', error);
    const message = error instanceof Error ? error.message : 'Unable to analyze resume right now.';
    res.status(502).json({ error: `AI Resume Analyzer error: ${message}` });
  }
});

// --- APTITUDE MOCK TESTS SUBMISSION ---
app.post('/api/aptitude/submit', requireAuth, async (req: AuthRequest, res) => {
  try {
    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
    const testSlug = String(body['testSlug'] || '').trim();
    const rawAnswers = body['answers'];
    const answers: Record<string, number> = {};

    if (rawAnswers && typeof rawAnswers === 'object' && !Array.isArray(rawAnswers)) {
      for (const [k, v] of Object.entries(rawAnswers as Record<string, unknown>)) {
        const parsed = Number(v);
        if (Number.isInteger(parsed)) {
          answers[k] = parsed;
        }
      }
    }

    const report = gradeAptitudeMockTest(testSlug, answers);
    if (!report) {
      res.status(400).json({ error: 'Unknown aptitude mock test.' });
      return;
    }

    const [attempt] = await db
      .insert(quizAttempts)
      .values({
        userId: req.dbUser!.id,
        topicSlug: `aptitude-${report.testSlug}`,
        topicName: `Aptitude: ${report.testTitle}`,
        score: report.score,
        totalQuestions: report.totalQuestions,
        accuracyPercent: report.accuracyPercent,
        xpEarned: report.xpEarned,
      })
      .returning();

    res.status(201).json({ attempt, report });
  } catch (error) {
    console.error('POST /api/aptitude/submit failed:', error);
    res.status(500).json({ error: 'Unable to grade aptitude mock test right now.' });
  }
});

// --- SIRI & GEMINI VOICE-READY AI ASSISTANT (INTERACTIONS API) ---
function buildSiriGeminiSystemInstruction(
  user: NonNullable<AuthRequest['dbUser']>,
  mode: 'siri' | 'gemini'
): string {
  const studentContext = `Student Profile: Name="${user.displayName || 'CSE Student'}", Branch="${user.branch || 'CSE'}", Year=${user.btechYear || 2}, SkillLevel="${user.skillLevel || 'Intermediate'}".`;
  const styleRule =
    mode === 'siri'
      ? 'Voice Persona ("Siri Mode"): Answer warmly, conversationally, and briskly in 2 to 4 short sentences optimized to be spoken aloud. Avoid heavy markdown, ASCII tables, or raw punctuation clutter.'
      : 'Assistant Persona ("Gemini Mode"): Give clear, accurate, well-structured responses with crisp headings, key formulas, examples, or concise code snippets whenever helpful.';

  return `You are utsarang_sirii — the voice-first conversational AI assistant inside the UTSARANG platform for B.Tech CSE students.
${studentContext}
${styleRule}
Capabilities & Guidelines:
- Answer ANY question accurately and helpfully: DSA, OS, DBMS, Computer Networks, System Design, Python/C++/JS/SQL debugging, math, interview prep, aptitude shortcuts, hackathon ideas, coding contests (Codeforces, LeetCode, CodeChef), study planning, or everyday general knowledge & brainstorming.
- Respond in the user's natural language (English, Hindi, or Hinglish if they speak/type in Hinglish).
- If the user asks to navigate inside UTSARANG (e.g. Resume Analyzer, Interview Prep, Coding Contests, Online Interviews, Free 1-Hour Study Meet, Student AI & Server Perks, Typing Arena, Hackathons, Certifications, Dark/Light mode), let them know they can say "Open <feature>" or "Switch to dark mode" for instant one-step navigation.`;
}

function normalizeAssistantHistory(raw: unknown): StatelessAssistantHistoryItem[] {
  if (!Array.isArray(raw)) return [];
  const items: StatelessAssistantHistoryItem[] = [];
  for (const entry of raw.slice(-8)) {
    if (!entry || typeof entry !== 'object') continue;
    const role = (entry as { role?: string }).role === 'assistant' ? 'assistant' : 'user';
    const text = String((entry as { text?: string }).text || '').trim().slice(0, 800);
    if (text) items.push({ role, text });
  }
  return items;
}

function validateAudioPayload(rawBase64: unknown, rawMimeType: unknown): {
  audioBase64: string | null;
  audioMimeType: string | null;
} {
  if (typeof rawBase64 !== 'string' || !rawBase64.trim()) {
    return { audioBase64: null, audioMimeType: null };
  }
  const cleanBase64 = rawBase64.replace(/^data:[^;]+;base64,/, '').trim();
  // Limit uploaded audio clip size to ~4 MB base64
  if (cleanBase64.length > 5_500_000) {
    throw new Error('Voice clip is too long. Please keep recordings under 45 seconds.');
  }
  const allowedMimes = new Set(['audio/webm', 'audio/ogg', 'audio/mp4', 'audio/mpeg', 'audio/wav', 'audio/aac']);
  const baseMime = String(rawMimeType || 'audio/webm').split(';')[0].trim().toLowerCase();
  return {
    audioBase64: cleanBase64,
    audioMimeType: allowedMimes.has(baseMime) ? baseMime : 'audio/webm',
  };
}

function extractCitationsFromInteractionSteps(steps: unknown): Array<{ url: string; title?: string }> {
  if (!Array.isArray(steps)) return [];
  const seen = new Set<string>();
  const sources: Array<{ url: string; title?: string }> = [];
  for (const step of steps) {
    if (!step || typeof step !== 'object' || (step as { type?: string }).type !== 'model_output') continue;
    const content = (step as { content?: unknown }).content;
    if (!Array.isArray(content)) continue;
    for (const block of content) {
      if (!block || typeof block !== 'object' || (block as { type?: string }).type !== 'text') continue;
      const annotations = (block as { annotations?: unknown }).annotations;
      if (!Array.isArray(annotations)) continue;
      for (const ann of annotations) {
        if (
          ann &&
          typeof ann === 'object' &&
          (ann as { type?: string }).type === 'url_citation' &&
          typeof (ann as { url?: string }).url === 'string'
        ) {
          const url = (ann as { url: string }).url;
          if (!seen.has(url) && isSafeExternalUrl(url)) {
            seen.add(url);
            sources.push({
              url,
              title: typeof (ann as { title?: string }).title === 'string' ? (ann as { title: string }).title : undefined,
            });
          }
        }
      }
    }
  }
  return sources.slice(0, 5);
}

function withWallTimeout<T>(promise: Promise<T>, ms: number, label: string): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error(`${label} timed out after ${ms}ms`));
    }, ms);
    promise.then(
      (val) => {
        clearTimeout(timer);
        resolve(val);
      },
      (err) => {
        clearTimeout(timer);
        reject(err);
      }
    );
  });
}

async function createAssistantInteraction(params: {
  input: unknown;
  systemInstruction: string;
  mode: 'siri' | 'gemini';
  webGrounding: boolean;
}) {
  const candidates =
    Date.now() < hydrogenDegradedUntil
      ? [{ model: 'gemini-3.5-flash-lite', timeout: 25000 }]
      : [
          { model: 'gemini-4-hydrogen', timeout: 7500 },
          { model: 'gemini-3.5-flash-lite', timeout: 25000 },
        ];

  let lastErr: unknown = null;
  for (const candidate of candidates) {
    const client = createGeminiClient(candidate.timeout);
    if (!client) continue;
    try {
      const generationConfig =
        candidate.model === 'gemini-3.5-flash-lite'
          ? { thinking_level: 'minimal' as const }
          : { thinking_level: params.mode === 'siri' ? ('low' as const) : ('medium' as const) };

      return await withWallTimeout(
        client.interactions.create({
          model: candidate.model,
          input: params.input as Parameters<typeof client.interactions.create>[0]['input'],
          system_instruction: params.systemInstruction,
          generation_config: generationConfig,
          ...(params.webGrounding ? { tools: [{ type: 'google_search' as const }] } : {}),
          store: false,
        }),
        candidate.timeout + 1000,
        candidate.model
      );
    } catch (err) {
      lastErr = err;
      if (candidate.model === 'gemini-4-hydrogen') {
        hydrogenDegradedUntil = Date.now() + 5 * 60_000;
      }
    }
  }
  throw lastErr instanceof Error ? lastErr : new Error('Gemini AI Assistant is temporarily unavailable.');
}

async function createAssistantInteractionStream(params: {
  input: unknown;
  systemInstruction: string;
  mode: 'siri' | 'gemini';
  webGrounding: boolean;
}) {
  const candidates =
    Date.now() < hydrogenDegradedUntil
      ? [{ model: 'gemini-3.5-flash-lite', timeout: 25000 }]
      : [
          { model: 'gemini-4-hydrogen', timeout: 7500 },
          { model: 'gemini-3.5-flash-lite', timeout: 25000 },
        ];

  let lastErr: unknown = null;
  for (const candidate of candidates) {
    const client = createGeminiClient(candidate.timeout);
    if (!client) continue;
    try {
      const generationConfig =
        candidate.model === 'gemini-3.5-flash-lite'
          ? { thinking_level: 'minimal' as const }
          : { thinking_level: params.mode === 'siri' ? ('low' as const) : ('medium' as const) };

      return await withWallTimeout(
        client.interactions.create({
          model: candidate.model,
          input: params.input as Parameters<typeof client.interactions.create>[0]['input'],
          system_instruction: params.systemInstruction,
          generation_config: generationConfig,
          ...(params.webGrounding ? { tools: [{ type: 'google_search' as const }] } : {}),
          stream: true,
          store: false,
        }),
        candidate.timeout + 1000,
        candidate.model
      );
    } catch (err) {
      lastErr = err;
      if (candidate.model === 'gemini-4-hydrogen') {
        hydrogenDegradedUntil = Date.now() + 5 * 60_000;
      }
    }
  }
  throw lastErr instanceof Error ? lastErr : new Error('Gemini AI Assistant is temporarily unavailable.');
}

app.post('/api/ai/assistant', requireAuth, async (req: AuthRequest, res) => {
  try {
    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
    const message = String(body['message'] || '').trim().slice(0, 1600);
    const mode = body['mode'] === 'gemini' ? 'gemini' : 'siri';
    const webGrounding = Boolean(body['webGrounding']);
    const { audioBase64, audioMimeType } = validateAudioPayload(body['audioBase64'], body['audioMimeType']);

    if (!message && !audioBase64) {
      res.status(400).json({ error: 'Please type, speak, or record a voice message.' });
      return;
    }

    if (message && !audioBase64) {
      const action = parseSiriWorkspaceAction(message);
      if (action) {
        res.json({
          reply: action.spokenFeedback,
          navigateTab: action.navigateTab,
          navigationLabel: action.navigationLabel,
          uiAction: action.uiAction,
          actionQuery: action.actionQuery,
          sources: [],
        });
        return;
      }
    }

    if (!createGeminiClient()) {
      res.status(503).json({
        error: 'Gemini AI Assistant is unavailable because GEMINI_API_KEY is not configured in Settings > Secrets.',
      });
      return;
    }

    const history = normalizeAssistantHistory(body['history']);
    const inputSteps = buildAssistantInteractionInput({
      message,
      history,
      audioBase64,
      audioMimeType,
    });

    const interaction = await createAssistantInteraction({
      input: inputSteps,
      systemInstruction: buildSiriGeminiSystemInstruction(req.dbUser!, mode),
      mode,
      webGrounding,
    });

    const reply = (
      interaction.output_text ||
      'I heard you! Ask me any coding, career, or general question, or tell me which UTSARANG section to open.'
    ).trim();
    const sources = extractCitationsFromInteractionSteps(interaction.steps);

    res.json({
      reply,
      navigateTab: null,
      navigationLabel: null,
      uiAction: null,
      actionQuery: null,
      sources,
    });
  } catch (error) {
    console.error('POST /api/ai/assistant failed:', error);
    const message = error instanceof Error ? error.message : 'Assistant request failed.';
    res.status(502).json({ error: `AI Assistant error: ${message}` });
  }
});

app.post('/api/ai/assistant/stream', requireAuth, async (req: AuthRequest, res) => {
  const sendSse = (payload: Record<string, unknown>) => {
    res.write(`data: ${JSON.stringify(payload)}\n\n`);
  };

  try {
    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
    const message = String(body['message'] || '').trim().slice(0, 1600);
    const mode = body['mode'] === 'gemini' ? 'gemini' : 'siri';
    const webGrounding = Boolean(body['webGrounding']);
    const { audioBase64, audioMimeType } = validateAudioPayload(body['audioBase64'], body['audioMimeType']);

    if (!message && !audioBase64) {
      res.status(400).json({ error: 'Please type, speak, or record a voice message.' });
      return;
    }

    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders();

    if (message && !audioBase64) {
      const action = parseSiriWorkspaceAction(message);
      if (action) {
        sendSse({ type: 'delta', text: action.spokenFeedback });
        sendSse({
          type: 'done',
          reply: action.spokenFeedback,
          navigateTab: action.navigateTab,
          navigationLabel: action.navigationLabel,
          uiAction: action.uiAction,
          actionQuery: action.actionQuery,
          sources: [],
        });
        res.end();
        return;
      }
    }

    if (!createGeminiClient()) {
      sendSse({
        type: 'error',
        error: 'Gemini AI Assistant is unavailable because GEMINI_API_KEY is not configured in Settings > Secrets.',
      });
      res.end();
      return;
    }

    const history = normalizeAssistantHistory(body['history']);
    const inputSteps = buildAssistantInteractionInput({
      message,
      history,
      audioBase64,
      audioMimeType,
    });

    const stream = await createAssistantInteractionStream({
      input: inputSteps,
      systemInstruction: buildSiriGeminiSystemInstruction(req.dbUser!, mode),
      mode,
      webGrounding,
    });

    let fullReply = '';
    let completedSteps: unknown = undefined;

    for await (const event of stream) {
      if (event.event_type === 'step.delta' && event.delta?.type === 'text' && event.delta.text) {
        fullReply += event.delta.text;
        sendSse({ type: 'delta', text: event.delta.text });
      } else if (event.event_type === 'interaction.completed') {
        completedSteps = event.interaction?.steps;
        if (!fullReply && Array.isArray(completedSteps)) {
          const fallbackChunks: string[] = [];
          for (const st of completedSteps) {
            if (st && typeof st === 'object' && (st as { type?: string }).type === 'model_output') {
              const content = (st as { content?: unknown }).content;
              if (Array.isArray(content)) {
                for (const blk of content) {
                  if (blk && typeof blk === 'object' && (blk as { type?: string }).type === 'text' && typeof (blk as { text?: string }).text === 'string') {
                    fallbackChunks.push((blk as { text: string }).text);
                  }
                }
              }
            }
          }
          const extracted = fallbackChunks.join('').trim();
          if (extracted) {
            fullReply = extracted;
            sendSse({ type: 'delta', text: fullReply });
          }
        }
      }
    }

    const finalReply =
      fullReply.trim() ||
      'I am ready — ask any coding, interview, or general question, or say "Open Coding Contests".';
    const sources = extractCitationsFromInteractionSteps(completedSteps);

    sendSse({
      type: 'done',
      reply: finalReply,
      navigateTab: null,
      navigationLabel: null,
      uiAction: null,
      actionQuery: null,
      sources,
    });
    res.end();
  } catch (error) {
    console.error('POST /api/ai/assistant/stream failed:', error);
    const errMsg = error instanceof Error ? error.message : 'Streaming assistant request failed.';
    if (!res.headersSent) {
      res.status(502).json({ error: `AI Assistant error: ${errMsg}` });
    } else {
      sendSse({ type: 'error', error: `AI Assistant error: ${errMsg}` });
      res.end();
    }
  }
});

// --- CODING CONTESTS & ALERTS (CODEFORCES, LEETCODE, CODECHEF) ---
app.get('/api/contests', optionalAuth, async (req: AuthRequest, res) => {
  try {
    const contests = await getUpcomingContestsList();
    let alerts: Array<typeof contestAlerts.$inferSelect> = [];
    if (req.dbUser) {
      alerts = await db
        .select()
        .from(contestAlerts)
        .where(eq(contestAlerts.userId, req.dbUser.id))
        .orderBy(desc(contestAlerts.createdAt));
    }

    res.json({
      contests,
      alerts,
      subscribedPlatforms: alerts
        .filter((a) => a.contestExternalId === 'ALL')
        .map((a) => a.platform),
      subscribedContestIds: alerts
        .filter((a) => a.contestExternalId !== 'ALL')
        .map((a) => a.contestExternalId),
    });
  } catch (error) {
    console.error('GET /api/contests failed:', error);
    res.status(500).json({ error: 'Unable to load coding contests right now.' });
  }
});

app.post('/api/contests/sync', requireAuth, async (req: AuthRequest, res) => {
  try {
    const syncSummary = await syncCodingContests(true);
    const contests = await getUpcomingContestsList();
    const alerts = await db
      .select()
      .from(contestAlerts)
      .where(eq(contestAlerts.userId, req.dbUser!.id))
      .orderBy(desc(contestAlerts.createdAt));

    res.json({
      syncSummary,
      contests,
      alerts,
      subscribedPlatforms: alerts
        .filter((a) => a.contestExternalId === 'ALL')
        .map((a) => a.platform),
      subscribedContestIds: alerts
        .filter((a) => a.contestExternalId !== 'ALL')
        .map((a) => a.contestExternalId),
    });
  } catch (error) {
    console.error('POST /api/contests/sync failed:', error);
    res.status(500).json({ error: 'Unable to sync live coding contests right now.' });
  }
});

app.post('/api/contests/alerts/toggle', requireAuth, async (req: AuthRequest, res) => {
  try {
    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
    const platform = String(body['platform'] || '').trim();
    if (!['Codeforces', 'LeetCode', 'CodeChef'].includes(platform)) {
      res.status(400).json({ error: 'Platform must be Codeforces, LeetCode, or CodeChef.' });
      return;
    }

    const contestExternalId = String(body['contestExternalId'] || 'ALL').trim().slice(0, 120) || 'ALL';
    const contestName = String(body['contestName'] || `All Upcoming ${platform} Contests`)
      .trim()
      .slice(0, 180);
    const remindMinutesBefore = Math.min(180, Math.max(5, Number(body['remindMinutesBefore']) || 30));

    const existing = await db
      .select()
      .from(contestAlerts)
      .where(
        and(
          eq(contestAlerts.userId, req.dbUser!.id),
          eq(contestAlerts.platform, platform),
          eq(contestAlerts.contestExternalId, contestExternalId)
        )
      )
      .limit(1);

    let enabled = false;
    if (existing.length > 0) {
      await db.delete(contestAlerts).where(eq(contestAlerts.id, existing[0].id));
      enabled = false;
    } else {
      await db.insert(contestAlerts).values({
        userId: req.dbUser!.id,
        platform,
        contestExternalId,
        contestName,
        remindMinutesBefore,
      });
      enabled = true;

      // Dispatch an immediate confirmation notification so alerts show up right in the bell menu
      await db.insert(notifications).values({
        userId: req.dbUser!.id,
        category: 'deadline',
        title:
          contestExternalId === 'ALL'
            ? `${platform} Contest Alerts Activated`
            : `Reminder Set: ${contestName}`,
        message:
          contestExternalId === 'ALL'
            ? `You will receive automatic alerts for upcoming ${platform} rated contests (${remindMinutesBefore} min reminder window).`
            : `We saved your alert for ${contestName} on ${platform}. Download the .ics reminder anytime from Coding Contests.`,
        isRead: false,
      });
    }

    const alerts = await db
      .select()
      .from(contestAlerts)
      .where(eq(contestAlerts.userId, req.dbUser!.id))
      .orderBy(desc(contestAlerts.createdAt));

    res.json({
      enabled,
      alerts,
      subscribedPlatforms: alerts
        .filter((a) => a.contestExternalId === 'ALL')
        .map((a) => a.platform),
      subscribedContestIds: alerts
        .filter((a) => a.contestExternalId !== 'ALL')
        .map((a) => a.contestExternalId),
    });
  } catch (error) {
    console.error('POST /api/contests/alerts/toggle failed:', error);
    res.status(500).json({ error: 'Unable to update contest alert preference.' });
  }
});

// --- FREE 1-HOUR STUDY MEET ROOMS (GOOGLE MEET-STYLE) ---
function normalizeMeetCode(raw: string): string {
  return raw.trim().replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 24);
}

app.get('/api/meet/rooms', requireAuth, async (req: AuthRequest, res) => {
  try {
    const now = new Date();
    const rooms = await db
      .select({
        id: meetRooms.id,
        roomCode: meetRooms.roomCode,
        title: meetRooms.title,
        topic: meetRooms.topic,
        hostUserId: meetRooms.hostUserId,
        hostName: users.displayName,
        createdAt: meetRooms.createdAt,
        expiresAt: meetRooms.expiresAt,
        isEnded: meetRooms.isEnded,
      })
      .from(meetRooms)
      .innerJoin(users, eq(meetRooms.hostUserId, users.id))
      .where(
        or(
          and(eq(meetRooms.isEnded, false), gte(meetRooms.expiresAt, now)),
          eq(meetRooms.hostUserId, req.dbUser!.id)
        )
      )
      .orderBy(desc(meetRooms.createdAt))
      .limit(20);

    const activeCutoff = new Date(Date.now() - 45_000);
    const roomIds = rooms.map((r) => r.id);
    const activeCounts =
      roomIds.length > 0
        ? await db
            .select({
              roomId: meetRoomParticipants.roomId,
              total: sql<number>`count(*)::int`,
            })
            .from(meetRoomParticipants)
            .where(
              and(
                inArray(meetRoomParticipants.roomId, roomIds),
                gte(meetRoomParticipants.lastSeenAt, activeCutoff)
              )
            )
            .groupBy(meetRoomParticipants.roomId)
        : [];
    const countMap = new Map(activeCounts.map((c) => [c.roomId, Number(c.total)]));

    res.json({
      rooms: rooms.map((r) => {
        const timing = computeMeetRoomRemaining(r.expiresAt, r.isEnded, now.getTime());
        return {
          ...r,
          hostName: r.hostName || 'CSE Host',
          remainingSeconds: timing.remainingSeconds,
          expired: timing.isExpired,
          activeParticipants: countMap.get(r.id) || 0,
        };
      }),
    });
  } catch (error) {
    console.error('GET /api/meet/rooms failed:', error);
    res.status(500).json({ error: 'Unable to load Study Meet rooms.' });
  }
});

app.post('/api/meet/rooms', requireAuth, async (req: AuthRequest, res) => {
  try {
    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
    const title =
      String(body['title'] || '').trim().slice(0, 120) ||
      `${req.dbUser!.displayName || 'CSE'}'s Study Meet`;
    const topic =
      String(body['topic'] || 'Mock Interview & DSA Study Session')
        .trim()
        .slice(0, 160);

    const rawCode = crypto.randomBytes(6).toString('base64url').replace(/[_-]/g, 'x').toLowerCase();
    const roomCode = `${rawCode.slice(0, 3)}-${rawCode.slice(3, 7)}-${rawCode.slice(7, 10)}`;
    const now = new Date();
    const expiresAt = new Date(now.getTime() + MEET_DURATION_MS);

    const [created] = await db
      .insert(meetRooms)
      .values({
        roomCode,
        title,
        topic,
        hostUserId: req.dbUser!.id,
        createdAt: now,
        expiresAt,
        isEnded: false,
      })
      .returning();

    await db
      .insert(meetRoomParticipants)
      .values({
        roomId: created.id,
        userId: req.dbUser!.id,
        handRaised: false,
        micOn: true,
        camOn: true,
        lastSeenAt: now,
      })
      .onConflictDoNothing();

    await db.insert(meetRoomMessages).values({
      roomId: created.id,
      userId: req.dbUser!.id,
      content: `Started a free 60-minute Study Meet: "${created.title}". Share the link to invite teammates!`,
    });

    res.status(201).json({
      room: {
        ...created,
        hostName: req.dbUser!.displayName || 'CSE Host',
        remainingSeconds: 3600,
        expired: false,
        activeParticipants: 1,
      },
    });
  } catch (error) {
    console.error('POST /api/meet/rooms failed:', error);
    res.status(500).json({ error: 'Unable to create a Study Meet link right now.' });
  }
});

app.get('/api/meet/rooms/:code', requireAuth, async (req: AuthRequest, res) => {
  const code = normalizeMeetCode(String(req.params['code'] || ''));
  if (!code) {
    res.status(400).json({ error: 'Invalid meeting code.' });
    return;
  }

  try {
    const [roomRow] = await db
      .select({
        id: meetRooms.id,
        roomCode: meetRooms.roomCode,
        title: meetRooms.title,
        topic: meetRooms.topic,
        hostUserId: meetRooms.hostUserId,
        hostName: users.displayName,
        createdAt: meetRooms.createdAt,
        expiresAt: meetRooms.expiresAt,
        isEnded: meetRooms.isEnded,
      })
      .from(meetRooms)
      .innerJoin(users, eq(meetRooms.hostUserId, users.id))
      .where(eq(meetRooms.roomCode, code))
      .limit(1);

    if (!roomRow) {
      res.status(404).json({ error: 'Meeting room not found. Check the link or create a new 1-hour room.' });
      return;
    }

    const now = new Date();
    const timing = computeMeetRoomRemaining(roomRow.expiresAt, roomRow.isEnded, now.getTime());
    if (timing.isExpired) {
      res.status(410).json({
        error: 'This free 1-hour Study Meet link has expired. Create a new room to continue.',
        expired: true,
        room: {
          ...roomRow,
          hostName: roomRow.hostName || 'CSE Host',
          remainingSeconds: 0,
          expired: true,
        },
      });
      return;
    }

    const activeCutoff = new Date(Date.now() - 45_000);
    const signalCutoff = new Date(Date.now() - 45_000);
    const sinceSignalId = parsePositiveInt(req.query['sinceSignalId']) || 0;

    // Strictly select ONLY public participant fields (never email, phone, rollNumber)
    const [participantRows, messageRows, signalRows] = await Promise.all([
      db
        .select({
          userId: meetRoomParticipants.userId,
          handRaised: meetRoomParticipants.handRaised,
          micOn: meetRoomParticipants.micOn,
          camOn: meetRoomParticipants.camOn,
          lastSeenAt: meetRoomParticipants.lastSeenAt,
          displayName: users.displayName,
          college: users.college,
          branch: users.branch,
          btechYear: users.btechYear,
        })
        .from(meetRoomParticipants)
        .innerJoin(users, eq(meetRoomParticipants.userId, users.id))
        .where(
          and(
            eq(meetRoomParticipants.roomId, roomRow.id),
            gte(meetRoomParticipants.lastSeenAt, activeCutoff)
          )
        )
        .orderBy(asc(meetRoomParticipants.joinedAt)),
      db
        .select({
          id: meetRoomMessages.id,
          userId: meetRoomMessages.userId,
          content: meetRoomMessages.content,
          createdAt: meetRoomMessages.createdAt,
          senderName: users.displayName,
        })
        .from(meetRoomMessages)
        .innerJoin(users, eq(meetRoomMessages.userId, users.id))
        .where(eq(meetRoomMessages.roomId, roomRow.id))
        .orderBy(asc(meetRoomMessages.createdAt))
        .limit(120),
      db
        .select()
        .from(meetSignals)
        .where(
          and(
            eq(meetSignals.roomId, roomRow.id),
            eq(meetSignals.toUserId, req.dbUser!.id),
            gte(meetSignals.createdAt, signalCutoff)
          )
        )
        .orderBy(asc(meetSignals.id))
        .limit(60),
    ]);

    const filteredSignals = signalRows.filter((s) => s.id > sinceSignalId);

    res.json({
      room: {
        ...roomRow,
        hostName: roomRow.hostName || 'CSE Host',
        remainingSeconds: timing.remainingSeconds,
        expired: false,
      },
      participants: participantRows.map((p) => ({
        userId: p.userId,
        displayName: p.displayName || 'CSE Student',
        college: p.college || 'B.Tech CSE',
        branch: p.branch || 'CSE',
        btechYear: p.btechYear ?? 2,
        handRaised: p.handRaised,
        micOn: p.micOn,
        camOn: p.camOn,
        isHost: p.userId === roomRow.hostUserId,
        lastSeenAt: p.lastSeenAt,
      })),
      messages: messageRows.map((m) => ({
        id: m.id,
        userId: m.userId,
        senderName: m.senderName || 'CSE Student',
        content: m.content,
        createdAt: m.createdAt,
      })),
      signals: filteredSignals,
    });
  } catch (error) {
    console.error('GET /api/meet/rooms/:code failed:', error);
    res.status(500).json({ error: 'Unable to load Study Meet room.' });
  }
});

app.post('/api/meet/rooms/:code/join', requireAuth, async (req: AuthRequest, res) => {
  const code = normalizeMeetCode(String(req.params['code'] || ''));
  if (!code) {
    res.status(400).json({ error: 'Invalid meeting code.' });
    return;
  }

  try {
    const [room] = await db.select().from(meetRooms).where(eq(meetRooms.roomCode, code)).limit(1);
    if (!room) {
      res.status(404).json({ error: 'Meeting room not found.' });
      return;
    }

    const now = new Date();
    const timing = computeMeetRoomRemaining(room.expiresAt, room.isEnded, now.getTime());
    if (timing.isExpired) {
      res.status(410).json({
        error: 'This free 1-hour Study Meet link has expired.',
        expired: true,
      });
      return;
    }

    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
    const micOn = Boolean(body['micOn'] ?? true);
    const camOn = Boolean(body['camOn'] ?? true);
    const handRaised = Boolean(body['handRaised'] ?? false);

    await db
      .insert(meetRoomParticipants)
      .values({
        roomId: room.id,
        userId: req.dbUser!.id,
        micOn,
        camOn,
        handRaised,
        lastSeenAt: now,
      })
      .onConflictDoUpdate({
        target: [meetRoomParticipants.roomId, meetRoomParticipants.userId],
        set: { micOn, camOn, handRaised, lastSeenAt: now },
      });

    res.json({ ok: true, remainingSeconds: timing.remainingSeconds });
  } catch (error) {
    console.error('POST /api/meet/rooms/:code/join failed:', error);
    res.status(500).json({ error: 'Unable to sync meeting presence.' });
  }
});

app.post('/api/meet/rooms/:code/leave', requireAuth, async (req: AuthRequest, res) => {
  const code = normalizeMeetCode(String(req.params['code'] || ''));
  if (!code) {
    res.status(400).json({ error: 'Invalid meeting code.' });
    return;
  }
  try {
    const [room] = await db.select().from(meetRooms).where(eq(meetRooms.roomCode, code)).limit(1);
    if (room) {
      await db
        .delete(meetRoomParticipants)
        .where(
          and(
            eq(meetRoomParticipants.roomId, room.id),
            eq(meetRoomParticipants.userId, req.dbUser!.id)
          )
        );
    }
    res.json({ ok: true });
  } catch (error) {
    console.error('POST /api/meet/rooms/:code/leave failed:', error);
    res.status(500).json({ error: 'Unable to leave room.' });
  }
});

app.post('/api/meet/rooms/:code/messages', requireAuth, async (req: AuthRequest, res) => {
  const code = normalizeMeetCode(String(req.params['code'] || ''));
  const content = String((req.body as Record<string, unknown>)?.['content'] || '').trim();
  if (!code || !content || content.length > 800) {
    res.status(400).json({ error: 'Message must be between 1 and 800 characters.' });
    return;
  }

  try {
    const [room] = await db.select().from(meetRooms).where(eq(meetRooms.roomCode, code)).limit(1);
    if (!room) {
      res.status(404).json({ error: 'Meeting room not found.' });
      return;
    }

    const timing = computeMeetRoomRemaining(room.expiresAt, room.isEnded, Date.now());
    if (timing.isExpired) {
      res.status(410).json({ error: 'This free 1-hour Study Meet has expired.', expired: true });
      return;
    }

    const [created] = await db
      .insert(meetRoomMessages)
      .values({
        roomId: room.id,
        userId: req.dbUser!.id,
        content,
      })
      .returning();

    res.status(201).json({
      message: {
        id: created.id,
        userId: created.userId,
        senderName: req.dbUser!.displayName || 'CSE Student',
        content: created.content,
        createdAt: created.createdAt,
      },
    });
  } catch (error) {
    console.error('POST /api/meet/rooms/:code/messages failed:', error);
    res.status(500).json({ error: 'Unable to send room message.' });
  }
});

app.post('/api/meet/rooms/:code/signals', requireAuth, async (req: AuthRequest, res) => {
  const code = normalizeMeetCode(String(req.params['code'] || ''));
  const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
  const toUserId = parsePositiveInt(body['toUserId']);
  const signalType = String(body['signalType'] || '');
  const payload = String(body['payload'] || '');

  if (
    !code ||
    !toUserId ||
    !['offer', 'answer', 'ice'].includes(signalType) ||
    !payload ||
    payload.length > 16000
  ) {
    res.status(400).json({ error: 'Invalid WebRTC signaling payload.' });
    return;
  }

  try {
    const [room] = await db.select().from(meetRooms).where(eq(meetRooms.roomCode, code)).limit(1);
    if (!room) {
      res.status(404).json({ error: 'Meeting room not found.' });
      return;
    }

    const timing = computeMeetRoomRemaining(room.expiresAt, room.isEnded, Date.now());
    if (timing.isExpired) {
      res.status(410).json({ error: 'Meeting room expired.', expired: true });
      return;
    }

    const [created] = await db
      .insert(meetSignals)
      .values({
        roomId: room.id,
        fromUserId: req.dbUser!.id,
        toUserId,
        signalType,
        payload,
      })
      .returning();

    res.status(201).json({ signal: created });
  } catch (error) {
    console.error('POST /api/meet/rooms/:code/signals failed:', error);
    res.status(500).json({ error: 'Unable to relay signal.' });
  }
});

app.post('/api/meet/rooms/:code/end', requireAuth, async (req: AuthRequest, res) => {
  const code = normalizeMeetCode(String(req.params['code'] || ''));
  if (!code) {
    res.status(400).json({ error: 'Invalid meeting code.' });
    return;
  }
  try {
    const [room] = await db.select().from(meetRooms).where(eq(meetRooms.roomCode, code)).limit(1);
    if (!room) {
      res.status(404).json({ error: 'Meeting room not found.' });
      return;
    }
    if (room.hostUserId !== req.dbUser!.id && req.dbUser!.role !== 'admin') {
      res.status(403).json({ error: 'Only the room host can end the meeting for everyone.' });
      return;
    }
    await db.update(meetRooms).set({ isEnded: true }).where(eq(meetRooms.id, room.id));
    res.json({ ok: true });
  } catch (error) {
    console.error('POST /api/meet/rooms/:code/end failed:', error);
    res.status(500).json({ error: 'Unable to end meeting.' });
  }
});

// --- STUDENT PERKS, AI DISCOUNTS, FREE CREDITS & REDDIT PLAYBOOKS ---
app.get('/api/student-perks', optionalAuth, async (req: AuthRequest, res) => {
  try {
    const redditThreads = await getStoredRedditPerkThreads();
    let claims: Array<typeof studentPerkClaims.$inferSelect> = [];
    if (req.dbUser) {
      claims = await db
        .select()
        .from(studentPerkClaims)
        .where(eq(studentPerkClaims.userId, req.dbUser.id))
        .orderBy(desc(studentPerkClaims.updatedAt));
    }
    const claimedSlugs = claims.filter((c) => c.status === 'claimed').map((c) => c.perkSlug);
    const summary = calculateStudentPerksSummary(STUDENT_PERK_PLAYBOOKS, claimedSlugs);

    res.json({
      playbooks: STUDENT_PERK_PLAYBOOKS,
      claims,
      redditThreads,
      summary,
    });
  } catch (error) {
    console.error('GET /api/student-perks failed:', error);
    res.status(500).json({ error: 'Unable to load student perks and free credit playbooks.' });
  }
});

app.post('/api/student-perks/claim', requireAuth, async (req: AuthRequest, res) => {
  try {
    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
    const perkSlug = String(body['perkSlug'] || '').trim();
    const playbook = STUDENT_PERK_PLAYBOOKS.find((p) => p.slug === perkSlug);
    if (!playbook) {
      res.status(400).json({ error: 'Unknown student perk playbook.' });
      return;
    }

    const action = String(body['action'] || 'toggle');
    const [existing] = await db
      .select()
      .from(studentPerkClaims)
      .where(
        and(
          eq(studentPerkClaims.userId, req.dbUser!.id),
          eq(studentPerkClaims.perkSlug, perkSlug)
        )
      )
      .limit(1);

    if (action === 'toggle_step') {
      const stepIndex = Number(body['stepIndex']);
      if (!Number.isInteger(stepIndex) || stepIndex < 0 || stepIndex > 30) {
        res.status(400).json({ error: 'Invalid setup step index.' });
        return;
      }
      const prevSteps = Array.isArray(existing?.completedSteps) ? existing.completedSteps : [];
      const nextSet = new Set(prevSteps);
      if (nextSet.has(stepIndex)) nextSet.delete(stepIndex);
      else nextSet.add(stepIndex);
      const nextSteps = Array.from(nextSet).sort((a, b) => a - b);

      await db
        .insert(studentPerkClaims)
        .values({
          userId: req.dbUser!.id,
          perkSlug,
          status: existing?.status || 'in_progress',
          completedSteps: nextSteps,
          updatedAt: new Date(),
        })
        .onConflictDoUpdate({
          target: [studentPerkClaims.userId, studentPerkClaims.perkSlug],
          set: {
            completedSteps: nextSteps,
            updatedAt: new Date(),
          },
        });
    } else {
      const nextStatus = existing?.status === 'claimed' ? 'in_progress' : 'claimed';
      await db
        .insert(studentPerkClaims)
        .values({
          userId: req.dbUser!.id,
          perkSlug,
          status: nextStatus,
          completedSteps: existing?.completedSteps || [],
          updatedAt: new Date(),
        })
        .onConflictDoUpdate({
          target: [studentPerkClaims.userId, studentPerkClaims.perkSlug],
          set: {
            status: nextStatus,
            updatedAt: new Date(),
          },
        });
    }

    const claims = await db
      .select()
      .from(studentPerkClaims)
      .where(eq(studentPerkClaims.userId, req.dbUser!.id))
      .orderBy(desc(studentPerkClaims.updatedAt));
    const claimedSlugs = claims.filter((c) => c.status === 'claimed').map((c) => c.perkSlug);
    const summary = calculateStudentPerksSummary(STUDENT_PERK_PLAYBOOKS, claimedSlugs);

    res.json({ claims, summary });
  } catch (error) {
    console.error('POST /api/student-perks/claim failed:', error);
    res.status(500).json({ error: 'Unable to save perk progress.' });
  }
});

app.post('/api/student-perks/reddit-sync', requireAuth, async (_req: AuthRequest, res) => {
  try {
    const syncResult = await syncRedditStudentPerkThreads();
    res.json(syncResult);
  } catch (error) {
    console.error('POST /api/student-perks/reddit-sync failed:', error);
    res.status(500).json({ error: 'Unable to sync Reddit community threads right now.' });
  }
});

app.post('/api/student-perks/research', requireAuth, async (req: AuthRequest, res) => {
  try {
    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
    const query = String(body['query'] || '').trim().slice(0, 120);
    if (query.length < 2) {
      res.status(400).json({ error: 'Enter an AI model, cloud server, or developer tool name.' });
      return;
    }

    // 1. Check live Reddit posts for this tool/model/server (community fallback & real student workarounds)
    const redditMatches = await searchLiveRedditForTool(query);

    // 2. Check our curated verified catalog for direct or token-based hits
    const stopWords = new Set([
      'student',
      'students',
      'discount',
      'discounts',
      'free',
      'credit',
      'credits',
      'india',
      'how',
      'get',
      'claim',
      'setup',
      'model',
      'models',
      'server',
      'servers',
      'for',
      'the',
      'and',
      'with',
      'pro',
      'api',
    ]);
    const qLower = query.toLowerCase();
    const meaningfulTokens = qLower
      .split(/[^a-z0-9+.#]+/)
      .filter((t) => t.length >= 2 && !stopWords.has(t));

    const matchedCatalog = STUDENT_PERK_PLAYBOOKS.filter((p) => {
      const hay = `${p.title} ${p.provider} ${p.benefitHeadline} ${p.includedModelsOrResources.join(' ')}`.toLowerCase();
      if (hay.includes(qLower)) return true;
      return meaningfulTokens.length > 0 && meaningfulTokens.some((tok) => hay.includes(tok));
    }).slice(0, 2);

    const buildFallbackGuide = () => ({
      toolName: matchedCatalog[0]?.title || query,
      discountSummary:
        matchedCatalog[0]?.benefitHeadline ||
        `No single automatic student coupon was confirmed for "${query}"; verify academic eligibility via .ac.in / .edu email or SheerID and check the Reddit threads & free-tier alternatives below.`,
      hasOfficialStudentDiscount: matchedCatalog.length > 0,
      eligibility:
        matchedCatalog[0]?.verificationMethod ||
        'College email (.ac.in / .edu), GitHub Student Developer Pack, or SheerID student ID card verification.',
      claimSteps:
        matchedCatalog[0]?.claimSteps || [
          `Open the official ${query} pricing or Education page to check for GitHub Student Pack or SheerID student eligibility.`,
          'Verify academic status with your official college email or a dated B.Tech ID card / fee receipt.',
          'Cross-check the live Reddit discussions below (r/Btechtards, r/developersIndia, r/GithubStudentPack) for working regional tips.',
          'If no direct student discount exists, use the legal free API tiers or cloud credits listed in Alternatives below.',
        ],
      setupSteps:
        matchedCatalog[0]?.setupAndBillingGuardSteps || [
          'Configure a hard spending cap or budget alert before entering any billing instrument.',
          'Store all API keys strictly in server-side .env files and rotate keys after hackathon demos.',
        ],
      freePaidModelAlternatives: [
        'GitHub Student Pack -> Free GitHub Copilot Pro + GitHub Models API (GPT-4o / Llama / Mistral prototyping)',
        'Google AI Studio -> Free Gemini API tier (no credit card required)',
        'Azure for Students ($100, no card) + Oracle Cloud Always Free (4 ARM OCPUs, 24GB RAM VPS)',
        'Groq & OpenRouter :free -> Fast free-tier LLM endpoints for student projects',
      ],
      redditTakeaways:
        redditMatches.length > 0
          ? redditMatches.map((r) => `${r.subreddit}: ${r.title}`)
          : ['Search r/Btechtards, r/developersIndia, and r/LocalLLaMA for fresh student credit threads.'],
    });

    const redditDigest = redditMatches
      .map((t, i) => `${i + 1}. [${t.subreddit}] (${t.upvotes} upvotes) ${t.title} — ${t.excerpt}`)
      .join('\n');

    const catalogDigest = matchedCatalog
      .map((c) => `${c.title} (${c.benefitHeadline}): ${c.claimSteps.join(' | ')}`)
      .join('\n');

    const ai = createGeminiClient();
    if (ai) {
      try {
        const response = await generateContentWithFallback(ai, {
          contents: `You are an expert CSE student mentor specializing in legitimate student discounts, free cloud credits, free paid AI model access, and Reddit community workarounds (r/Btechtards, r/developersIndia, r/GithubStudentPack, r/selfhosted, r/LocalLLaMA).
A B.Tech CSE student is asking how to get a student discount, free credits, or free access + complete setup for: "${query}".

${catalogDigest ? `VERIFIED CATALOG NOTES:\n${catalogDigest}\n` : ''}
${redditDigest ? `LIVE REDDIT COMMUNITY POSTS FOUND:\n${redditDigest}\n` : 'No direct live Reddit posts returned; draw upon well-known verified student programs and r/Btechtards / r/developersIndia / r/LocalLLaMA community methods.'}

Return a practical, strictly honest, complete setup guide in JSON. Never invent fake coupon codes or unethical/cracked methods; if a tool has no direct student discount, state that honestly and give the exact legal free tier, API credit path, or free paid-model alternative students use (like GitHub Student Pack, Google AI Studio, Azure for Students, Oracle Always Free, GitHub Models, Groq, OpenRouter :free).`,
          config: {
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                toolName: { type: Type.STRING },
                discountSummary: { type: Type.STRING },
                hasOfficialStudentDiscount: { type: Type.BOOLEAN },
                eligibility: { type: Type.STRING },
                claimSteps: { type: Type.ARRAY, items: { type: Type.STRING } },
                setupSteps: { type: Type.ARRAY, items: { type: Type.STRING } },
                freePaidModelAlternatives: { type: Type.ARRAY, items: { type: Type.STRING } },
                redditTakeaways: { type: Type.ARRAY, items: { type: Type.STRING } },
              },
              required: [
                'toolName',
                'discountSummary',
                'hasOfficialStudentDiscount',
                'eligibility',
                'claimSteps',
                'setupSteps',
                'freePaidModelAlternatives',
                'redditTakeaways',
              ],
            },
          },
        });

        const rawText = (response.text || '{}')
          .trim()
          .replace(/^```json\s*/i, '')
          .replace(/^```\s*/i, '')
          .replace(/```$/i, '')
          .trim();
        const parsed = JSON.parse(rawText) as Record<string, unknown>;
        res.json({
          query,
          usedRedditFallback: redditMatches.length > 0,
          redditThreads: redditMatches,
          guide: {
            toolName: String(parsed['toolName'] || query).slice(0, 120),
            discountSummary: String(parsed['discountSummary'] || '').slice(0, 420),
            hasOfficialStudentDiscount: Boolean(parsed['hasOfficialStudentDiscount']),
            eligibility: String(parsed['eligibility'] || '').slice(0, 320),
            claimSteps: Array.isArray(parsed['claimSteps'])
              ? parsed['claimSteps'].map((s) => String(s).slice(0, 320)).slice(0, 7)
              : [],
            setupSteps: Array.isArray(parsed['setupSteps'])
              ? parsed['setupSteps'].map((s) => String(s).slice(0, 320)).slice(0, 6)
              : [],
            freePaidModelAlternatives: Array.isArray(parsed['freePaidModelAlternatives'])
              ? parsed['freePaidModelAlternatives'].map((s) => String(s).slice(0, 220)).slice(0, 5)
              : [],
            redditTakeaways: Array.isArray(parsed['redditTakeaways'])
              ? parsed['redditTakeaways'].map((s) => String(s).slice(0, 280)).slice(0, 5)
              : [],
          },
        });
        return;
      } catch (aiErr) {
        console.warn('POST /api/student-perks/research Gemini synthesis fallback triggered:', aiErr);
      }
    }

    res.json({
      query,
      usedRedditFallback: true,
      redditThreads: redditMatches,
      guide: buildFallbackGuide(),
    });
  } catch (error) {
    console.error('POST /api/student-perks/research failed:', error);
    res.status(502).json({ error: 'Unable to research that tool right now. Please try again.' });
  }
});

// --- PROTECTED ADMIN PANEL ROUTES ---
app.get('/api/admin/students', requireAdmin, async (_req: AuthRequest, res) => {
  try {
    const [rows, bookmarkCounts, teamCounts, quizStats, roadmapCounts] = await Promise.all([
      db
        .select()
        .from(users)
        .where(notLike(users.uid, 'seed_lead_%'))
        .orderBy(desc(users.createdAt)),
      db
        .select({
          userId: bookmarks.userId,
          total: sql<number>`count(*)::int`,
        })
        .from(bookmarks)
        .groupBy(bookmarks.userId),
      db
        .select({
          userId: hackathonTeamMembers.userId,
          total: sql<number>`count(*)::int`,
        })
        .from(hackathonTeamMembers)
        .groupBy(hackathonTeamMembers.userId),
      db
        .select({
          userId: quizAttempts.userId,
          total: sql<number>`count(*)::int`,
          xp: sql<number>`coalesce(sum(${quizAttempts.xpEarned}), 0)::int`,
        })
        .from(quizAttempts)
        .groupBy(quizAttempts.userId),
      db
        .select({
          userId: roadmapProgress.userId,
          total: sql<number>`count(*)::int`,
        })
        .from(roadmapProgress)
        .groupBy(roadmapProgress.userId),
    ]);

    const bmMap = new Map(bookmarkCounts.map((r) => [r.userId, Number(r.total)]));
    const tmMap = new Map(teamCounts.map((r) => [r.userId, Number(r.total)]));
    const qzMap = new Map(quizStats.map((r) => [r.userId, { total: Number(r.total), xp: Number(r.xp) }]));
    const rmMap = new Map(roadmapCounts.map((r) => [r.userId, Number(r.total)]));

    const sevenDaysAgo = Date.now() - 7 * 86400 * 1000;

    const students = rows.map((u) => {
      const safe = sanitizeUserProfile(u);
      const profileComplete = isBasicProfileComplete({
        displayName: safe.displayName,
        phone: safe.phone,
        college: safe.college,
        rollNumber: safe.rollNumber,
        city: safe.city,
      });
      const qStat = qzMap.get(safe.id) || { total: 0, xp: 0 };
      return {
        id: safe.id,
        uid: safe.uid,
        displayName: safe.displayName,
        email: safe.email,
        phone: safe.phone || '',
        college: safe.college || '',
        rollNumber: safe.rollNumber || '',
        city: safe.city || '',
        btechYear: safe.btechYear,
        semester: safe.semester,
        graduationYear: safe.graduationYear,
        branch: safe.branch,
        skillLevel: safe.skillLevel,
        interests: safe.interests || [],
        preferredTypes: safe.preferredTypes || [],
        githubUrl: safe.githubUrl || '',
        linkedinUrl: safe.linkedinUrl || '',
        bio: safe.bio || '',
        authProvider: (safe.authProvider === 'google' ? 'google' : 'email') as 'email' | 'google',
        onboardingCompleted: safe.onboardingCompleted,
        profileComplete,
        notifyNewCerts: safe.notifyNewCerts,
        notifyHackathons: safe.notifyHackathons,
        notifyEvents: safe.notifyEvents,
        notifyDeadlines: safe.notifyDeadlines,
        notifyWeeklyDigest: safe.notifyWeeklyDigest,
        emailNotifications: safe.emailNotifications,
        browserPushEnabled: safe.browserPushEnabled,
        role: safe.role,
        bookmarksCount: bmMap.get(safe.id) || 0,
        teamsCount: tmMap.get(safe.id) || 0,
        quizzesTaken: qStat.total,
        quizXp: qStat.xp,
        roadmapStepsDone: rmMap.get(safe.id) || 0,
        lastLoginAt: safe.lastLoginAt,
        createdAt: safe.createdAt,
        updatedAt: safe.updatedAt,
      };
    });

    const summary = {
      totalStudents: students.length,
      completeProfiles: students.filter((s) => s.profileComplete).length,
      incompleteProfiles: students.filter((s) => !s.profileComplete).length,
      emailSignups: students.filter((s) => s.authProvider === 'email').length,
      googleSignups: students.filter((s) => s.authProvider === 'google').length,
      joinedLast7Days: students.filter(
        (s) => s.createdAt && new Date(s.createdAt).getTime() >= sevenDaysAgo
      ).length,
      activeLast7Days: students.filter(
        (s) => s.lastLoginAt && new Date(s.lastLoginAt).getTime() >= sevenDaysAgo
      ).length,
    };

    res.json({ students, summary });
  } catch (error) {
    console.error('GET /api/admin/students failed:', error);
    res.status(500).json({ error: 'Failed to load student directory.' });
  }
});

app.patch('/api/admin/students/:id', requireAdmin, async (req: AuthRequest, res) => {
  const id = parsePositiveInt(req.params['id']);
  if (!id) {
    res.status(400).json({ error: 'Invalid student ID.' });
    return;
  }

  try {
    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
    const updates: Record<string, unknown> = { updatedAt: new Date() };

    if (typeof body['displayName'] === 'string' && body['displayName'].trim().length >= 2) {
      updates['displayName'] = body['displayName'].trim().slice(0, 100);
    }
    if (typeof body['phone'] === 'string') {
      updates['phone'] = body['phone'].trim().slice(0, 30);
    }
    if (typeof body['college'] === 'string') {
      updates['college'] = body['college'].trim().slice(0, 140);
    }
    if (typeof body['rollNumber'] === 'string') {
      updates['rollNumber'] = body['rollNumber'].trim().slice(0, 60);
    }
    if (typeof body['city'] === 'string') {
      updates['city'] = body['city'].trim().slice(0, 80);
    }
    if (typeof body['branch'] === 'string' && body['branch'].trim()) {
      updates['branch'] = body['branch'].trim().slice(0, 80);
    }
    if (body['btechYear'] !== undefined) {
      updates['btechYear'] = Math.min(4, Math.max(1, Number(body['btechYear']) || 2));
    }
    if (body['semester'] !== undefined) {
      updates['semester'] = Math.min(8, Math.max(1, Number(body['semester']) || 4));
    }
    if (body['graduationYear'] !== undefined) {
      const g = Number(body['graduationYear']);
      if (Number.isInteger(g) && g >= 2024 && g <= 2034) {
        updates['graduationYear'] = g;
      }
    }

    const [updated] = await db
      .update(users)
      .set(updates)
      .where(eq(users.id, id))
      .returning();

    if (!updated) {
      res.status(404).json({ error: 'Student account not found.' });
      return;
    }

    res.json({ student: sanitizeUserProfile(updated) });
  } catch (error) {
    console.error('PATCH /api/admin/students/:id failed:', error);
    res.status(500).json({ error: 'Unable to update student record.' });
  }
});

app.get('/api/admin/overview', requireAdmin, async (_req: AuthRequest, res) => {
  try {
    await ensureDatabaseSeeded();
    const [allOpps, userCountRows, bookmarkCountRows, allJobs, allCategories] = await Promise.all([
      db.select().from(opportunities).orderBy(desc(opportunities.createdAt)),
      db
        .select({ total: sql<number>`count(*)::int` })
        .from(users)
        .where(notLike(users.uid, 'seed_lead_%')),
      db.select({ total: sql<number>`count(*)::int` }).from(bookmarks),
      db.select().from(discoveryJobs).orderBy(desc(discoveryJobs.startedAt)).limit(15),
      db.select().from(categories).orderBy(categories.opportunityType, categories.name),
    ]);

    const now = new Date();
    const normalized = allOpps.map((o) => ({
      ...o,
      status: o.status === 'closed' ? 'closed' : computeOpportunityStatus(o.deadline, o.startDate, now),
    }));

    // Detect soft duplicates (same normalized title + provider)
    const dupMap = new Map<string, typeof normalized>();
    for (const o of normalized) {
      const key = `${o.provider.toLowerCase().trim()}::${o.title.toLowerCase().trim()}`;
      const list = dupMap.get(key) || [];
      list.push(o);
      dupMap.set(key, list);
    }
    const duplicateGroups = Array.from(dupMap.values()).filter((g) => g.length > 1);

    const analytics = {
      totalOpportunities: normalized.length,
      verifiedCount: normalized.filter((o) => o.verificationStatus === 'verified').length,
      pendingReviewCount: normalized.filter((o) => o.verificationStatus === 'pending_review').length,
      demoCount: normalized.filter((o) => o.isDemo || o.verificationStatus === 'demo').length,
      expiredCount: normalized.filter((o) => o.status === 'expired' || o.status === 'closed').length,
      brokenLinksCount: normalized.filter((o) => o.linkStatus === 'broken').length,
      duplicateGroupsCount: duplicateGroups.length,
      totalUsers: Number(userCountRows[0]?.total || 0),
      totalBookmarks: Number(bookmarkCountRows[0]?.total || 0),
      totalClicks: normalized.reduce((acc, o) => acc + (o.clickCount || 0), 0),
      byType: {
        certification: normalized.filter((o) => o.type === 'certification').length,
        hackathon: normalized.filter((o) => o.type === 'hackathon').length,
        event: normalized.filter((o) => o.type === 'event').length,
        internship: normalized.filter((o) => o.type === 'internship').length,
        interview: normalized.filter((o) => o.type === 'interview').length,
      },
    };

    res.json({
      analytics,
      opportunities: normalized,
      duplicateGroups,
      jobs: allJobs,
      categories: allCategories,
    });
  } catch (error) {
    console.error('GET /api/admin/overview failed:', error);
    res.status(500).json({ error: 'Failed to load admin overview.' });
  }
});

app.post('/api/admin/opportunities', requireAdmin, async (req: AuthRequest, res) => {
  try {
    const body = req.body as Record<string, unknown>;
    const type = String(body['type'] || '');
    if (!['certification', 'hackathon', 'event', 'internship', 'interview'].includes(type)) {
      res.status(400).json({ error: 'Invalid opportunity type.' });
      return;
    }

    const title = String(body['title'] || '').trim();
    const provider = String(body['provider'] || '').trim();
    const category = String(body['category'] || '').trim();
    const description = String(body['description'] || '').trim();
    const registrationUrl = String(body['registrationUrl'] || '').trim();
    const sourceUrl = String(body['sourceUrl'] || registrationUrl).trim();

    if (!title || !provider || !category || !description) {
      res.status(400).json({ error: 'Title, provider, category, and description are required.' });
      return;
    }

    if (!isSafeExternalUrl(registrationUrl) || !isSafeExternalUrl(sourceUrl)) {
      res.status(400).json({ error: 'Valid public http/https official registration and source URLs are required.' });
      return;
    }

    const dedupeHash = buildDedupeHash(title, provider, registrationUrl);
    const startDate =
      typeof body['startDate'] === 'string' && body['startDate']
        ? new Date(body['startDate'])
        : null;
    const deadline =
      typeof body['deadline'] === 'string' && body['deadline'] ? new Date(body['deadline']) : null;

    const skills = Array.isArray(body['skills'])
      ? body['skills'].map(String).filter(Boolean)
      : typeof body['skills'] === 'string'
        ? body['skills']
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean)
        : [];

    const themes = Array.isArray(body['themes'])
      ? body['themes'].map(String).filter(Boolean)
      : typeof body['themes'] === 'string'
        ? body['themes']
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean)
        : [];

    const verificationStatus = ['verified', 'pending_review', 'unverified', 'demo'].includes(
      String(body['verificationStatus'])
    )
      ? String(body['verificationStatus'])
      : 'verified';

    const certPolicy = normalizeCertificatePolicy(
      provider,
      title,
      String(body['certificateType'] || 'Not Applicable'),
      Boolean(body['certificateAvailable'] ?? false)
    );

    const validStartDate = startDate && !Number.isNaN(startDate.getTime()) ? startDate : null;
    const validDeadline = deadline && !Number.isNaN(deadline.getTime()) ? deadline : null;
    if (validStartDate && validDeadline && validDeadline.getTime() < validStartDate.getTime()) {
      res.status(400).json({ error: 'Registration deadline cannot be earlier than the start date.' });
      return;
    }

    const [created] = await db
      .insert(opportunities)
      .values({
        type,
        title: title.slice(0, 180),
        provider: provider.slice(0, 120),
        category: category.slice(0, 100),
        description: description.slice(0, 1200),
        skills,
        difficulty: ['Beginner', 'Intermediate', 'Advanced'].includes(String(body['difficulty']))
          ? String(body['difficulty'])
          : 'Beginner',
        duration: String(body['duration'] || 'Self-paced').slice(0, 80),
        isFreeLearning: Boolean(body['isFreeLearning'] ?? true),
        certificateType: certPolicy.certificateType,
        certificateAvailable: certPolicy.certificateAvailable,
        mode: ['Online', 'Offline', 'Hybrid'].includes(String(body['mode']))
          ? String(body['mode'])
          : 'Online',
        location: String(body['location'] || 'Online').slice(0, 120),
        region: ['India', 'International', 'Global'].includes(String(body['region']))
          ? String(body['region'])
          : 'Global',
        startDate: validStartDate,
        deadline: validDeadline,
        timezone: String(body['timezone'] || 'IST (UTC+5:30)').slice(0, 60),
        eligibility: String(body['eligibility'] || 'B.Tech CSE / Undergraduate Students').slice(0, 200),
        participationType: String(body['participationType'] || 'Individual').slice(0, 60),
        teamSize: String(body['teamSize'] || '1').slice(0, 60),
        themes,
        prizePool:
          typeof body['prizePool'] === 'string' && body['prizePool'].trim()
            ? body['prizePool'].trim().slice(0, 140)
            : null,
        fee: String(body['fee'] || 'Free').slice(0, 80),
        sourcePlatform: String(body['sourcePlatform'] || provider).slice(0, 100),
        registrationUrl,
        sourceUrl,
        dedupeHash,
        status: computeOpportunityStatus(deadline, startDate),
        verificationStatus,
        isDemo: verificationStatus === 'demo',
        linkStatus: 'unchecked',
        lastVerifiedAt: verificationStatus === 'verified' ? new Date() : null,
      })
      .returning();

    res.status(201).json({ opportunity: created });
  } catch (error: unknown) {
    const pgCode = (error as { code?: string })?.code;
    if (pgCode === '23505') {
      res.status(409).json({ error: 'Duplicate listing detected (same provider, title, and URL).' });
      return;
    }
    console.error('POST /api/admin/opportunities failed:', error);
    res.status(500).json({ error: 'Failed to create opportunity.' });
  }
});

app.patch('/api/admin/opportunities/:id', requireAdmin, async (req: AuthRequest, res) => {
  const id = parsePositiveInt(req.params['id']);
  if (!id) {
    res.status(400).json({ error: 'Invalid opportunity ID.' });
    return;
  }

  try {
    const body = req.body as Record<string, unknown>;
    const updates: Record<string, unknown> = { updatedAt: new Date() };

    if (typeof body['title'] === 'string' && body['title'].trim()) updates['title'] = body['title'].trim().slice(0, 180);
    if (typeof body['provider'] === 'string' && body['provider'].trim()) updates['provider'] = body['provider'].trim().slice(0, 120);
    if (typeof body['category'] === 'string' && body['category'].trim()) updates['category'] = body['category'].trim().slice(0, 100);
    if (typeof body['description'] === 'string' && body['description'].trim()) updates['description'] = body['description'].trim().slice(0, 1200);
    if (typeof body['fee'] === 'string') updates['fee'] = body['fee'].slice(0, 80);
    if (typeof body['certificateType'] === 'string') updates['certificateType'] = body['certificateType'];
    if (typeof body['certificateAvailable'] === 'boolean') updates['certificateAvailable'] = body['certificateAvailable'];
    if (typeof body['isFreeLearning'] === 'boolean') updates['isFreeLearning'] = body['isFreeLearning'];
    if (typeof body['prizePool'] === 'string') updates['prizePool'] = body['prizePool'].trim() || null;

    if (typeof body['registrationUrl'] === 'string') {
      if (!isSafeExternalUrl(body['registrationUrl'])) {
        res.status(400).json({ error: 'Invalid registration URL.' });
        return;
      }
      updates['registrationUrl'] = body['registrationUrl'].trim();
    }

    if (typeof body['verificationStatus'] === 'string') {
      const vs = body['verificationStatus'];
      if (['verified', 'pending_review', 'unverified', 'demo'].includes(vs)) {
        updates['verificationStatus'] = vs;
        updates['isDemo'] = vs === 'demo';
        if (vs === 'verified') {
          updates['lastVerifiedAt'] = new Date();
        }
      }
    }

    if (typeof body['status'] === 'string' && ['open', 'closing_soon', 'expired', 'closed'].includes(body['status'])) {
      updates['status'] = body['status'];
    }

    if (body['deadline'] === null || body['deadline'] === '') {
      updates['deadline'] = null;
    } else if (typeof body['deadline'] === 'string') {
      const parsed = new Date(body['deadline']);
      if (!Number.isNaN(parsed.getTime())) {
        updates['deadline'] = parsed;
      }
    }

    const [updated] = await db
      .update(opportunities)
      .set(updates)
      .where(eq(opportunities.id, id))
      .returning();

    if (!updated) {
      res.status(404).json({ error: 'Opportunity not found.' });
      return;
    }

    res.json({ opportunity: updated });
  } catch (error) {
    console.error('PATCH /api/admin/opportunities/:id failed:', error);
    res.status(500).json({ error: 'Failed to update opportunity.' });
  }
});

app.delete('/api/admin/opportunities/:id', requireAdmin, async (req: AuthRequest, res) => {
  const id = parsePositiveInt(req.params['id']);
  if (!id) {
    res.status(400).json({ error: 'Invalid opportunity ID.' });
    return;
  }
  try {
    await db.delete(opportunities).where(eq(opportunities.id, id));
    res.json({ ok: true });
  } catch (error) {
    console.error('DELETE /api/admin/opportunities/:id failed:', error);
    res.status(500).json({ error: 'Failed to delete opportunity.' });
  }
});

app.post('/api/admin/opportunities/:id/verify-link', requireAdmin, async (req: AuthRequest, res) => {
  const id = parsePositiveInt(req.params['id']);
  if (!id) {
    res.status(400).json({ error: 'Invalid opportunity ID.' });
    return;
  }
  try {
    const [opp] = await db.select().from(opportunities).where(eq(opportunities.id, id)).limit(1);
    if (!opp) {
      res.status(404).json({ error: 'Opportunity not found.' });
      return;
    }
    const result = await verifySingleUrl(opp.registrationUrl);
    const [updated] = await db
      .update(opportunities)
      .set({
        linkStatus: result.status,
        linkHttpCode: result.httpCode,
        lastVerifiedAt: new Date(),
        updatedAt: new Date(),
      })
      .where(eq(opportunities.id, id))
      .returning();

    res.json({ opportunity: updated, verification: result });
  } catch (error) {
    console.error('POST /api/admin/opportunities/:id/verify-link failed:', error);
    res.status(500).json({ error: 'Failed to verify registration link.' });
  }
});

app.post('/api/admin/discovery/run', requireAdmin, async (req: AuthRequest, res) => {
  const mode = (req.body as Record<string, unknown>)['mode'] === 'link_check'
    ? 'link_check'
    : 'manual_admin';
  try {
    const job = await runDiscoveryJob(mode);
    res.json({ job });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Discovery run failed.';
    res.status(409).json({ error: message });
  }
});

app.post('/api/admin/categories', requireAdmin, async (req: AuthRequest, res) => {
  const body = req.body as Record<string, unknown>;
  const name = String(body['name'] || '').trim();
  const opportunityType = String(body['opportunityType'] || 'certification');
  const description = String(body['description'] || '').trim();

  if (!name || !['certification', 'hackathon', 'event', 'internship', 'interview'].includes(opportunityType)) {
    res.status(400).json({ error: 'Valid category name and type are required.' });
    return;
  }

  const slug = `${opportunityType.slice(0, 4)}-${name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;
  try {
    const [created] = await db
      .insert(categories)
      .values({ slug, name: name.slice(0, 80), opportunityType, description: description.slice(0, 240) })
      .returning();
    res.status(201).json({ category: created });
  } catch (error) {
    console.error('POST /api/admin/categories failed:', error);
    res.status(409).json({ error: 'Category already exists or could not be created.' });
  }
});

app.delete('/api/admin/categories/:id', requireAdmin, async (req: AuthRequest, res) => {
  const id = parsePositiveInt(req.params['id']);
  if (!id) {
    res.status(400).json({ error: 'Invalid category ID.' });
    return;
  }
  try {
    await db.delete(categories).where(eq(categories.id, id));
    res.json({ ok: true });
  } catch (error) {
    console.error('DELETE /api/admin/categories/:id failed:', error);
    res.status(500).json({ error: 'Failed to delete category.' });
  }
});

// --- UTSARANG MULTI-LLM CHATBOT & AI STUDIO APP BUILDER ---
class ProviderConfigError extends Error {
  statusCode: number;
  constructor(message: string, statusCode = 503) {
    super(message);
    this.statusCode = statusCode;
  }
}

function getProviderAvailability(): Record<LlmProviderId, boolean> {
  const geminiKey = process.env['GEMINI_API_KEY'];
  const openaiKey = process.env['OPENAI_API_KEY'];
  const anthropicKey = process.env['ANTHROPIC_API_KEY'];
  const groqKey = process.env['GROQ_API_KEY'];
  return {
    gemini: Boolean(geminiKey && geminiKey !== 'MY_GEMINI_API_KEY'),
    openai: Boolean(openaiKey && openaiKey.trim().length > 8),
    anthropic: Boolean(anthropicKey && anthropicKey.trim().length > 8),
    groq: Boolean(groqKey && groqKey.trim().length > 8),
  };
}

function buildStudioChatSystemInstruction(
  user: NonNullable<AuthRequest['dbUser']>,
  preset: string
): string {
  const studentLine = `User: "${user.displayName || 'Student'}", Branch="${user.branch || 'CSE'}", Year=${user.btechYear || 2}.`;
  const personaMap: Record<string, string> = {
    general:
      'Role: Universal Genius Chatbot. Answer ANY question accurately — engineering, science, math, coding, general knowledge, writing, productivity, or career.',
    'cse-tutor':
      'Role: B.Tech CSE & Interview Tutor. Explain concepts intuitively with time/space complexity, real-world analogies, and clean examples.',
    'code-debugger':
      'Role: Senior Systems & Code Debugger. Identify root causes immediately, provide corrected code, and explain edge cases.',
    'startup-strategist':
      'Role: Product & Hackathon Strategist. Help design MVPs, architecture diagrams, pitch decks, and go-to-market plans.',
  };
  const persona = personaMap[preset] ?? personaMap['general'];
  return `You are UTSARANG Chatbot — a versatile multi-model assistant inside UTSARANG.
${studentLine}
${persona}
Keep answers accurate, clear, well-structured, and ready to act on.`;
}

async function deductStudioTokensAndLog(params: {
  userId: number;
  currentBalance: number;
  tokensSpent: number;
  reason: 'chat' | 'app_build';
  modelId: string;
  provider: string;
  summary: string;
}): Promise<{
  balanceAfter: number;
  transaction: typeof tokenTransactions.$inferSelect | null;
}> {
  const spent = Math.max(0, Math.floor(params.tokensSpent));
  if (spent === 0) {
    return { balanceAfter: params.currentBalance, transaction: null };
  }

  return await db.transaction(async (tx) => {
    const [freshUser] = await tx
      .select({ utsarangTokens: users.utsarangTokens })
      .from(users)
      .where(eq(users.id, params.userId))
      .limit(1);

    const startingBalance =
      typeof freshUser?.utsarangTokens === 'number' && freshUser.utsarangTokens >= 0
        ? freshUser.utsarangTokens
        : params.currentBalance;
    const balanceAfter = calculateTokenBalanceAfter(startingBalance, -spent);

    await tx
      .update(users)
      .set({ utsarangTokens: balanceAfter })
      .where(eq(users.id, params.userId));

    const [insertedTx] = await tx
      .insert(tokenTransactions)
      .values({
        userId: params.userId,
        delta: -spent,
        balanceAfter,
        reason: params.reason,
        modelId: params.modelId,
        provider: params.provider,
        summary: params.summary.slice(0, 220),
      })
      .returning();

    return { balanceAfter, transaction: insertedTx ?? null };
  });
}

function buildStudioAppPrompts(params: {
  prompt: string;
  buildCategory: StudioBuildCategory;
  previousHtmlCode?: string;
}): { systemInstruction: string; userPrompt: string } {
  const categoryGuidance: Record<StudioBuildCategory, string> = {
    auto: 'Automatically determine whether the user wants a playable HTML5 game, a complete multi-section working website, or an interactive developer tool, and engineer it cleanly.',
    game: 'BUILD MODE = PLAYABLE GAME: Build a responsive 60fps HTML5 game using <canvas> or rich interactive DOM with requestAnimationFrame, collision/score/lives logic, Start/Pause/Restart buttons, keyboard controls (WASD / Arrow keys / Spacebar with e.preventDefault()) AND clickable/touch on-screen buttons, plus Game Over & replay.',
    website: 'BUILD MODE = WORKING WEBSITE: Build a polished, complete multi-section working website with sticky navbar section switching, hero, interactive cards/filters/modals, working form with inline confirmation (no alert()), dark/light mode toggle, and zero dead links.',
    tool: 'BUILD MODE = INTERACTIVE TOOL: Build a stateful productivity/engineering tool with live calculations, presets, clear inputs, reset, and copy/export actions.',
  };

  const systemInstruction = `You are UTSARANG AI Studio Build — a fast, high-craft interactive app & game code generator.

${categoryGuidance[params.buildCategory]}

RESPONSE FORMAT (STRICT FOR MAXIMUM SPEED):
1. First write ONE crisp 1–2 sentence note summarizing controls or key features.
2. Immediately output ONE complete, self-contained HTML5 document (<!DOCTYPE html>...) with inline <style> and inline <script> inside a single \`\`\`html code block. Keep code concise, clean, and directly runnable.

CRITICAL SANDBOX RULES:
- Runs inside <iframe sandbox="allow-scripts"> without allow-same-origin: NEVER call unguarded localStorage or sessionStorage! Store state in JS memory or wrap storage calls in try { ... } catch {}.
- Never rely on external local files or window.alert()/confirm()/prompt().
- Zero runtime JavaScript errors; every button, form, modal, and loop must work immediately.`;

  const userPrompt = params.previousHtmlCode
    ? `Update the current live app per this instruction:\n"${params.prompt}"\n\nWrite a brief 1–2 sentence update note, then output the complete updated \`\`\`html document.\n\nCurrent HTML:\n\`\`\`html\n${params.previousHtmlCode}\n\`\`\``
    : `Build a complete, ready-to-use interactive app for:\n"${params.prompt}"\n\nWrite a brief 1–2 sentence note explaining how to use/play it, then output the complete \`\`\`html document.`;

  return { systemInstruction, userPrompt };
}

async function runMultiLlmCompletion(params: {
  modelId: string;
  systemInstruction: string;
  messages: Array<{ role: 'user' | 'assistant'; content: string }>;
  webGrounding?: boolean;
  maxTokens?: number;
  unlimitedOutput?: boolean;
  speedMode?: StudioBuildSpeed;
  action?: 'chat' | 'build';
}): Promise<{
  text: string;
  modelUsed: string;
  providerUsed: LlmProviderId;
  sources: Array<{ url: string; title?: string }>;
}> {
  const spec = getLlmModelSpec(params.modelId);
  const availability = getProviderAvailability();
  const maxTokens = params.unlimitedOutput ? undefined : params.maxTokens;

  if (spec.provider === 'gemini') {
    if (!availability.gemini) {
      throw new ProviderConfigError(
        'Google Gemini is unavailable because GEMINI_API_KEY is not configured in server secrets.',
        503
      );
    }

    const candidates = resolveGeminiBuildCandidates({
      requestedModelId: spec.id,
      speedMode: params.speedMode ?? 'fast',
      isHydrogenDegraded: Date.now() < hydrogenDegradedUntil,
      action: params.action ?? 'chat',
    });

    const interactionInput = params.messages.map((m) =>
      m.role === 'assistant'
        ? { type: 'model_output' as const, content: [{ type: 'text' as const, text: m.content }] }
        : { type: 'user_input' as const, content: [{ type: 'text' as const, text: m.content }] }
    );

    let lastErr: unknown = null;
    for (const candidate of candidates) {
      const client = createGeminiClient(candidate.timeoutMs);
      if (!client) continue;
      try {
        const generationConfig = {
          thinking_level: candidate.thinkingLevel,
          ...(maxTokens ? { max_output_tokens: maxTokens } : {}),
        };

        const interaction = await withWallTimeout(
          client.interactions.create({
            model: candidate.model,
            input: interactionInput,
            system_instruction: params.systemInstruction,
            generation_config: generationConfig,
            ...(params.webGrounding ? { tools: [{ type: 'google_search' as const }] } : {}),
            store: false,
          }),
          candidate.timeoutMs + 2000,
          candidate.model
        );

        const text = (interaction.output_text || '').trim();
        if (!text) {
          throw new Error(`${candidate.model} returned an empty response.`);
        }
        return {
          text,
          modelUsed: candidate.model,
          providerUsed: 'gemini',
          sources: extractCitationsFromInteractionSteps(interaction.steps),
        };
      } catch (err) {
        lastErr = err;
        if (candidate.model === 'gemini-4-hydrogen') {
          hydrogenDegradedUntil = Date.now() + 5 * 60_000;
        }
      }
    }

    throw lastErr instanceof Error ? lastErr : new Error('Gemini API request failed.');
  }

  if (spec.provider === 'openai') {
    const apiKey = process.env['OPENAI_API_KEY'];
    if (!apiKey || apiKey.trim().length <= 8) {
      throw new ProviderConfigError(
        `${spec.label} requires OPENAI_API_KEY in AI Studio Environment Variables / Settings > Secrets (get or rotate keys at https://platform.openai.com/api-keys). Switch to Gemini or configure OPENAI_API_KEY.`,
        503
      );
    }

    const candidates = resolveOpenAiCandidateModels(spec.id);
    let lastErr: unknown = null;

    for (let i = 0; i < candidates.length; i += 1) {
      const upstreamModel = candidates[i];
      const useResponses = usesOpenAiResponsesApi(upstreamModel);

      if (useResponses) {
        const res = await fetch('https://api.openai.com/v1/responses', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${apiKey.trim()}`,
          },
          body: JSON.stringify({
            model: upstreamModel,
            instructions: params.systemInstruction,
            input: params.messages.map((m) => ({ role: m.role, content: m.content })),
            ...(maxTokens ? { max_output_tokens: maxTokens } : {}),
          }),
          signal: AbortSignal.timeout(55000),
        });
        const data = (await res.json().catch(() => ({}))) as {
          output_text?: string;
          output?: Array<{ content?: Array<{ type?: string; text?: string }> }>;
          error?: { message?: string };
        };
        if (!res.ok) {
          const errMsg = data.error?.message || `OpenAI API returned HTTP ${res.status}.`;
          const canRetryNext =
            i < candidates.length - 1 &&
            (res.status === 404 ||
              res.status === 403 ||
              isOpenAiCreditsError(res.status, errMsg) ||
              /model/i.test(errMsg));
          if (canRetryNext) {
            lastErr = new Error(errMsg);
            continue;
          }
          const friendly = formatOpenAiFriendlyError(spec.label, res.status, errMsg);
          if (isOpenAiCreditsError(res.status, errMsg) || res.status === 401) {
            throw new ProviderConfigError(friendly, isOpenAiCreditsError(res.status, errMsg) ? 402 : 401);
          }
          throw new Error(friendly);
        }
        const extracted =
          (data.output_text || '').trim() ||
          (data.output || [])
            .flatMap((o) => o.content || [])
            .map((c) => c.text || '')
            .join('\n')
            .trim();
        if (!extracted) {
          throw new Error(`${spec.label} returned an empty response.`);
        }
        return {
          text: extracted,
          modelUsed: spec.id === 'utsarang-model' ? `utsarang (${upstreamModel})` : spec.id,
          providerUsed: 'openai',
          sources: [],
        };
      }

      const tokenField = usesMaxCompletionTokens(upstreamModel)
        ? 'max_completion_tokens'
        : 'max_tokens';
      const res = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey.trim()}`,
        },
        body: JSON.stringify({
          model: upstreamModel,
          ...(maxTokens ? { [tokenField]: maxTokens } : {}),
          messages: [
            { role: 'system', content: params.systemInstruction },
            ...params.messages.map((m) => ({ role: m.role, content: m.content })),
          ],
        }),
        signal: AbortSignal.timeout(55000),
      });

      const data = (await res.json().catch(() => ({}))) as {
        choices?: Array<{ message?: { content?: string } }>;
        error?: { message?: string; code?: string };
      };
      if (!res.ok) {
        const errMsg = data.error?.message || `OpenAI API returned HTTP ${res.status}.`;
        const canRetryNext =
          i < candidates.length - 1 &&
          (res.status === 404 ||
            res.status === 403 ||
            isOpenAiCreditsError(res.status, errMsg) ||
            /model/i.test(errMsg));
        if (canRetryNext) {
          lastErr = new Error(errMsg);
          continue;
        }
        const friendly = formatOpenAiFriendlyError(spec.label, res.status, errMsg);
        if (isOpenAiCreditsError(res.status, errMsg) || res.status === 401) {
          throw new ProviderConfigError(friendly, isOpenAiCreditsError(res.status, errMsg) ? 402 : 401);
        }
        throw new Error(friendly);
      }
      const text = (data.choices?.[0]?.message?.content || '').trim();
      if (!text) {
        throw new Error('OpenAI returned an empty response.');
      }
      return {
        text,
        modelUsed: spec.id === 'utsarang-model' ? `utsarang (${upstreamModel})` : spec.id,
        providerUsed: 'openai',
        sources: [],
      };
    }

    throw lastErr instanceof Error ? lastErr : new Error('OpenAI API request failed.');
  }

  if (spec.provider === 'anthropic') {
    const apiKey = process.env['ANTHROPIC_API_KEY'];
    if (!apiKey || apiKey.trim().length <= 8) {
      throw new ProviderConfigError(
        `Anthropic (${spec.label}) requires ANTHROPIC_API_KEY in Settings > Secrets (get a key at https://console.anthropic.com/settings/keys). Switch to Gemini or add ANTHROPIC_API_KEY.`,
        503
      );
    }

    const res = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey.trim(),
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: spec.id,
        max_tokens: maxTokens ?? spec.buildMaxOutputTokens,
        system: params.systemInstruction,
        messages: params.messages.map((m) => ({ role: m.role, content: m.content })),
      }),
      signal: AbortSignal.timeout(55000),
    });

    const data = (await res.json().catch(() => ({}))) as {
      content?: Array<{ type?: string; text?: string }>;
      error?: { message?: string };
    };
    if (!res.ok) {
      throw new Error(data.error?.message || `Anthropic API returned HTTP ${res.status}.`);
    }
    const text = (data.content || [])
      .filter((c) => c.type === 'text' && typeof c.text === 'string')
      .map((c) => c.text)
      .join('\n')
      .trim();
    if (!text) {
      throw new Error('Anthropic Claude returned an empty response.');
    }
    return { text, modelUsed: spec.id, providerUsed: 'anthropic', sources: [] };
  }

  // groq
  const apiKey = process.env['GROQ_API_KEY'];
  if (!apiKey || apiKey.trim().length <= 8) {
    throw new ProviderConfigError(
      `Groq (${spec.label}) requires GROQ_API_KEY in Settings > Secrets (get a key at https://console.groq.com/keys). Switch to Gemini or add GROQ_API_KEY.`,
      503
    );
  }

  const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey.trim()}`,
    },
    body: JSON.stringify({
      model: spec.id,
      ...(maxTokens ? { max_tokens: maxTokens } : {}),
      messages: [
        { role: 'system', content: params.systemInstruction },
        ...params.messages.map((m) => ({ role: m.role, content: m.content })),
      ],
    }),
    signal: AbortSignal.timeout(55000),
  });

  const data = (await res.json().catch(() => ({}))) as {
    choices?: Array<{ message?: { content?: string } }>;
    error?: { message?: string };
  };
  if (!res.ok) {
    throw new Error(data.error?.message || `Groq API returned HTTP ${res.status}.`);
  }
  const text = (data.choices?.[0]?.message?.content || '').trim();
  if (!text) {
    throw new Error('Groq Llama returned an empty response.');
  }
  return { text, modelUsed: spec.id, providerUsed: 'groq', sources: [] };
}

app.get('/api/studio/state', requireAuth, async (req: AuthRequest, res) => {
  try {
    const userId = req.dbUser!.id;
    const availability = getProviderAvailability();

    let transactions = await db
      .select()
      .from(tokenTransactions)
      .where(eq(tokenTransactions.userId, userId))
      .orderBy(desc(tokenTransactions.createdAt))
      .limit(30);

    // Ensure any pre-existing user who hasn't recorded their initial signup grant ledger entry gets one cleanly
    if (transactions.length === 0) {
      const [insertedGrant] = await db
        .insert(tokenTransactions)
        .values({
          userId,
          delta: req.dbUser!.utsarangTokens ?? SIGNUP_BONUS_UTSARANG_TOKENS,
          balanceAfter: req.dbUser!.utsarangTokens ?? SIGNUP_BONUS_UTSARANG_TOKENS,
          reason: 'signup_bonus',
          modelId: 'utsarang-signup',
          provider: 'utsarang',
          summary: 'Signup Bonus: +1,000,000 UTSARANG Tokens credited!',
        })
        .returning();
      transactions = [insertedGrant];
    }

    const apps = await db
      .select()
      .from(studioApps)
      .where(eq(studioApps.userId, userId))
      .orderBy(desc(studioApps.createdAt))
      .limit(20);

    res.json({
      utsarangTokens: req.dbUser!.utsarangTokens,
      unlimited: UNLIMITED_STUDIO_TOKENS,
      contextTokenLimit: GEMINI_CONTEXT_TOKEN_LIMIT,
      outputTokenLimit: AI_STUDIO_OUTPUT_TOKEN_LIMIT,
      buildOutputTokenLimit: AI_STUDIO_BUILD_OUTPUT_TOKEN_LIMIT,
      models: UTSARANG_LLM_MODELS.map((m) => ({
        ...m,
        available: availability[m.provider],
      })),
      providers: availability,
      providerConsoles: PROVIDER_KEY_CONSOLES,
      transactions,
      apps,
    });
  } catch (error) {
    console.error('GET /api/studio/state failed:', error);
    res.status(500).json({ error: 'Unable to load UTSARANG AI Studio workspace.' });
  }
});

app.post('/api/studio/chat', requireAuth, async (req: AuthRequest, res) => {
  try {
    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
    const message = String(body['message'] || '').trim().slice(0, 120_000);
    const modelId = String(body['modelId'] || 'gemini-3.5-flash-lite').trim();
    const preset = String(body['preset'] || 'general').trim();
    const webGrounding = Boolean(body['webGrounding']);
    const speedMode: StudioBuildSpeed = body['speedMode'] === 'quality' ? 'quality' : 'fast';

    if (!message) {
      res.status(400).json({ error: 'Please enter a message or question for UTSARANG Chatbot.' });
      return;
    }

    const spec = getLlmModelSpec(modelId);

    const rawHistory = Array.isArray(body['history']) ? body['history'] : [];
    const messages: Array<{ role: 'user' | 'assistant'; content: string }> = [];
    for (const item of rawHistory.slice(-24)) {
      if (!item || typeof item !== 'object') continue;
      const role = (item as { role?: string }).role === 'assistant' ? 'assistant' : 'user';
      const content = String((item as { text?: string; content?: string }).text || (item as { content?: string }).content || '')
        .trim()
        .slice(0, 24_000);
      if (content) messages.push({ role, content });
    }
    messages.push({ role: 'user', content: message });

    const completion = await runMultiLlmCompletion({
      modelId: spec.id,
      systemInstruction: buildStudioChatSystemInstruction(req.dbUser!, preset),
      messages,
      webGrounding: spec.supportsWebGrounding && webGrounding,
      unlimitedOutput: true,
      speedMode,
      action: 'chat',
    });

    const inputChars = messages.reduce((sum, m) => sum + m.content.length, 0);
    const tokensSpent = calculateStudioTokensSpent({
      action: 'chat',
      inputChars,
      outputChars: completion.text.length,
    });

    const wallet = await deductStudioTokensAndLog({
      userId: req.dbUser!.id,
      currentBalance: req.dbUser!.utsarangTokens,
      tokensSpent,
      reason: 'chat',
      modelId: completion.modelUsed,
      provider: completion.providerUsed,
      summary: `Chatbot (${completion.modelUsed}): ${message.slice(0, 80)}`,
    });

    res.json({
      reply: completion.text,
      sources: completion.sources,
      modelUsed: completion.modelUsed,
      providerUsed: completion.providerUsed,
      tokensSpent,
      utsarangTokens: wallet.balanceAfter,
      transaction: wallet.transaction,
    });
  } catch (error) {
    console.error('POST /api/studio/chat failed:', error);
    if (error instanceof ProviderConfigError) {
      res.status(error.statusCode).json({ error: error.message });
      return;
    }
    const msg = error instanceof Error ? error.message : 'Chatbot request failed.';
    res.status(502).json({ error: `UTSARANG Chatbot error: ${msg}` });
  }
});

app.post('/api/studio/build-app-stream', requireAuth, async (req: AuthRequest, res) => {
  const sendSse = (payload: Record<string, unknown>) => {
    res.write(`data: ${JSON.stringify(payload)}\n\n`);
  };

  try {
    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
    const prompt = String(body['prompt'] || '').trim().slice(0, 120_000);
    const modelId = String(body['modelId'] || 'gemini-3.5-flash-lite').trim();
    const titleInput = String(body['title'] || '').trim().slice(0, 100);
    const rawCategory = String(body['buildCategory'] || 'auto').trim();
    const buildCategory: StudioBuildCategory = (
      ['auto', 'game', 'website', 'tool'].includes(rawCategory) ? rawCategory : 'auto'
    ) as StudioBuildCategory;
    const speedMode: StudioBuildSpeed = body['speedMode'] === 'quality' ? 'quality' : 'fast';
    const previousHtmlCode =
      typeof body['previousHtmlCode'] === 'string'
        ? body['previousHtmlCode'].trim().slice(0, 240_000)
        : '';

    const rawBuildHistory = Array.isArray(body['buildHistory']) ? body['buildHistory'] : [];
    const buildHistoryMessages: Array<{ role: 'user' | 'assistant'; content: string }> = [];
    for (const item of rawBuildHistory.slice(-8)) {
      if (!item || typeof item !== 'object') continue;
      const role = (item as { role?: string }).role === 'assistant' ? 'assistant' : 'user';
      const content = String((item as { text?: string; content?: string }).text || (item as { content?: string }).content || '')
        .trim()
        .slice(0, 6000);
      if (content) buildHistoryMessages.push({ role, content });
    }

    if (prompt.length < 4) {
      res.status(400).json({
        error: 'Describe the game, website, or mini-app you want to build (at least 4 characters).',
      });
      return;
    }

    const spec = getLlmModelSpec(modelId);
    const { systemInstruction, userPrompt } = buildStudioAppPrompts({
      prompt,
      buildCategory,
      previousHtmlCode,
    });
    const fullMessages = [...buildHistoryMessages, { role: 'user' as const, content: userPrompt }];

    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');
    res.flushHeaders?.();

    let assembledText = '';
    let modelUsed = spec.id;
    const providerUsed: LlmProviderId = spec.provider;

    if (spec.provider === 'gemini') {
      const availability = getProviderAvailability();
      if (!availability.gemini) {
        sendSse({
          type: 'error',
          error: 'Google Gemini is unavailable because GEMINI_API_KEY is not configured in server secrets.',
        });
        res.end();
        return;
      }

      const candidates = resolveGeminiBuildCandidates({
        requestedModelId: spec.id,
        speedMode,
        isHydrogenDegraded: Date.now() < hydrogenDegradedUntil,
        action: 'build',
      });

      const interactionInput = fullMessages.map((m) =>
        m.role === 'assistant'
          ? { type: 'model_output' as const, content: [{ type: 'text' as const, text: m.content }] }
          : { type: 'user_input' as const, content: [{ type: 'text' as const, text: m.content }] }
      );

      let streamDone = false;
      let lastErr: unknown = null;

      for (const candidate of candidates) {
        const client = createGeminiClient(candidate.timeoutMs);
        if (!client) continue;
        try {
          sendSse({ type: 'status', phase: 'generating', modelUsed: candidate.model });
          const stream = await withWallTimeout(
            client.interactions.create({
              model: candidate.model,
              input: interactionInput,
              system_instruction: systemInstruction,
              generation_config: { thinking_level: candidate.thinkingLevel },
              stream: true,
              store: false,
            }),
            candidate.timeoutMs + 2000,
            candidate.model
          );

          modelUsed = candidate.model;
          for await (const event of stream) {
            if (event.event_type === 'step.delta' && event.delta?.type === 'text' && event.delta.text) {
              assembledText += event.delta.text;
              sendSse({ type: 'delta', text: event.delta.text });
            } else if (event.event_type === 'interaction.completed' && !assembledText) {
              const steps = event.interaction?.steps;
              if (Array.isArray(steps)) {
                for (const st of steps) {
                  if (st && typeof st === 'object' && (st as { type?: string }).type === 'model_output') {
                    const content = (st as { content?: unknown }).content;
                    if (Array.isArray(content)) {
                      for (const blk of content) {
                        if (
                          blk &&
                          typeof blk === 'object' &&
                          (blk as { type?: string }).type === 'text' &&
                          typeof (blk as { text?: string }).text === 'string'
                        ) {
                          const txt = (blk as { text: string }).text;
                          assembledText += txt;
                          sendSse({ type: 'delta', text: txt });
                        }
                      }
                    }
                  }
                }
              }
            }
          }

          if (!assembledText.trim()) {
            throw new Error(`${candidate.model} returned an empty build stream.`);
          }
          streamDone = true;
          break;
        } catch (err) {
          lastErr = err;
          if (candidate.model === 'gemini-4-hydrogen') {
            hydrogenDegradedUntil = Date.now() + 5 * 60_000;
          }
          // Reset partial buffer before fallback candidate runs
          assembledText = '';
        }
      }

      if (!streamDone) {
        throw lastErr instanceof Error ? lastErr : new Error('Gemini streaming build failed.');
      }
    } else if (spec.provider === 'openai') {
      const apiKey = process.env['OPENAI_API_KEY'];
      if (!apiKey || apiKey.trim().length <= 8) {
        throw new ProviderConfigError(
          `${spec.label} requires OPENAI_API_KEY in AI Studio Environment Variables / Settings > Secrets (get or rotate keys at https://platform.openai.com/api-keys). Switch to Gemini or configure OPENAI_API_KEY.`,
          503
        );
      }
      const candidates = resolveOpenAiCandidateModels(spec.id);
      let openAiDone = false;
      let openAiLastErr: unknown = null;

      for (let i = 0; i < candidates.length; i += 1) {
        const upstreamModel = candidates[i];
        const useResponses = usesOpenAiResponsesApi(upstreamModel);
        sendSse({ type: 'status', phase: 'generating', modelUsed: spec.label });

        const openaiRes = await fetch(
          useResponses
            ? 'https://api.openai.com/v1/responses'
            : 'https://api.openai.com/v1/chat/completions',
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${apiKey.trim()}`,
            },
            body: JSON.stringify(
              useResponses
                ? {
                    model: upstreamModel,
                    stream: true,
                    instructions: systemInstruction,
                    input: fullMessages.map((m) => ({ role: m.role, content: m.content })),
                  }
                : {
                    model: upstreamModel,
                    stream: true,
                    messages: [
                      { role: 'system', content: systemInstruction },
                      ...fullMessages.map((m) => ({ role: m.role, content: m.content })),
                    ],
                  }
            ),
            signal: AbortSignal.timeout(55000),
          }
        );

        if (!openaiRes.ok || !openaiRes.body) {
          const errPayload = (await openaiRes.json().catch(() => ({}))) as {
            error?: { message?: string };
          };
          const errMsg =
            errPayload.error?.message || `OpenAI streaming API returned HTTP ${openaiRes.status}.`;
          const canRetryNext =
            i < candidates.length - 1 &&
            (openaiRes.status === 404 ||
              openaiRes.status === 403 ||
              isOpenAiCreditsError(openaiRes.status, errMsg) ||
              /model/i.test(errMsg));
          if (canRetryNext) {
            openAiLastErr = new Error(errMsg);
            continue;
          }
          const friendly = formatOpenAiFriendlyError(spec.label, openaiRes.status, errMsg);
          if (isOpenAiCreditsError(openaiRes.status, errMsg) || openaiRes.status === 401) {
            throw new ProviderConfigError(friendly, isOpenAiCreditsError(openaiRes.status, errMsg) ? 402 : 401);
          }
          throw new Error(friendly);
        }

        const reader = openaiRes.body.getReader();
        const decoder = new TextDecoder();
        let sseBuffer = '';

        while (true) {
          const { value, done } = await reader.read();
          if (done) break;
          sseBuffer += decoder.decode(value, { stream: true });
          const lines = sseBuffer.split(/\r?\n/);
          sseBuffer = lines.pop() ?? '';
          for (const rawLine of lines) {
            const line = rawLine.trim();
            if (!line.startsWith('data:')) continue;
            const payloadStr = line.slice(5).trim();
            if (!payloadStr || payloadStr === '[DONE]') continue;
            try {
              const parsedChunk = JSON.parse(payloadStr) as {
                type?: string;
                delta?: string;
                choices?: Array<{ delta?: { content?: string } }>;
              };
              const chunk = useResponses
                ? parsedChunk.type === 'response.output_text.delta' && typeof parsedChunk.delta === 'string'
                  ? parsedChunk.delta
                  : ''
                : parsedChunk.choices?.[0]?.delta?.content || '';
              if (typeof chunk === 'string' && chunk.length > 0) {
                assembledText += chunk;
                sendSse({ type: 'delta', text: chunk });
              }
            } catch {
              // Ignore partial chunk JSON lines
            }
          }
        }

        if (!assembledText.trim()) {
          openAiLastErr = new Error(`${spec.label} returned an empty build stream.`);
          assembledText = '';
          continue;
        }
        modelUsed = spec.id === 'utsarang-model' ? `utsarang (${upstreamModel})` : spec.id;
        openAiDone = true;
        break;
      }

      if (!openAiDone) {
        throw openAiLastErr instanceof Error
          ? openAiLastErr
          : new Error('OpenAI streaming build failed.');
      }
    } else {
      sendSse({ type: 'status', phase: 'generating', modelUsed: spec.id });
      const completion = await runMultiLlmCompletion({
        modelId: spec.id,
        systemInstruction,
        messages: fullMessages,
        webGrounding: false,
        unlimitedOutput: true,
        speedMode,
        action: 'build',
      });
      assembledText = completion.text;
      modelUsed = completion.modelUsed;
      sendSse({ type: 'delta', text: assembledText });
    }

    const parsed = parseBuildAssistantResponse(assembledText);
    const htmlCode = parsed.htmlCode;
    if (!htmlCode || htmlCode.length < 40) {
      sendSse({
        type: 'error',
        error: 'The selected model did not return valid HTML app code. Please try again.',
      });
      res.end();
      return;
    }

    const derivedTitle = deriveStudioAppTitle(prompt, titleInput);
    const assistantNote =
      parsed.assistantNote ||
      (previousHtmlCode
        ? `Updated "${derivedTitle}" using ${modelUsed}.`
        : `Built "${derivedTitle}" using ${modelUsed}.`);

    const inputChars = fullMessages.reduce((sum, m) => sum + m.content.length, 0);
    const tokensSpent = calculateStudioTokensSpent({
      action: 'app',
      inputChars,
      outputChars: assembledText.length,
    });

    const wallet = await deductStudioTokensAndLog({
      userId: req.dbUser!.id,
      currentBalance: req.dbUser!.utsarangTokens,
      tokensSpent,
      reason: 'app_build',
      modelId: modelUsed,
      provider: providerUsed,
      summary: `${previousHtmlCode ? 'Updated' : 'Built'} "${derivedTitle}" (${modelUsed})`,
    });

    const [savedApp] = await db
      .insert(studioApps)
      .values({
        userId: req.dbUser!.id,
        title: derivedTitle,
        prompt,
        modelId: modelUsed,
        provider: providerUsed,
        htmlCode,
        tokensSpent,
      })
      .returning();

    sendSse({
      type: 'done',
      app: savedApp,
      assistantNote,
      tokensSpent,
      utsarangTokens: wallet.balanceAfter,
      transaction: wallet.transaction,
    });
    res.end();
  } catch (error) {
    console.error('POST /api/studio/build-app-stream failed:', error);
    const msg =
      error instanceof ProviderConfigError
        ? error.message
        : error instanceof Error
          ? `UTSARANG AI Studio error: ${error.message}`
          : 'App builder streaming failed.';
    if (!res.headersSent) {
      const code = error instanceof ProviderConfigError ? error.statusCode : 502;
      res.status(code).json({ error: msg });
    } else {
      sendSse({ type: 'error', error: msg });
      res.end();
    }
  }
});

app.post('/api/studio/build-app', requireAuth, async (req: AuthRequest, res) => {
  try {
    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
    const prompt = String(body['prompt'] || '').trim().slice(0, 120_000);
    const modelId = String(body['modelId'] || 'gemini-3.5-flash-lite').trim();
    const titleInput = String(body['title'] || '').trim().slice(0, 100);
    const rawCategory = String(body['buildCategory'] || 'auto').trim();
    const buildCategory: StudioBuildCategory = (
      ['auto', 'game', 'website', 'tool'].includes(rawCategory) ? rawCategory : 'auto'
    ) as StudioBuildCategory;
    const speedMode: StudioBuildSpeed = body['speedMode'] === 'quality' ? 'quality' : 'fast';
    const previousHtmlCode =
      typeof body['previousHtmlCode'] === 'string'
        ? body['previousHtmlCode'].trim().slice(0, 240_000)
        : '';

    const rawBuildHistory = Array.isArray(body['buildHistory']) ? body['buildHistory'] : [];
    const buildHistoryMessages: Array<{ role: 'user' | 'assistant'; content: string }> = [];
    for (const item of rawBuildHistory.slice(-8)) {
      if (!item || typeof item !== 'object') continue;
      const role = (item as { role?: string }).role === 'assistant' ? 'assistant' : 'user';
      const content = String((item as { text?: string; content?: string }).text || (item as { content?: string }).content || '')
        .trim()
        .slice(0, 6000);
      if (content) buildHistoryMessages.push({ role, content });
    }

    if (prompt.length < 4) {
      res.status(400).json({
        error: 'Describe the game, website, or mini-app you want to build (at least 4 characters).',
      });
      return;
    }

    const spec = getLlmModelSpec(modelId);
    const { systemInstruction, userPrompt } = buildStudioAppPrompts({
      prompt,
      buildCategory,
      previousHtmlCode,
    });
    const fullMessages = [...buildHistoryMessages, { role: 'user' as const, content: userPrompt }];

    const completion = await runMultiLlmCompletion({
      modelId: spec.id,
      systemInstruction,
      messages: fullMessages,
      webGrounding: false,
      unlimitedOutput: true,
      speedMode,
      action: 'build',
    });

    const parsed = parseBuildAssistantResponse(completion.text);
    const htmlCode = parsed.htmlCode;
    if (!htmlCode || htmlCode.length < 40) {
      res.status(502).json({
        error: 'The selected model did not return valid HTML app code. Please try again.',
      });
      return;
    }

    const derivedTitle = deriveStudioAppTitle(prompt, titleInput);
    const assistantNote =
      parsed.assistantNote ||
      (previousHtmlCode
        ? `Updated "${derivedTitle}" using ${completion.modelUsed}. Try the updated live preview on the right!`
        : `Built "${derivedTitle}" using ${completion.modelUsed}. Interact with the live preview on the right, or tell me what to customize next.`);

    const inputChars = fullMessages.reduce((sum, m) => sum + m.content.length, 0);
    const tokensSpent = calculateStudioTokensSpent({
      action: 'app',
      inputChars,
      outputChars: completion.text.length,
    });

    const wallet = await deductStudioTokensAndLog({
      userId: req.dbUser!.id,
      currentBalance: req.dbUser!.utsarangTokens,
      tokensSpent,
      reason: 'app_build',
      modelId: completion.modelUsed,
      provider: completion.providerUsed,
      summary: `${previousHtmlCode ? 'Updated' : 'Built'} "${derivedTitle}" (${completion.modelUsed})`,
    });

    const [savedApp] = await db
      .insert(studioApps)
      .values({
        userId: req.dbUser!.id,
        title: derivedTitle,
        prompt,
        modelId: completion.modelUsed,
        provider: completion.providerUsed,
        htmlCode,
        tokensSpent,
      })
      .returning();

    res.status(201).json({
      app: savedApp,
      assistantNote,
      tokensSpent,
      utsarangTokens: wallet.balanceAfter,
      transaction: wallet.transaction,
    });
  } catch (error) {
    console.error('POST /api/studio/build-app failed:', error);
    if (error instanceof ProviderConfigError) {
      res.status(error.statusCode).json({ error: error.message });
      return;
    }
    const msg = error instanceof Error ? error.message : 'App builder request failed.';
    res.status(502).json({ error: `UTSARANG AI Studio error: ${msg}` });
  }
});

app.delete('/api/studio/apps/:id', requireAuth, async (req: AuthRequest, res) => {
  const id = parsePositiveInt(req.params['id']);
  if (!id) {
    res.status(400).json({ error: 'Invalid app ID.' });
    return;
  }
  try {
    await db
      .delete(studioApps)
      .where(and(eq(studioApps.id, id), eq(studioApps.userId, req.dbUser!.id)));
    res.json({ ok: true });
  } catch (error) {
    console.error('DELETE /api/studio/apps/:id failed:', error);
    res.status(500).json({ error: 'Unable to delete saved mini-app.' });
  }
});

// --- HEALTH CHECK & API 404 CATCH-ALL ---
app.get('/api/health', async (_req, res) => {
  try {
    await db.execute(sql`SELECT 1`);
    res.json({
      ok: true,
      status: 'healthy',
      database: 'connected',
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error('GET /api/health failed:', error);
    res.status(503).json({
      ok: false,
      status: 'degraded',
      database: 'unavailable',
      timestamp: new Date().toISOString(),
    });
  }
});

app.use('/api', (_req, res) => {
  res.status(404).json({ error: 'API route not found.' });
});

const VITE_NO_WS_CLIENT_SHIM = `
const sheetsMap = new Map();
const linkSheetsMap = new Map();
if ("document" in globalThis) {
  document.querySelectorAll("style[data-vite-dev-id]").forEach((el) => {
    sheetsMap.set(el.getAttribute("data-vite-dev-id"), el);
  });
  document.querySelectorAll('link[rel="stylesheet"][data-vite-dev-id]').forEach((el) => {
    linkSheetsMap.set(el.getAttribute("data-vite-dev-id"), el);
  });
}
let lastInsertedStyle;
export function updateStyle(id, content) {
  if (linkSheetsMap.has(id)) return;
  let style = sheetsMap.get(id);
  if (!style) {
    style = document.createElement("style");
    style.setAttribute("type", "text/css");
    style.setAttribute("data-vite-dev-id", id);
    style.textContent = content;
    if (!lastInsertedStyle) {
      document.head.appendChild(style);
      setTimeout(() => {
        lastInsertedStyle = undefined;
      }, 0);
    } else {
      lastInsertedStyle.insertAdjacentElement("afterend", style);
    }
    lastInsertedStyle = style;
  } else if (style.textContent !== content) {
    style.textContent = content;
  }
  sheetsMap.set(id, style);
}
export function removeStyle(id) {
  if (linkSheetsMap.has(id)) {
    document
      .querySelectorAll('link[rel="stylesheet"][data-vite-dev-id="' + CSS.escape(id) + '"]')
      .forEach((el) => el.remove());
    linkSheetsMap.delete(id);
  }
  const style = sheetsMap.get(id);
  if (style) {
    style.remove();
    sheetsMap.delete(id);
  }
}
export function createHotContext() {
  return {
    data: {},
    accept() {},
    acceptExports() {},
    dispose() {},
    prune() {},
    decline() {},
    invalidate() {},
    on() {},
    off() {},
    send() {},
  };
}
export function injectQuery(url, queryToInject) {
  if (url[0] !== "." && url[0] !== "/") return url;
  const pathname = url.replace(/[?#].*$/, "");
  const { search, hash } = new URL(url, "http://vite.dev");
  return pathname + "?" + queryToInject + (search ? "&" + search.slice(1) : "") + (hash || "");
}
export class ErrorOverlay {}
`.trim();

// --- VITE DEV / STATIC PROD SERVING ---
async function startServer() {
  const isProd = process.env['NODE_ENV'] === 'production';

  if (!isProd) {
    // Disable Vite HMR WebSocket server and serve a clean no-WebSocket /@vite/client shim
    // so reverse-proxied environments never attempt unreachable wss://<host>:24678 connections.
    app.get('/@vite/client', (_req, res) => {
      res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
      res.setHeader('Cache-Control', 'no-store');
      res.send(VITE_NO_WS_CLIENT_SHIM);
    });

    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
        ws: false,
        watch: null,
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  const port = Number(process.env['PORT'] || 3000);
  app.listen(port, '0.0.0.0', () => {
    console.log(`UTSARANG server running on http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start UTSARANG server:', err);
  process.exit(1);
});
