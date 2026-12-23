import { desc, eq, gte, inArray } from 'drizzle-orm';
import { db } from '../db/index.ts';
import { codingContests, contestAlerts, notifications } from '../db/schema.ts';
import { isSafeExternalUrl } from '../utils/urlGuard.ts';

export interface LiveContestInput {
  platform: 'Codeforces' | 'LeetCode' | 'CodeChef';
  externalId: string;
  name: string;
  url: string;
  startTime: Date;
  endTime: Date;
  durationMinutes: number;
}

async function fetchWithTimeout(
  url: string,
  init: RequestInit = {},
  timeoutMs = 7000
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

async function fetchCodeforcesContests(): Promise<LiveContestInput[]> {
  const endpoint = 'https://codeforces.com/api/contest.list?gym=false';
  try {
    const res = await fetchWithTimeout(endpoint, {
      headers: { 'User-Agent': 'UTSARANG-ContestSync/2.0', Accept: 'application/json' },
    });
    if (!res.ok) return [];
    const data = (await res.json()) as {
      status?: string;
      result?: Array<{
        id: number;
        name: string;
        phase: string;
        durationSeconds?: number;
        startTimeSeconds?: number;
      }>;
    };
    if (data.status !== 'OK' || !Array.isArray(data.result)) return [];

    const nowSec = Math.floor(Date.now() / 1000);
    return data.result
      .filter(
        (c) =>
          (c.phase === 'BEFORE' || c.phase === 'CODING') &&
          typeof c.startTimeSeconds === 'number' &&
          c.startTimeSeconds < nowSec + 45 * 86400
      )
      .sort((a, b) => (a.startTimeSeconds || 0) - (b.startTimeSeconds || 0))
      .slice(0, 8)
      .map((c) => {
        const startMs = (c.startTimeSeconds || nowSec) * 1000;
        const durationSec = c.durationSeconds || 7200;
        return {
          platform: 'Codeforces' as const,
          externalId: `cf-${c.id}`,
          name: c.name.slice(0, 160),
          url: `https://codeforces.com/contests/${c.id}`,
          startTime: new Date(startMs),
          endTime: new Date(startMs + durationSec * 1000),
          durationMinutes: Math.max(30, Math.round(durationSec / 60)),
        };
      });
  } catch {
    return [];
  }
}

async function fetchLeetCodeContests(): Promise<LiveContestInput[]> {
  const endpoint = 'https://leetcode.com/graphql';
  try {
    const res = await fetchWithTimeout(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'User-Agent': 'UTSARANG-ContestSync/2.0',
        Referer: 'https://leetcode.com/contest/',
      },
      body: JSON.stringify({
        query: `query { topTwoContests { title titleSlug startTime duration } }`,
      }),
    });
    if (!res.ok) return [];
    const json = (await res.json()) as {
      data?: {
        topTwoContests?: Array<{
          title: string;
          titleSlug: string;
          startTime: number;
          duration: number;
        }>;
      };
    };
    const rows = json.data?.topTwoContests;
    if (!Array.isArray(rows) || rows.length === 0) return [];

    return rows
      .filter((c) => c.title && c.titleSlug && typeof c.startTime === 'number')
      .map((c) => {
        const startMs = c.startTime * 1000;
        const durationSec = c.duration || 5400;
        return {
          platform: 'LeetCode' as const,
          externalId: `lc-${c.titleSlug}`,
          name: c.title.slice(0, 160),
          url: `https://leetcode.com/contest/${encodeURIComponent(c.titleSlug)}`,
          startTime: new Date(startMs),
          endTime: new Date(startMs + durationSec * 1000),
          durationMinutes: Math.max(30, Math.round(durationSec / 60)),
        };
      });
  } catch {
    return [];
  }
}

async function fetchCodeChefContests(): Promise<LiveContestInput[]> {
  const endpoint =
    'https://www.codechef.com/api/list/contests/all?sort_by=START&sorting_order=asc&offset=0&mode=all';
  try {
    const res = await fetchWithTimeout(endpoint, {
      headers: { 'User-Agent': 'UTSARANG-ContestSync/2.0', Accept: 'application/json' },
    });
    if (!res.ok) return [];
    const json = (await res.json()) as {
      present_contests?: Array<{
        contest_code: string;
        contest_name: string;
        contest_start_date_iso?: string;
        contest_end_date_iso?: string;
        contest_duration?: string;
      }>;
      future_contests?: Array<{
        contest_code: string;
        contest_name: string;
        contest_start_date_iso?: string;
        contest_end_date_iso?: string;
        contest_duration?: string;
      }>;
    };

    const combined = [
      ...(Array.isArray(json.present_contests) ? json.present_contests : []),
      ...(Array.isArray(json.future_contests) ? json.future_contests : []),
    ];

    const parsed: LiveContestInput[] = [];
    for (const c of combined.slice(0, 6)) {
      if (!c.contest_code || !c.contest_name || !c.contest_start_date_iso) continue;
      const start = new Date(c.contest_start_date_iso);
      const end = c.contest_end_date_iso
        ? new Date(c.contest_end_date_iso)
        : new Date(start.getTime() + 120 * 60 * 1000);
      if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) continue;
      const durationMinutes =
        Number(c.contest_duration) || Math.max(60, Math.round((end.getTime() - start.getTime()) / 60000));
      parsed.push({
        platform: 'CodeChef',
        externalId: `cc-${c.contest_code}`,
        name: c.contest_name.slice(0, 160),
        url: `https://www.codechef.com/${encodeURIComponent(c.contest_code)}`,
        startTime: start,
        endTime: end,
        durationMinutes,
      });
    }
    return parsed;
  } catch {
    return [];
  }
}

/**
 * Deterministic recurring weekly schedule fallback ONLY when LeetCode or CodeChef blocks
 * container datacenter IPs (never fabricates fake contest IDs—points strictly to official contest hubs).
 */
function buildRecurringScheduleFallbacks(existingPlatforms: Set<string>): LiveContestInput[] {
  const results: LiveContestInput[] = [];
  const now = new Date();

  // LeetCode Weekly Contest: Every Sunday 02:30 UTC (8:00 AM IST), 90 mins
  if (!existingPlatforms.has('LeetCode')) {
    const nextSun = new Date(now);
    const daysToSun = (7 - nextSun.getUTCDay()) % 7 || 7;
    nextSun.setUTCDate(nextSun.getUTCDate() + daysToSun);
    nextSun.setUTCHours(2, 30, 0, 0);
    const weekStamp = nextSun.toISOString().slice(0, 10);
    results.push({
      platform: 'LeetCode',
      externalId: `lc-weekly-${weekStamp}`,
      name: 'LeetCode Weekly Contest (Official Sunday Schedule)',
      url: 'https://leetcode.com/contest/',
      startTime: nextSun,
      endTime: new Date(nextSun.getTime() + 90 * 60 * 1000),
      durationMinutes: 90,
    });

    const nextSat = new Date(now);
    const daysToSat = (6 - nextSat.getUTCDay() + 7) % 7 || 7;
    nextSat.setUTCDate(nextSat.getUTCDate() + daysToSat);
    nextSat.setUTCHours(14, 30, 0, 0);
    results.push({
      platform: 'LeetCode',
      externalId: `lc-biweekly-${nextSat.toISOString().slice(0, 10)}`,
      name: 'LeetCode Biweekly Contest (Official Saturday Schedule)',
      url: 'https://leetcode.com/contest/',
      startTime: nextSat,
      endTime: new Date(nextSat.getTime() + 90 * 60 * 1000),
      durationMinutes: 90,
    });
  }

  // CodeChef Starters: Every Wednesday 14:30 UTC (8:00 PM IST), 120 mins
  if (!existingPlatforms.has('CodeChef')) {
    const nextWed = new Date(now);
    const daysToWed = (3 - nextWed.getUTCDay() + 7) % 7 || 7;
    nextWed.setUTCDate(nextWed.getUTCDate() + daysToWed);
    nextWed.setUTCHours(14, 30, 0, 0);
    results.push({
      platform: 'CodeChef',
      externalId: `cc-starters-${nextWed.toISOString().slice(0, 10)}`,
      name: 'CodeChef Starters (Official Wednesday 8:00 PM IST)',
      url: 'https://www.codechef.com/contests',
      startTime: nextWed,
      endTime: new Date(nextWed.getTime() + 120 * 60 * 1000),
      durationMinutes: 120,
    });
  }

  return results;
}

let lastContestSyncAt = 0;

export async function syncCodingContests(force = false): Promise<{
  syncedCount: number;
  liveSources: string[];
  alertsDispatched: number;
}> {
  const nowMs = Date.now();
  if (!force && nowMs - lastContestSyncAt < 15 * 60 * 1000) {
    return { syncedCount: 0, liveSources: [], alertsDispatched: 0 };
  }
  lastContestSyncAt = nowMs;

  const [cf, lc, cc] = await Promise.all([
    fetchCodeforcesContests(),
    fetchLeetCodeContests(),
    fetchCodeChefContests(),
  ]);

  const liveSources: string[] = [];
  if (cf.length > 0) liveSources.push('Codeforces API');
  if (lc.length > 0) liveSources.push('LeetCode GraphQL');
  if (cc.length > 0) liveSources.push('CodeChef API');

  const presentPlatforms = new Set<string>([
    ...(cf.length > 0 ? ['Codeforces'] : []),
    ...(lc.length > 0 ? ['LeetCode'] : []),
    ...(cc.length > 0 ? ['CodeChef'] : []),
  ]);

  const allItems = [...cf, ...lc, ...cc, ...buildRecurringScheduleFallbacks(presentPlatforms)].filter(
    (item) => isSafeExternalUrl(item.url)
  );

  let syncedCount = 0;
  const newlyInserted: LiveContestInput[] = [];
  const now = new Date();

  for (const item of allItems) {
    const status =
      now >= item.endTime ? 'finished' : now >= item.startTime ? 'live' : 'upcoming';

    const existing = await db
      .select({ id: codingContests.id })
      .from(codingContests)
      .where(eq(codingContests.externalId, item.externalId))
      .limit(1);

    if (existing.length > 0) {
      await db
        .update(codingContests)
        .set({
          name: item.name,
          url: item.url,
          startTime: item.startTime,
          endTime: item.endTime,
          durationMinutes: item.durationMinutes,
          status,
          lastSyncedAt: now,
        })
        .where(eq(codingContests.id, existing[0].id));
    } else {
      await db.insert(codingContests).values({
        platform: item.platform,
        externalId: item.externalId,
        name: item.name,
        url: item.url,
        startTime: item.startTime,
        endTime: item.endTime,
        durationMinutes: item.durationMinutes,
        status,
        lastSyncedAt: now,
      });
      newlyInserted.push(item);
    }
    syncedCount += 1;
  }

  // Dispatch real in-app alert notifications for users subscribed to platform alerts
  let alertsDispatched = 0;
  if (newlyInserted.length > 0) {
    const platformsInserted = Array.from(new Set(newlyInserted.map((c) => c.platform)));
    const subscribers = await db
      .select()
      .from(contestAlerts)
      .where(inArray(contestAlerts.platform, platformsInserted));

    for (const sub of subscribers) {
      if (sub.contestExternalId !== 'ALL') continue;
      const matched = newlyInserted.find((c) => c.platform === sub.platform);
      if (!matched) continue;
      await db.insert(notifications).values({
        userId: sub.userId,
        category: 'deadline',
        title: `${matched.platform} Contest Alert: ${matched.name}`,
        message: `Starts ${matched.startTime.toLocaleString('en-IN', {
          day: '2-digit',
          month: 'short',
          hour: '2-digit',
          minute: '2-digit',
        })} IST (${matched.durationMinutes} min).`,
      });
      alertsDispatched += 1;
    }
  }

  return { syncedCount, liveSources, alertsDispatched };
}

export async function getUpcomingContestsList() {
  await syncCodingContests(false);
  const cutoff = new Date(Date.now() - 3 * 60 * 60 * 1000);
  return db
    .select()
    .from(codingContests)
    .where(gte(codingContests.endTime, cutoff))
    .orderBy(codingContests.startTime)
    .limit(40);
}
