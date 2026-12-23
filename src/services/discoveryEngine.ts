import { GoogleGenAI } from '@google/genai';
import cron from 'node-cron';
import { desc, eq } from 'drizzle-orm';
import { db } from '../db/index.ts';
import { discoveryJobs, notifications, opportunities } from '../db/schema.ts';
import {
  buildDedupeHash,
  CERTIFICATION_CATEGORIES,
  computeOpportunityStatus,
} from '../utils/opportunityLogic.ts';
import { normalizeCertificatePolicy } from '../utils/learningHubData.ts';
import { isSafeExternalUrl, resolveSafeRedirectUrl } from '../utils/urlGuard.ts';
import { syncCodingContests } from './contestSyncService.ts';

let isJobRunning = false;
let schedulerStarted = false;

interface DiscoveredCandidate {
  type: 'certification' | 'hackathon' | 'event' | 'internship' | 'interview';
  title: string;
  provider: string;
  category: string;
  description: string;
  skills: string[];
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  duration: string;
  isFreeLearning: boolean;
  certificateType:
    | 'Free Certificate'
    | 'Paid Certificate'
    | 'Audit Free / Paid Cert'
    | 'No Certificate'
    | 'Not Applicable';
  certificateAvailable: boolean;
  mode: 'Online' | 'Offline' | 'Hybrid';
  location: string;
  region: 'India' | 'International' | 'Global';
  startDate: string | null;
  deadline: string | null;
  eligibility: string;
  participationType: string;
  teamSize: string;
  themes: string[];
  prizePool: string | null;
  fee: string;
  sourcePlatform: string;
  registrationUrl: string;
  sourceUrl: string;
  autoVerify?: boolean;
}

async function fetchWithSafeRedirects(
  initialUrl: string,
  method: 'HEAD' | 'GET',
  maxRedirects = 2
): Promise<{ status: number } | null> {
  let currentUrl = initialUrl;
  for (let hop = 0; hop <= maxRedirects; hop += 1) {
    if (!isSafeExternalUrl(currentUrl)) {
      return null;
    }
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 5000);
    try {
      const res = await fetch(currentUrl, {
        method,
        redirect: 'manual',
        signal: controller.signal,
        headers: {
          'User-Agent': 'UTSARANG-OpportunityVerifier/2.0 (+https://utsarang.app)',
          ...(method === 'GET' ? { Range: 'bytes=0-1023' } : {}),
        },
      });
      clearTimeout(timeout);

      // Drain body cleanly to avoid leaking sockets
      res.body?.cancel().catch(() => {});

      if (res.status >= 300 && res.status < 400) {
        const location = res.headers.get('location');
        if (!location) {
          return { status: res.status };
        }
        const nextUrl = resolveSafeRedirectUrl(currentUrl, location);
        if (!nextUrl) {
          return null; // Unsafe redirect target blocked
        }
        currentUrl = nextUrl;
        continue;
      }

      return { status: res.status };
    } catch {
      clearTimeout(timeout);
      return null;
    }
  }
  return { status: 302 };
}

export async function verifySingleUrl(url: string): Promise<{
  status: 'ok' | 'broken' | 'unchecked';
  httpCode: number | null;
}> {
  if (!isSafeExternalUrl(url)) {
    return { status: 'broken', httpCode: null };
  }

  const headRes = await fetchWithSafeRedirects(url, 'HEAD', 2);
  if (!headRes) {
    return { status: 'broken', httpCode: null };
  }

  if (headRes.status >= 200 && headRes.status < 400) {
    return { status: 'ok', httpCode: headRes.status };
  }

  // Many legitimate official platforms reject HEAD with 405 or 403 — try a polite ranged GET
  if (headRes.status === 405 || headRes.status === 403) {
    const getRes = await fetchWithSafeRedirects(url, 'GET', 2);
    if (getRes && getRes.status >= 200 && getRes.status < 400) {
      return { status: 'ok', httpCode: getRes.status };
    }
    if (getRes && (getRes.status === 403 || getRes.status === 429)) {
      return { status: 'unchecked', httpCode: getRes.status };
    }
    return { status: 'broken', httpCode: getRes?.status ?? headRes.status };
  }

  if (headRes.status === 429) {
    return { status: 'unchecked', httpCode: headRes.status };
  }

  return { status: 'broken', httpCode: headRes.status };
}

/**
 * Fetches genuine, official, real-time upcoming competitive programming contests
 * directly from the Codeforces Public API (exact start times, duration, official URLs).
 */
async function fetchOfficialCodeforcesContests(): Promise<DiscoveredCandidate[]> {
  const endpoint = 'https://codeforces.com/api/contest.list?gym=false';
  if (!isSafeExternalUrl(endpoint)) return [];

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 6000);
  try {
    const res = await fetch(endpoint, {
      signal: controller.signal,
      headers: {
        'User-Agent': 'UTSARANG-OpportunityDiscovery/2.0',
        Accept: 'application/json',
      },
    });
    clearTimeout(timeout);
    if (!res.ok) return [];

    const payload = (await res.json()) as {
      status?: string;
      result?: Array<{
        id: number;
        name: string;
        type?: string;
        phase: string;
        durationSeconds?: number;
        startTimeSeconds?: number;
      }>;
    };

    if (payload.status !== 'OK' || !Array.isArray(payload.result)) return [];

    const nowSec = Math.floor(Date.now() / 1000);
    const upcoming = payload.result
      .filter(
        (c) =>
          c.phase === 'BEFORE' &&
          typeof c.startTimeSeconds === 'number' &&
          c.startTimeSeconds > nowSec &&
          c.startTimeSeconds < nowSec + 45 * 86400
      )
      .sort((a, b) => (a.startTimeSeconds || 0) - (b.startTimeSeconds || 0))
      .slice(0, 3);

    return upcoming.map((c) => {
      const startIso = new Date((c.startTimeSeconds || nowSec) * 1000).toISOString();
      const durationHours = c.durationSeconds ? (c.durationSeconds / 3600).toFixed(1).replace(/\.0$/, '') : '2';
      const url = `https://codeforces.com/contests/${c.id}`;
      const isDiv3Or4 = /div\.\s*[34]/i.test(c.name);
      return {
        type: 'event' as const,
        title: c.name.slice(0, 160),
        provider: 'Codeforces',
        category: 'Coding Competitions',
        description: `Official rated competitive programming contest on Codeforces (${c.type || 'CF'} format, ${durationHours} hours). Great practice for CSE B.Tech placement OAs and ICPC preparation.`,
        skills: ['DSA', 'Competitive Programming', 'C++', 'Algorithms'],
        difficulty: isDiv3Or4 ? ('Beginner' as const) : ('Intermediate' as const),
        duration: `${durationHours} hours`,
        isFreeLearning: true,
        certificateType: 'Not Applicable' as const,
        certificateAvailable: false,
        mode: 'Online' as const,
        location: 'Online (Codeforces)',
        region: 'Global' as const,
        startDate: startIso,
        deadline: startIso,
        eligibility: 'Open to all B.Tech CSE & competitive programmers',
        participationType: 'Individual',
        teamSize: '1',
        themes: ['Algorithms', 'Data Structures', 'Competitive Programming'],
        prizePool: null,
        fee: 'Free',
        sourcePlatform: 'Codeforces Official API',
        registrationUrl: url,
        sourceUrl: 'https://codeforces.com/contests',
        autoVerify: true,
      };
    });
  } catch {
    clearTimeout(timeout);
    return [];
  }
}

async function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function discoverWithGeminiSearch(): Promise<{
  items: DiscoveredCandidate[];
  sources: string[];
  error?: string;
}> {
  const apiKey = process.env['GEMINI_API_KEY'];
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return {
      items: [],
      sources: [],
      error: 'GEMINI_API_KEY is not configured for live search discovery.',
    };
  }

  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });

  const todayStr = new Date().toISOString().slice(0, 10);
  const prompt = `Today is ${todayStr}. Using Google Search, find 7 genuine, CURRENTLY OPEN (deadline strictly after ${todayStr} or ongoing self-paced) opportunities for Computer Science Engineering (CSE) B.Tech students in India and globally:
- 2 free online certifications or courses from official providers (e.g. freeCodeCamp, Kaggle, Cisco NetAcad, Google Cloud Skills Boost, Microsoft Learn, MongoDB University, Harvard CS50, AWS Skill Builder)
- 2 upcoming hackathons on Devfolio, Unstop, MLH, Devpost, Hack2skill, or HackerEarth
- 1 free technical workshop / developer event (GDG, AWS, Microsoft Reactor, OWASP, CNCF)
- 1 currently open student internship or open-source mentorship program (e.g. GSoC, LFX Mentorship, Outreachy, GitHub Campus/Externship, company SWE internship)
- 1 currently open online interview / virtual hiring assessment drive (type: "interview" — e.g. TCS NQT, Infosys HackWithInfy, HackerEarth Hiring Challenge, Unstop Hiring Challenge, Flipkart GRiD, Amazon Student Hiring)

CRITICAL DATA ACCURACY RULES:
1. Only include REAL opportunities verified in Google Search results with REAL official registration URLs. Never invent URLs, prizes, or deadlines.
2. Never include expired events whose deadline is before ${todayStr}.
3. Never claim "Free Certificate" unless the provider explicitly issues a free certificate (never for Coursera/edX/Udemy/NPTEL paid exam certs — use "Audit Free / Paid Cert").
4. Return ONLY a valid JSON array (no markdown fences) where each element has keys:
type ("certification"|"hackathon"|"event"|"internship"|"interview"), title, provider, category (for certifications use one of: ${CERTIFICATION_CATEGORIES.join(', ')}), description, skills (string[]), difficulty ("Beginner"|"Intermediate"|"Advanced"), duration, isFreeLearning (boolean), certificateType ("Free Certificate"|"Paid Certificate"|"Audit Free / Paid Cert"|"No Certificate"|"Not Applicable"), certificateAvailable (boolean), mode ("Online"|"Offline"|"Hybrid"), location, region ("India"|"International"|"Global"), startDate (ISO string or null), deadline (ISO string or null), eligibility, participationType, teamSize, themes (string[]), prizePool (string or null), fee, sourcePlatform, registrationUrl, sourceUrl.`;

  let lastError = 'Gemini search discovery failed';
  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          tools: [{ googleSearch: {} }],
        },
      });

      const rawText = (response.text || '').trim();
      const chunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks || [];
      const groundedSources = chunks
        .map((c) => c.web?.uri)
        .filter((u): u is string => typeof u === 'string' && isSafeExternalUrl(u));

      const jsonStart = rawText.indexOf('[');
      const jsonEnd = rawText.lastIndexOf(']');
      if (jsonStart === -1 || jsonEnd === -1 || jsonEnd <= jsonStart) {
        return {
          items: [],
          sources: groundedSources.slice(0, 6),
          error: 'Discovery model returned unstructured response.',
        };
      }

      const parsed = JSON.parse(rawText.slice(jsonStart, jsonEnd + 1)) as unknown[];
      if (!Array.isArray(parsed)) {
        return { items: [], sources: groundedSources.slice(0, 6) };
      }

      const nowMs = Date.now();
      const validItems: DiscoveredCandidate[] = [];
      for (const entry of parsed) {
        if (!entry || typeof entry !== 'object') continue;
        const e = entry as Record<string, unknown>;
        const type = String(e.type || '');
        if (!['certification', 'hackathon', 'event', 'internship', 'interview'].includes(type)) continue;
        const regUrl = String(e.registrationUrl || e.sourceUrl || '').trim();
        const srcUrl = String(e.sourceUrl || regUrl).trim();
        if (!isSafeExternalUrl(regUrl) || !isSafeExternalUrl(srcUrl)) continue;

        const title = String(e.title || '').trim();
        const provider = String(e.provider || '').trim();
        if (title.length < 3 || provider.length < 2) continue;

        // Parse and validate dates; reject already-expired items
        const startDateStr =
          typeof e.startDate === 'string' && !Number.isNaN(Date.parse(e.startDate))
            ? new Date(e.startDate).toISOString()
            : null;
        const deadlineStr =
          typeof e.deadline === 'string' && !Number.isNaN(Date.parse(e.deadline))
            ? new Date(e.deadline).toISOString()
            : null;

        if (deadlineStr && Date.parse(deadlineStr) < nowMs - 6 * 3600 * 1000) {
          continue; // Skip expired listings before insertion
        }

        const certPolicy = normalizeCertificatePolicy(
          provider,
          title,
          String(e.certificateType || 'Not Applicable'),
          Boolean(e.certificateAvailable ?? false)
        );

        validItems.push({
          type: type as DiscoveredCandidate['type'],
          title: title.slice(0, 180),
          provider: provider.slice(0, 120),
          category: String(e.category || 'Artificial Intelligence and Machine Learning').slice(0, 100),
          description: String(e.description || 'Discovered from official provider page.').slice(0, 600),
          skills: Array.isArray(e.skills)
            ? e.skills.map((s) => String(s).trim()).filter(Boolean).slice(0, 8)
            : [],
          difficulty: ['Beginner', 'Intermediate', 'Advanced'].includes(String(e.difficulty))
            ? (String(e.difficulty) as DiscoveredCandidate['difficulty'])
            : 'Beginner',
          duration: String(e.duration || 'Self-paced').slice(0, 80),
          isFreeLearning: Boolean(e.isFreeLearning ?? true),
          certificateType: certPolicy.certificateType,
          certificateAvailable: certPolicy.certificateAvailable,
          mode: ['Online', 'Offline', 'Hybrid'].includes(String(e.mode))
            ? (String(e.mode) as DiscoveredCandidate['mode'])
            : 'Online',
          location: String(e.location || 'Online').slice(0, 120),
          region: ['India', 'International', 'Global'].includes(String(e.region))
            ? (String(e.region) as DiscoveredCandidate['region'])
            : 'Global',
          startDate: startDateStr,
          deadline: deadlineStr,
          eligibility: String(e.eligibility || 'B.Tech CSE / Undergraduate Students').slice(0, 200),
          participationType: String(e.participationType || 'Individual').slice(0, 60),
          teamSize: String(e.teamSize || '1').slice(0, 60),
          themes: Array.isArray(e.themes)
            ? e.themes.map((t) => String(t).trim()).filter(Boolean).slice(0, 6)
            : [],
          prizePool:
            typeof e.prizePool === 'string' && e.prizePool.trim() ? e.prizePool.trim().slice(0, 140) : null,
          fee: String(e.fee || 'Free').slice(0, 80),
          sourcePlatform: String(e.sourcePlatform || provider).slice(0, 100),
          registrationUrl: regUrl,
          sourceUrl: srcUrl,
        });
      }

      return { items: validItems, sources: groundedSources.slice(0, 8) };
    } catch (error) {
      lastError = error instanceof Error ? error.message : 'Gemini search discovery failed';
      console.error(`Gemini grounded discovery attempt ${attempt + 1} error:`, error);
      if (attempt === 0) {
        await sleep(1200);
      }
    }
  }

  return {
    items: [],
    sources: [],
    error: lastError,
  };
}

function normalizeSoftKey(provider: string, title: string): string {
  const clean = (s: string) =>
    s
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, ' ')
      .trim();
  return `${clean(provider)}::${clean(title)}`;
}

export async function runDiscoveryJob(
  triggerType: 'scheduled_weekly' | 'manual_admin' | 'link_check'
) {
  if (isJobRunning) {
    throw new Error('A discovery or verification job is already in progress.');
  }

  isJobRunning = true;
  const startedAt = new Date();
  const [jobRow] = await db
    .insert(discoveryJobs)
    .values({
      triggerType,
      status: 'running',
      startedAt,
      sourcesChecked: [],
    })
    .returning();

  let discoveredCount = 0;
  let updatedCount = 0;
  let expiredCount = 0;
  let duplicatesSkipped = 0;
  let brokenLinksFound = 0;
  const sourcesChecked: string[] = [];
  const errors: string[] = [];

  try {
    const now = new Date();
    const existingRows = await db.select().from(opportunities);

    // Sort stalest / never-verified opportunities first so every listing rotates through link checks
    const sortedForAudit = [...existingRows].sort((a, b) => {
      const aTime = a.lastVerifiedAt ? new Date(a.lastVerifiedAt).getTime() : 0;
      const bTime = b.lastVerifiedAt ? new Date(b.lastVerifiedAt).getTime() : 0;
      return aTime - bTime;
    });

    // 1. Update expiration statuses across ALL rows and verify up to 15 stalest links
    let linksChecked = 0;
    for (const row of sortedForAudit) {
      const nextStatus =
        row.status === 'closed'
          ? 'closed'
          : computeOpportunityStatus(row.deadline, row.startDate, now);

      let statusChanged = nextStatus !== row.status;
      if (nextStatus === 'expired' && row.status !== 'expired') {
        expiredCount += 1;
      }

      let linkStatus = row.linkStatus;
      let linkHttpCode = row.linkHttpCode;
      let lastVerifiedAt = row.lastVerifiedAt;

      if (linksChecked < 15) {
        const check = await verifySingleUrl(row.registrationUrl);
        linksChecked += 1;
        linkStatus = check.status;
        linkHttpCode = check.httpCode;
        lastVerifiedAt = now;
        if (check.status === 'broken') {
          brokenLinksFound += 1;
        }
        statusChanged = true;
      }

      if (statusChanged) {
        await db
          .update(opportunities)
          .set({
            status: nextStatus,
            linkStatus,
            linkHttpCode,
            lastVerifiedAt,
            updatedAt: now,
          })
          .where(eq(opportunities.id, row.id));
        updatedCount += 1;
      }
    }
    sourcesChecked.push(`Round-Robin Link & Deadline Audit (${linksChecked} stalest URLs verified)`);

    // 2. Discover new live opportunities from official APIs + Gemini Search Grounding
    if (triggerType !== 'link_check') {
      const candidates: DiscoveredCandidate[] = [];

      const cfItems = await fetchOfficialCodeforcesContests();
      if (cfItems.length > 0) {
        sourcesChecked.push(`Codeforces Official Contest API (${cfItems.length} upcoming contests)`);
        candidates.push(...cfItems);
      } else {
        sourcesChecked.push('Codeforces Official Contest API');
      }

      // Also refresh Coding Contests Hub (Codeforces, LeetCode, CodeChef) & alert subscribers
      try {
        const contestSync = await syncCodingContests(true);
        sourcesChecked.push(
          `Coding Contests Live Sync (${contestSync.syncedCount} synced across CF/LC/CC, ${contestSync.alertsDispatched} alerts sent)`
        );
      } catch (contestErr) {
        console.error('Coding contests sync inside discovery failed:', contestErr);
      }

      const geminiResult = await discoverWithGeminiSearch();
      if (geminiResult.sources.length > 0) {
        sourcesChecked.push(
          `Gemini Live Search Grounding (${geminiResult.sources.length} official sources)`
        );
      } else {
        sourcesChecked.push('Gemini Live Search Grounding');
      }
      if (geminiResult.error) {
        errors.push(geminiResult.error);
      }
      candidates.push(...geminiResult.items);

      const existingHashes = new Set(existingRows.map((r) => r.dedupeHash));
      const existingSoftKeys = new Set(
        existingRows.map((r) => normalizeSoftKey(r.provider, r.title))
      );

      for (const candidate of candidates) {
        const hash = buildDedupeHash(candidate.title, candidate.provider, candidate.registrationUrl);
        const softKey = normalizeSoftKey(candidate.provider, candidate.title);

        if (existingHashes.has(hash) || existingSoftKeys.has(softKey)) {
          duplicatesSkipped += 1;
          continue;
        }

        const linkCheck = await verifySingleUrl(candidate.registrationUrl);
        if (linkCheck.status === 'broken') {
          brokenLinksFound += 1;
          // Do not insert unreachable / hallucinated URLs into student catalog
          continue;
        }

        existingHashes.add(hash);
        existingSoftKeys.add(softKey);

        const startDateObj = candidate.startDate ? new Date(candidate.startDate) : null;
        const deadlineObj = candidate.deadline ? new Date(candidate.deadline) : null;
        const computedStatus = computeOpportunityStatus(deadlineObj, startDateObj, now);

        if (computedStatus === 'expired') {
          continue;
        }

        const inserted = await db
          .insert(opportunities)
          .values({
            type: candidate.type,
            title: candidate.title,
            provider: candidate.provider,
            category: candidate.category,
            description: candidate.description,
            skills: candidate.skills,
            difficulty: candidate.difficulty,
            duration: candidate.duration,
            isFreeLearning: candidate.isFreeLearning,
            certificateType: candidate.certificateType,
            certificateAvailable: candidate.certificateAvailable,
            mode: candidate.mode,
            location: candidate.location,
            region: candidate.region,
            startDate: startDateObj && !Number.isNaN(startDateObj.getTime()) ? startDateObj : null,
            deadline: deadlineObj && !Number.isNaN(deadlineObj.getTime()) ? deadlineObj : null,
            timezone: 'IST (UTC+5:30)',
            eligibility: candidate.eligibility,
            participationType: candidate.participationType,
            teamSize: candidate.teamSize,
            themes: candidate.themes,
            prizePool: candidate.prizePool,
            fee: candidate.fee,
            sourcePlatform: candidate.sourcePlatform,
            registrationUrl: candidate.registrationUrl,
            sourceUrl: candidate.sourceUrl,
            dedupeHash: hash,
            status: computedStatus,
            verificationStatus:
              candidate.autoVerify && linkCheck.status === 'ok' ? 'verified' : 'pending_review',
            isDemo: false,
            linkStatus: linkCheck.status,
            linkHttpCode: linkCheck.httpCode,
            lastVerifiedAt: now,
          })
          .onConflictDoNothing()
          .returning({ id: opportunities.id });

        if (inserted.length > 0) {
          discoveredCount += 1;
        } else {
          duplicatesSkipped += 1;
        }
      }

      if (discoveredCount > 0) {
        await db.insert(notifications).values({
          userId: null,
          category: 'digest',
          title: `${discoveredCount} New Verified Live Opportunities Discovered`,
          message: `Automated sync added ${discoveredCount} live CSE opportunities after URL & deadline verification, skipped ${duplicatesSkipped} duplicates, and refreshed ${updatedCount} existing listings.`,
          isRead: false,
        });
      }
    }

    const finalStatus =
      errors.length > 0 && discoveredCount === 0 && triggerType !== 'link_check'
        ? 'partial'
        : 'succeeded';

    const [completedJob] = await db
      .update(discoveryJobs)
      .set({
        status: finalStatus,
        discoveredCount,
        updatedCount,
        expiredCount,
        duplicatesSkipped,
        brokenLinksFound,
        sourcesChecked,
        errorSummary: errors.length > 0 ? errors.join(' | ') : null,
        completedAt: new Date(),
      })
      .where(eq(discoveryJobs.id, jobRow.id))
      .returning();

    return completedJob;
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Discovery run failed unexpectedly.';
    const [failedJob] = await db
      .update(discoveryJobs)
      .set({
        status: 'failed',
        discoveredCount,
        updatedCount,
        expiredCount,
        duplicatesSkipped,
        brokenLinksFound,
        sourcesChecked,
        errorSummary: message,
        completedAt: new Date(),
      })
      .where(eq(discoveryJobs.id, jobRow.id))
      .returning();
    return failedJob;
  } finally {
    isJobRunning = false;
  }
}

export function startWeeklyDiscoveryScheduler(): void {
  if (schedulerStarted) return;
  if (process.env['DISCOVERY_CRON_ENABLED'] === 'false') {
    return;
  }
  schedulerStarted = true;

  // Every Monday at 08:00 AM IST (Asia/Kolkata)
  cron.schedule(
    '0 8 * * 1',
    () => {
      console.log('[UTSARANG Scheduler] Running automated weekly discovery (Monday 08:00 AM IST)');
      runDiscoveryJob('scheduled_weekly').catch((err) => {
        console.error('[UTSARANG Scheduler] Weekly job failed:', err);
      });
    },
    {
      timezone: 'Asia/Kolkata',
    }
  );
}

export async function getLatestDiscoveryStatus() {
  const recentJobs = await db
    .select()
    .from(discoveryJobs)
    .orderBy(desc(discoveryJobs.startedAt))
    .limit(10);

  const lastSuccessful =
    recentJobs.find((j) => j.status === 'succeeded' || j.status === 'partial') || null;
  const latest = recentJobs[0] || null;
  const isStale = lastSuccessful?.completedAt
    ? Date.now() - new Date(lastSuccessful.completedAt).getTime() > 8 * 24 * 60 * 60 * 1000
    : true;

  return {
    latest,
    lastSuccessful,
    isStale,
    scheduleDescription: 'Every Monday at 8:00 AM IST',
    recentJobs,
  };
}
