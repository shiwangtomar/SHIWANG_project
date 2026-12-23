export type TypingGameMode = 'speed-sprint' | 'code-rain' | 'boss-rush' | 'ghost-racer';

export type TypingThemeKey = 'dsa' | 'code' | 'systems' | 'ai-cyber';

export interface TypingPromptPack {
  key: TypingThemeKey;
  label: string;
  subtitle: string;
  passages: string[];
}

export interface BossStage {
  id: string;
  name: string;
  title: string;
  maxHp: number;
  attackIntervalMs: number;
  attackDamage: number;
  accent: 'rose' | 'violet' | 'amber';
  prompts: string[];
}

export interface GhostRival {
  id: string;
  name: string;
  role: string;
  targetWpm: number;
  accent: string;
}

export interface TypingMetrics {
  grossWpm: number;
  netWpm: number;
  accuracyPercent: number;
  correctChars: number;
  incorrectChars: number;
}

export const TYPING_MODES: Array<{
  id: TypingGameMode;
  name: string;
  shortDesc: string;
  badgeText: string;
  accent: 'indigo' | 'emerald' | 'rose' | 'amber';
}> = [
  {
    id: 'speed-sprint',
    name: 'Speed Sprint',
    shortDesc: 'Timed WPM test across DSA, real code syntax, systems, and AI passages.',
    badgeText: '30s / 60s · Precision',
    accent: 'indigo',
  },
  {
    id: 'code-rain',
    name: 'Code Rain Defense',
    shortDesc: 'Blast falling CS packets before they breach your production server shield.',
    badgeText: 'Arcade · Waves & Combos',
    accent: 'emerald',
  },
  {
    id: 'boss-rush',
    name: 'Syntax Boss Rush',
    shortDesc: 'Type real code & CLI spells to deal critical hits and defeat 3 CSE bosses.',
    badgeText: '3 Stages · RPG Battle',
    accent: 'rose',
  },
  {
    id: 'ghost-racer',
    name: 'Ghost Racer Duel',
    shortDesc: 'Race head-to-head on a live track against a Junior, Senior, or ICPC Ghost.',
    badgeText: 'Live Track · Rival WPM',
    accent: 'amber',
  },
];

export const TYPING_THEME_PACKS: TypingPromptPack[] = [
  {
    key: 'dsa',
    label: 'DSA & Algorithms',
    subtitle: 'Graphs, DP, heaps & interview concepts',
    passages: [
      'Binary search reduces a sorted search space by half on every iteration, achieving logarithmic time complexity while keeping auxiliary memory constant.',
      'Dijkstra finds shortest paths in weighted graphs with non-negative edges by greedily relaxing the closest unsettled vertex from a min-priority queue.',
      'Dynamic programming avoids exponential recomputation by caching overlapping subproblem results in a memoization table or bottom-up transition array.',
      'A monotonic stack resolves next greater element queries in linear time because every index is pushed once and popped at most once during the scan.',
    ],
  },
  {
    key: 'code',
    label: 'Python & TS Code',
    subtitle: 'Real syntax, brackets & symbols',
    passages: [
      'const mergeSort = (arr: number[]): number[] => arr.length <= 1 ? arr : merge(mergeSort(arr.slice(0, arr.length >> 1)), mergeSort(arr.slice(arr.length >> 1)));',
      'def lru_cache_get(cache: dict, key: str) -> int: return cache.move_to_end(key) or cache[key] if key in cache else -1',
      'async function fetchWithRetry(url: string, retries = 3): Promise<Response> { for (let i = 0; i < retries; i++) { const res = await fetch(url); if (res.ok) return res; } throw new Error("failed"); }',
      'SELECT u.display_name, MAX(t.wpm) AS best_wpm FROM typing_sessions t JOIN users u ON u.id = t.user_id GROUP BY u.id ORDER BY best_wpm DESC LIMIT 10;',
    ],
  },
  {
    key: 'systems',
    label: 'OS, DBMS & Cloud',
    subtitle: 'Kernel, transactions & containers',
    passages: [
      'PostgreSQL achieves high concurrency through multi-version concurrency control so readers never block writers and writers never block readers.',
      'Container images bundle application binaries with immutable filesystem layers so deployments behave identically across laptop, staging, and cloud clusters.',
      'A translation lookaside buffer caches recent virtual-to-physical page mappings in fast associative silicon to avoid extra memory walks on every load.',
      'Consistent hashing distributes keys across a ring of cache shards so adding or removing a node only remaps a small fraction of total keys.',
    ],
  },
  {
    key: 'ai-cyber',
    label: 'AI, GenAI & Security',
    subtitle: 'Transformers, RAG & AppSec',
    passages: [
      'Self-attention computes pairwise token affinity scores across an entire sequence in parallel, allowing transformer models to capture long-range context.',
      'Retrieval-augmented generation grounds language model responses in verified vector database chunks to cut hallucinations and cite live documentation.',
      'Parameterized SQL queries separate command structure from untrusted input values, eliminating injection attacks even when payloads contain quotes.',
      'Zero-trust network architectures authenticate and authorize every service request with short-lived cryptographic tokens rather than trusting internal subnets.',
    ],
  },
];

export const CODE_RAIN_WORDS: {
  tier1: string[];
  tier2: string[];
  tier3: string[];
  healWords: string[];
  bossWords: string[];
} = {
  tier1: [
    'git', 'sql', 'api', 'ram', 'cpu', 'dns', 'tcp', 'udp', 'jwt', 'dom',
    'dfs', 'bfs', 'bst', 'avl', 'dag', 'ssh', 'tls', 'orm', 'cli', 'ide',
    'map', 'set', 'bit', 'hex', 'bin', 'log', 'npm', 'pip', 'vim', 'nix',
  ],
  tier2: [
    'async', 'await', 'mutex', 'stack', 'queue', 'graph', 'cache', 'index',
    'proxy', 'redis', 'linux', 'react', 'query', 'token', 'shard', 'route',
    'merge', 'pivot', 'regex', 'tuple', 'class', 'yield', 'parse', 'fetch',
    'docker', 'kernel', 'thread', 'socket', 'vector', 'cipher', 'commit', 'deploy',
  ],
  tier3: [
    'dijkstra', 'postgres', 'quicksort', 'backprop', 'deadlock', 'pipeline',
    'firewall', 'compiler', 'protocol', 'endpoint', 'callback', 'snapshot',
    'checksum', 'balanced', 'gradient', 'protobuf', 'monolith', 'rebalance',
  ],
  healWords: ['patch', 'hotfix', 'backup', 'shield', 'reboot', 'verify'],
  bossWords: [
    'dynamic-programming',
    'distributed-consensus',
    'garbage-collector',
    'consistent-hashing',
    'parameterized-query',
  ],
};

export const BOSS_RUSH_STAGES: BossStage[] = [
  {
    id: 'nullpointer-hydra',
    name: 'NullPointer Hydra',
    title: 'Stage 1 · Runtime Guardian',
    maxHp: 110,
    attackIntervalMs: 7200,
    attackDamage: 12,
    accent: 'amber',
    prompts: [
      'if (user?.profile) return user.profile.id;',
      'const safe = items ?? [];',
      'try { JSON.parse(payload); } catch {}',
      'assert(node !== null && node.val >= 0);',
      'return list.filter(Boolean).map(String);',
    ],
  },
  {
    id: 'deadlock-leviathan',
    name: 'Deadlock Leviathan',
    title: 'Stage 2 · Concurrency Titan',
    maxHp: 150,
    attackIntervalMs: 6400,
    attackDamage: 16,
    accent: 'violet',
    prompts: [
      'SELECT * FROM teams WHERE id = $1 FOR UPDATE;',
      'await Promise.allSettled(workers.map(run));',
      'mutex.lock(); defer mutex.unlock();',
      'BEGIN TRANSACTION ISOLATION LEVEL SERIALIZABLE;',
      'const [ok, err] = await acquireLease(key, 5000);',
    ],
  },
  {
    id: 'exponential-dragon',
    name: 'O(2^n) Dragon',
    title: 'Final Boss · Complexity Overlord',
    maxHp: 190,
    attackIntervalMs: 5800,
    attackDamage: 20,
    accent: 'rose',
    prompts: [
      'dp[i][w] = Math.max(dp[i - 1][w], val[i] + dp[i - 1][w - wt[i]]);',
      'while (lo < hi) { const mid = (lo + hi) >> 1; }',
      'pq.push([dist[v], v]); // O((V + E) log V)',
      'memo.set(state, best); return best;',
      'for (const edge of adj[u]) relax(u, edge);',
    ],
  },
];

export const GHOST_RIVALS: GhostRival[] = [
  {
    id: 'junior-dev',
    name: 'Junior Dev Bot',
    role: '2nd Year Challenger',
    targetWpm: 38,
    accent: 'emerald',
  },
  {
    id: 'senior-swe',
    name: 'Senior SWE Ghost',
    role: 'Product Engineer Pace',
    targetWpm: 62,
    accent: 'indigo',
  },
  {
    id: 'icpc-grandmaster',
    name: 'ICPC Grandmaster',
    role: 'World Finalist Speed',
    targetWpm: 88,
    accent: 'rose',
  },
];

export const VALID_TYPING_MODES: ReadonlySet<string> = new Set([
  'speed-sprint',
  'code-rain',
  'boss-rush',
  'ghost-racer',
]);

export function isValidTypingMode(mode: string): mode is TypingGameMode {
  return VALID_TYPING_MODES.has(mode);
}

/**
 * Computes standard typing WPM (5 chars = 1 word), net WPM, and accuracy %.
 */
export function computeTypingMetrics(
  correctChars: number,
  incorrectChars: number,
  elapsedMs: number
): TypingMetrics {
  const safeCorrect = Math.max(0, Math.floor(correctChars));
  const safeIncorrect = Math.max(0, Math.floor(incorrectChars));
  const totalTyped = safeCorrect + safeIncorrect;
  const minutes = Math.max(elapsedMs / 60000, 1 / 60); // floor at 1 second to prevent Infinity spikes

  const grossWpm = Math.round(totalTyped / 5 / minutes);
  const netWpm = Math.max(0, Math.round(safeCorrect / 5 / minutes));
  const accuracyPercent =
    totalTyped === 0 ? 100 : Math.min(100, Math.max(0, Math.round((safeCorrect / totalTyped) * 100)));

  return {
    grossWpm: Math.min(240, grossWpm),
    netWpm: Math.min(240, netWpm),
    accuracyPercent,
    correctChars: safeCorrect,
    incorrectChars: safeIncorrect,
  };
}

/**
 * Computes combo-scaled attack damage in Syntax Boss Rush.
 */
export function computeBossDamage(params: {
  promptLength: number;
  accuracyPercent: number;
  comboStreak: number;
  wpm: number;
}): { damage: number; isCritical: boolean } {
  const base = Math.max(18, Math.round(params.promptLength * 0.72));
  const speedBonus = Math.min(18, Math.round(Math.max(0, params.wpm - 30) * 0.25));
  const comboMultiplier = 1 + Math.min(0.6, Math.max(0, params.comboStreak - 1) * 0.15);
  const isCritical = params.accuracyPercent >= 96 && params.comboStreak >= 2;
  const critMultiplier = isCritical ? 1.35 : params.accuracyPercent >= 85 ? 1.0 : 0.75;
  const damage = Math.max(10, Math.round((base + speedBonus) * comboMultiplier * critMultiplier));
  return { damage, isCritical };
}

/**
 * Evaluates Ghost Racer progress percentage (0..100) for a given elapsed time & target WPM.
 */
export function evaluateGhostProgress(
  targetWpm: number,
  elapsedMs: number,
  totalPassageChars: number
): number {
  if (totalPassageChars <= 0 || elapsedMs <= 0 || targetWpm <= 0) return 0;
  const charsPerSecond = (targetWpm * 5) / 60;
  const ghostChars = charsPerSecond * (elapsedMs / 1000);
  return Math.min(100, Math.max(0, Math.round((ghostChars / totalPassageChars) * 1000) / 10));
}

/**
 * Authoritative server-side XP formula for a typing game session.
 * Prevents clients from self-reporting arbitrary XP values.
 */
export function calculateTypingXp(params: {
  mode: TypingGameMode;
  wpm: number;
  accuracyPercent: number;
  wordsTyped: number;
  maxCombo: number;
  outcome: 'completed' | 'victory' | 'defeated';
}): number {
  const clampedWpm = Math.min(240, Math.max(0, Math.round(params.wpm)));
  const clampedAcc = Math.min(100, Math.max(0, Math.round(params.accuracyPercent)));
  const clampedWords = Math.min(500, Math.max(0, Math.round(params.wordsTyped)));
  const clampedCombo = Math.min(200, Math.max(0, Math.round(params.maxCombo)));

  if (clampedWords < 3 && clampedWpm < 5) return 0;

  const baseFromSpeed = Math.round(clampedWpm * 0.65);
  const accuracyFactor = clampedAcc >= 95 ? 1.25 : clampedAcc >= 85 ? 1.0 : 0.7;
  const comboBonus = Math.min(35, Math.round(clampedCombo * 0.75));
  const modeBonus =
    params.mode === 'boss-rush' && params.outcome === 'victory'
      ? 45
      : params.mode === 'ghost-racer' && params.outcome === 'victory'
        ? 35
        : params.mode === 'code-rain'
          ? Math.min(40, Math.round(clampedWords * 1.1))
          : 15;

  const rawXp = Math.round((baseFromSpeed + comboBonus) * accuracyFactor) + modeBonus;
  return Math.min(180, Math.max(10, rawXp));
}

export function pickCodeRainWord(wave: number, usedWords: Set<string>, forceType?: 'heal' | 'boss'): {
  text: string;
  kind: 'normal' | 'heal' | 'boss';
} {
  if (forceType === 'heal') {
    const candidates = CODE_RAIN_WORDS.healWords.filter((w) => !usedWords.has(w));
    const pool = candidates.length > 0 ? candidates : CODE_RAIN_WORDS.healWords;
    return { text: pool[Math.floor(Math.random() * pool.length)], kind: 'heal' };
  }
  if (forceType === 'boss') {
    const candidates = CODE_RAIN_WORDS.bossWords.filter((w) => !usedWords.has(w));
    const pool = candidates.length > 0 ? candidates : CODE_RAIN_WORDS.bossWords;
    return { text: pool[Math.floor(Math.random() * pool.length)], kind: 'boss' };
  }

  const poolSource =
    wave <= 1
      ? CODE_RAIN_WORDS.tier1
      : wave === 2
        ? [...CODE_RAIN_WORDS.tier1, ...CODE_RAIN_WORDS.tier2]
        : wave === 3
          ? CODE_RAIN_WORDS.tier2
          : [...CODE_RAIN_WORDS.tier2, ...CODE_RAIN_WORDS.tier3];

  const available = poolSource.filter((w) => !usedWords.has(w));
  const finalPool = available.length > 0 ? available : poolSource;
  return {
    text: finalPool[Math.floor(Math.random() * finalPool.length)],
    kind: 'normal',
  };
}
