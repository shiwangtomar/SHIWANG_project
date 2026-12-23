import { desc } from 'drizzle-orm';
import { db } from '../db/index.ts';
import { redditPerkThreads } from '../db/schema.ts';
import {
  buildRedditSearchQuery,
  FALLBACK_REDDIT_PERK_THREADS,
  sanitizeRedditPermalink,
  type RedditPerkThreadItem,
} from '../utils/studentPerksData.ts';

interface RedditChildPost {
  data?: {
    id?: string;
    subreddit_name_prefixed?: string;
    subreddit?: string;
    title?: string;
    selftext?: string;
    permalink?: string;
    ups?: number;
    num_comments?: number;
    over_18?: boolean;
  };
}

interface RedditListingResponse {
  data?: {
    children?: RedditChildPost[];
  };
}

const TARGET_REDDIT_SEARCHES: Array<{ query: string; topicTag: string }> = [
  {
    query: 'subreddit:Btechtards OR subreddit:developersIndia github student pack free credits',
    topicTag: 'GitHub Pack & India Tips',
  },
  {
    query: 'subreddit:LocalLLaMA OR subreddit:developersIndia free API AI models student credits',
    topicTag: 'Free AI Models',
  },
  {
    query: 'subreddit:selfhosted OR subreddit:webdev oracle cloud always free OR azure students',
    topicTag: 'Free Cloud Servers',
  },
];

async function fetchRedditSearchJson(query: string, limit = 8): Promise<RedditChildPost[]> {
  const url = `https://www.reddit.com/search.json?q=${encodeURIComponent(query)}&sort=top&t=year&limit=${limit}&raw_json=1`;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 7000);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: {
        'User-Agent': 'UTSARANG-StudentHub/1.0 (+https://utsarang.app)',
        Accept: 'application/json',
      },
    });
    if (!res.ok) return [];
    const payload = (await res.json()) as RedditListingResponse;
    return Array.isArray(payload?.data?.children) ? payload.data.children : [];
  } catch {
    return [];
  } finally {
    clearTimeout(timeout);
  }
}

function mapRedditPost(child: RedditChildPost, topicTag: string): RedditPerkThreadItem | null {
  const d = child?.data;
  if (!d || !d.id || !d.title || d.over_18) return null;
  const title = String(d.title).replace(/\s+/g, ' ').trim().slice(0, 220);
  if (title.length < 12) return null;
  const rawBody = String(d.selftext || '')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();
  const excerpt = rawBody
    ? rawBody.slice(0, 260) + (rawBody.length > 260 ? '…' : '')
    : 'Community discussion with student discount & free setup tips on Reddit.';
  const subreddit = d.subreddit_name_prefixed
    ? String(d.subreddit_name_prefixed).slice(0, 48)
    : `r/${String(d.subreddit || 'Btechtards').slice(0, 44)}`;
  return {
    redditId: `t3_${String(d.id).slice(0, 40)}`,
    subreddit,
    title,
    excerpt,
    permalink: sanitizeRedditPermalink(String(d.permalink || '')),
    upvotes: Math.max(0, Math.round(Number(d.ups) || 0)),
    commentCount: Math.max(0, Math.round(Number(d.num_comments) || 0)),
    topicTag,
  };
}

/**
 * Fetches live Reddit threads about student AI discounts, free cloud servers, and setup guides.
 * Upserts into PostgreSQL so students always have fresh Reddit knowledge even if Reddit rate-limits later.
 */
export async function syncRedditStudentPerkThreads(): Promise<{
  syncedCount: number;
  liveRedditFetched: boolean;
  threads: RedditPerkThreadItem[];
}> {
  const discovered: RedditPerkThreadItem[] = [];
  const seen = new Set<string>();

  for (const cfg of TARGET_REDDIT_SEARCHES) {
    const posts = await fetchRedditSearchJson(cfg.query, 6);
    for (const post of posts) {
      const mapped = mapRedditPost(post, cfg.topicTag);
      if (mapped && !seen.has(mapped.redditId)) {
        seen.add(mapped.redditId);
        discovered.push(mapped);
      }
    }
  }

  const liveRedditFetched = discovered.length > 0;
  const rowsToPersist = liveRedditFetched ? discovered.slice(0, 18) : FALLBACK_REDDIT_PERK_THREADS;

  const now = new Date();
  for (const item of rowsToPersist) {
    await db
      .insert(redditPerkThreads)
      .values({
        redditId: item.redditId,
        subreddit: item.subreddit,
        title: item.title,
        excerpt: item.excerpt,
        permalink: item.permalink,
        upvotes: item.upvotes,
        commentCount: item.commentCount,
        topicTag: item.topicTag,
        fetchedAt: now,
      })
      .onConflictDoUpdate({
        target: redditPerkThreads.redditId,
        set: {
          title: item.title,
          excerpt: item.excerpt,
          upvotes: item.upvotes,
          commentCount: item.commentCount,
          topicTag: item.topicTag,
          fetchedAt: now,
        },
      });
  }

  const stored = await getStoredRedditPerkThreads();
  return {
    syncedCount: rowsToPersist.length,
    liveRedditFetched,
    threads: stored,
  };
}

export async function getStoredRedditPerkThreads(): Promise<RedditPerkThreadItem[]> {
  const rows = await db
    .select()
    .from(redditPerkThreads)
    .orderBy(desc(redditPerkThreads.upvotes), desc(redditPerkThreads.fetchedAt))
    .limit(18);

  if (rows.length === 0) {
    return FALLBACK_REDDIT_PERK_THREADS;
  }

  return rows.map((r) => ({
    redditId: r.redditId,
    subreddit: r.subreddit,
    title: r.title,
    excerpt: r.excerpt,
    permalink: sanitizeRedditPermalink(r.permalink),
    upvotes: r.upvotes,
    commentCount: r.commentCount,
    topicTag: r.topicTag,
    fetchedAt: r.fetchedAt.toISOString(),
  }));
}

/**
 * Live Reddit lookup for a specific tool, AI model, or cloud server requested by a student.
 * Used as the primary community fallback when official discount details are unclear or missing.
 */
export async function searchLiveRedditForTool(topic: string): Promise<RedditPerkThreadItem[]> {
  const query = buildRedditSearchQuery(topic);
  const posts = await fetchRedditSearchJson(query, 8);
  const results: RedditPerkThreadItem[] = [];
  const seen = new Set<string>();

  for (const post of posts) {
    const mapped = mapRedditPost(post, 'Reddit Search');
    if (mapped && !seen.has(mapped.redditId)) {
      seen.add(mapped.redditId);
      results.push(mapped);
    }
  }

  if (results.length === 0) {
    // Try broader Reddit search restricted to student/dev subreddits
    const broader = await fetchRedditSearchJson(
      `(${topic.replace(/[^a-zA-Z0-9\s.+_-]/g, ' ').trim().slice(0, 50)}) (student OR free OR credit)`,
      6
    );
    for (const post of broader) {
      const mapped = mapRedditPost(post, 'Reddit Search');
      if (mapped && !seen.has(mapped.redditId)) {
        seen.add(mapped.redditId);
        results.push(mapped);
      }
    }
  }

  if (results.length === 0) {
    const tokens = topic
      .toLowerCase()
      .split(/[^a-z0-9+.#]+/)
      .filter((t) => t.length >= 2);
    const cached = await getStoredRedditPerkThreads();
    const matched = cached.filter((t) => {
      const hay = `${t.title} ${t.excerpt} ${t.topicTag}`.toLowerCase();
      return tokens.some((tok) => hay.includes(tok));
    });
    const fallbackMatches = matched.length > 0 ? matched.slice(0, 3) : FALLBACK_REDDIT_PERK_THREADS.slice(0, 2);
    for (const item of fallbackMatches) {
      results.push(item);
    }
    const cleanTopic = topic.replace(/[^a-zA-Z0-9\s.+_-]/g, ' ').trim().slice(0, 60);
    results.unshift({
      redditId: `search_${cleanTopic.toLowerCase().replace(/\s+/g, '_').slice(0, 32)}`,
      subreddit: 'r/Btechtards · r/developersIndia',
      title: `Live Reddit search: "${cleanTopic}" student discount & free credits`,
      excerpt:
        'Open live community threads across r/Btechtards, r/developersIndia, r/GithubStudentPack, and r/LocalLLaMA for up-to-date student verification tips.',
      permalink: `https://www.reddit.com/search/?q=${encodeURIComponent(`${cleanTopic} student discount OR free credits`)}&sort=top&t=year`,
      upvotes: 0,
      commentCount: 0,
      topicTag: 'Reddit Direct Search',
    });
  }

  return results.slice(0, 5);
}
