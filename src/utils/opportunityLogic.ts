import type {
  Opportunity,
  OpportunityFilters,
  OpportunityStatus,
  StudentProfile,
} from '../types/opportunity.ts';

export const CERTIFICATION_CATEGORIES = [
  'Artificial Intelligence and Machine Learning',
  'Generative AI',
  'Data Science and Analytics',
  'Python Programming',
  'C++ and Java',
  'Web Development',
  'Full Stack Development',
  'Cloud Computing',
  'Cybersecurity',
  'Ethical Hacking',
  'Blockchain',
  'DevOps',
  'Database Management',
  'DSA and Competitive Programming',
  'Computer Networking',
] as const;

export const HACKATHON_PLATFORMS = [
  'Devfolio',
  'Unstop',
  'HackerEarth',
  'Devpost',
  'MLH',
  'Smart India Hackathon',
  'Hack2skill',
  'DoraHacks',
  'University & Company Official',
] as const;

export const EVENT_CATEGORIES = [
  'AI/ML Workshops',
  'Developer Conferences',
  'Google Developer Groups',
  'Microsoft Technical Events',
  'AWS and Cloud Workshops',
  'Cybersecurity Webinars',
  'College Technical Fests',
  'Coding Competitions',
  'Tech Meetups',
  'Open-Source Community Events',
  'Student Developer Programs',
] as const;

export const CSE_BRANCHES = [
  'CSE (Core)',
  'CSE (AI & ML)',
  'CSE (Data Science)',
  'CSE (Cybersecurity)',
  'CSE (Cloud & DevOps)',
  'CSE (IoT & Systems)',
  'IT (Information Technology)',
] as const;

export const TECHNICAL_INTERESTS = [
  'AI & Machine Learning',
  'Generative AI',
  'Python',
  'DSA & Competitive Programming',
  'Full Stack Web Dev',
  'Cloud Computing',
  'Cybersecurity',
  'DevOps & Linux',
  'Data Science',
  'Blockchain & Web3',
  'C++ / Java Systems',
  'Open Source',
] as const;

export function normalizeText(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

export function buildDedupeHash(title: string, provider: string, url: string): string {
  let hostAndPath = '';
  try {
    const parsed = new URL(url.trim());
    hostAndPath = `${parsed.hostname.replace(/^www\./, '').toLowerCase()}${parsed.pathname
      .replace(/\/+$/, '')
      .toLowerCase()}`;
  } catch {
    hostAndPath = normalizeText(url);
  }
  const normalizedTitle = normalizeText(title);
  const normalizedProvider = normalizeText(provider);
  return `${normalizedProvider}::${normalizedTitle}::${hostAndPath}`.slice(0, 240);
}

export function computeOpportunityStatus(
  deadline: string | Date | null | undefined,
  startDate?: string | Date | null | undefined,
  now: Date = new Date()
): OpportunityStatus {
  const refDate = deadline ? new Date(deadline) : startDate ? new Date(startDate) : null;
  if (!refDate || Number.isNaN(refDate.getTime())) {
    return 'open';
  }
  const diffMs = refDate.getTime() - now.getTime();
  if (diffMs < 0) {
    return 'expired';
  }
  const sevenDaysMs = 7 * 24 * 60 * 60 * 1000;
  if (diffMs <= sevenDaysMs) {
    return 'closing_soon';
  }
  return 'open';
}

/**
 * Strict integrity rule: Never treat a course as offering a free certificate
 * unless the provider explicitly confirmed certificateType === 'Free Certificate'
 * and certificateAvailable === true.
 */
export function isConfirmedFreeCertificate(opp: Pick<Opportunity, 'certificateType' | 'certificateAvailable'>): boolean {
  return opp.certificateAvailable === true && opp.certificateType === 'Free Certificate';
}

export function isFreeRegistrationFee(fee: string | null | undefined): boolean {
  if (!fee) return true;
  const cleaned = fee.trim().toLowerCase();
  return (
    cleaned === 'free' ||
    cleaned === '0' ||
    cleaned === '₹0' ||
    cleaned === '$0' ||
    cleaned.startsWith('free ')
  );
}

export function sanitizeExternalUrl(rawUrl: string | null | undefined): string {
  if (!rawUrl) return '#';
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return '#';
  } catch {
    return '#';
  }
}

export function parseDurationBucket(duration: string | null | undefined): 'short' | 'medium' | 'long' {
  if (!duration) return 'medium';
  const lower = duration.toLowerCase();
  const hourMatch = lower.match(/(\d+)\s*(h|hr|hour)/);
  if (hourMatch) {
    const hours = Number(hourMatch[1]);
    if (hours <= 10) return 'short';
    if (hours <= 35) return 'medium';
    return 'long';
  }
  const weekMatch = lower.match(/(\d+)\s*week/);
  if (weekMatch) {
    const weeks = Number(weekMatch[1]);
    if (weeks <= 2) return 'short';
    if (weeks <= 6) return 'medium';
    return 'long';
  }
  const monthMatch = lower.match(/(\d+)\s*month/);
  if (monthMatch) {
    return 'long';
  }
  if (lower.includes('day') || lower.includes('24h') || lower.includes('36h') || lower.includes('48h')) {
    return 'short';
  }
  return 'medium';
}

export interface ScoredOpportunity {
  opportunity: Opportunity;
  score: number;
  reasons: string[];
}

export function scoreOpportunityForStudent(
  opp: Opportunity,
  profile: Pick<
    StudentProfile,
    'btechYear' | 'branch' | 'skillLevel' | 'interests' | 'preferredTypes'
  >
): ScoredOpportunity {
  let score = 0;
  const reasons: string[] = [];

  if (opp.status === 'expired' || opp.status === 'closed') {
    return { opportunity: opp, score: -100, reasons: [] };
  }

  // Preferred type match
  if (profile.preferredTypes.length > 0 && profile.preferredTypes.includes(opp.type)) {
    score += 22;
    reasons.push(`Matches preferred ${opp.type}`);
  }

  // Skill level match
  if (opp.difficulty === profile.skillLevel) {
    score += 20;
    reasons.push(`${opp.difficulty} level match`);
  } else if (profile.btechYear <= 2 && opp.difficulty === 'Beginner') {
    score += 14;
    reasons.push(`Great for Year ${profile.btechYear}`);
  } else if (profile.btechYear >= 3 && opp.difficulty === 'Intermediate') {
    score += 12;
  }

  // Interest & branch keyword matching
  const haystack = normalizeText(
    [opp.title, opp.category, opp.description, ...(opp.skills || []), ...(opp.themes || [])].join(' ')
  );

  const matchedInterests: string[] = [];
  for (const interest of profile.interests) {
    const tokens = normalizeText(interest)
      .split(' ')
      .filter((t) => t.length >= 2 && t !== 'and');
    if (tokens.some((tok) => haystack.includes(tok))) {
      score += 18;
      matchedInterests.push(interest);
    }
  }
  if (matchedInterests.length > 0) {
    reasons.push(`Matches ${matchedInterests.slice(0, 2).join(' & ')}`);
  }

  const branchNorm = normalizeText(profile.branch);
  if (
    (branchNorm.includes('ai') || branchNorm.includes('ml')) &&
    (haystack.includes('ai') || haystack.includes('machine learning') || haystack.includes('python') || haystack.includes('generative'))
  ) {
    score += 16;
    if (!reasons.some((r) => r.includes('AIML'))) {
      reasons.push('Aligned with CSE AIML track');
    }
  } else if (
    branchNorm.includes('cyber') &&
    (haystack.includes('cyber') || haystack.includes('security') || haystack.includes('hacking'))
  ) {
    score += 16;
    reasons.push('Aligned with Cybersecurity track');
  } else if (
    branchNorm.includes('data') &&
    (haystack.includes('data') || haystack.includes('analytics') || haystack.includes('sql') || haystack.includes('python'))
  ) {
    score += 16;
    reasons.push('Aligned with Data Science track');
  } else if (
    branchNorm.includes('cloud') &&
    (haystack.includes('cloud') || haystack.includes('aws') || haystack.includes('devops'))
  ) {
    score += 16;
    reasons.push('Aligned with Cloud & DevOps track');
  }

  // Bonus for free certificate or closing soon
  if (isConfirmedFreeCertificate(opp)) {
    score += 8;
  }
  if (opp.status === 'closing_soon') {
    score += 6;
    reasons.push('Deadline closing soon');
  }

  return {
    opportunity: opp,
    score,
    reasons: reasons.slice(0, 2),
  };
}

export function getPersonalizedRecommendations(
  opportunities: Opportunity[],
  profile: Pick<
    StudentProfile,
    'btechYear' | 'branch' | 'skillLevel' | 'interests' | 'preferredTypes'
  >,
  limit = 6
): ScoredOpportunity[] {
  return opportunities
    .filter((o) => o.status !== 'expired' && o.status !== 'closed')
    .map((opp) => scoreOpportunityForStudent(opp, profile))
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);
}

export function filterOpportunities(
  items: Opportunity[],
  filters: OpportunityFilters,
  now: Date = new Date()
): Opportunity[] {
  const searchNorm = filters.search ? normalizeText(filters.search) : '';

  return items.filter((item) => {
    const computedStatus =
      item.status === 'closed'
        ? 'closed'
        : computeOpportunityStatus(item.deadline, item.startDate, now);

    if (!filters.includeExpired && (computedStatus === 'expired' || computedStatus === 'closed')) {
      return false;
    }

    if (filters.type && filters.type !== 'all' && item.type !== filters.type) {
      return false;
    }

    if (filters.verificationFilter && filters.verificationFilter !== 'all') {
      if (item.verificationStatus !== filters.verificationFilter) {
        return false;
      }
    }

    if (filters.category && filters.category !== 'All') {
      if (normalizeText(item.category) !== normalizeText(filters.category)) {
        return false;
      }
    }

    if (filters.difficulty && filters.difficulty !== 'All') {
      if (item.difficulty !== filters.difficulty) {
        return false;
      }
    }

    if (filters.duration && filters.duration !== 'All') {
      const bucket = parseDurationBucket(item.duration);
      if (filters.duration === 'Under 10 hrs' && bucket !== 'short') return false;
      if (filters.duration === '10–35 hrs' && bucket !== 'medium') return false;
      if (filters.duration === '35+ hrs / Multi-week' && bucket !== 'long') return false;
    }

    if (filters.freeLearningOnly && !item.isFreeLearning) {
      return false;
    }

    if (filters.freeCertificateOnly && !isConfirmedFreeCertificate(item)) {
      return false;
    }

    if (filters.mode && filters.mode !== 'All') {
      if (item.mode.toLowerCase() !== filters.mode.toLowerCase()) {
        return false;
      }
    }

    if (filters.region && filters.region !== 'All') {
      if (item.region.toLowerCase() !== filters.region.toLowerCase()) {
        return false;
      }
    }

    if (filters.freeRegistrationOnly && !isFreeRegistrationFee(item.fee)) {
      return false;
    }

    if (filters.verifiedPrizeOnly) {
      if (!item.prizePool || item.prizePool.trim() === '' || item.prizePool.toLowerCase() === 'none') {
        return false;
      }
    }

    if (filters.upcomingDeadlinesOnly) {
      if (!item.deadline) return false;
      const d = new Date(item.deadline);
      const diff = d.getTime() - now.getTime();
      if (Number.isNaN(diff) || diff < 0 || diff > 30 * 24 * 60 * 60 * 1000) {
        return false;
      }
    }

    if (searchNorm) {
      const hay = normalizeText(
        [
          item.title,
          item.provider,
          item.category,
          item.description,
          item.sourcePlatform,
          item.location || '',
          ...(item.skills || []),
          ...(item.themes || []),
        ].join(' ')
      );
      const terms = searchNorm.split(' ').filter(Boolean);
      if (!terms.every((t) => hay.includes(t))) {
        return false;
      }
    }

    return true;
  });
}

function escapeIcsText(input: string): string {
  return input
    .replace(/\\/g, '\\\\')
    .replace(/\n/g, '\\n')
    .replace(/,/g, '\\,')
    .replace(/;/g, '\\;');
}

function formatIcsUtcDate(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return (
    `${date.getUTCFullYear()}${pad(date.getUTCMonth() + 1)}${pad(date.getUTCDate())}T` +
    `${pad(date.getUTCHours())}${pad(date.getUTCMinutes())}${pad(date.getUTCSeconds())}Z`
  );
}

export function buildIcsCalendarEvent(opp: Opportunity): string {
  const targetIso = opp.deadline || opp.startDate || new Date(Date.now() + 7 * 86400000).toISOString();
  const start = new Date(targetIso);
  const validStart = Number.isNaN(start.getTime()) ? new Date() : start;
  const end = new Date(validStart.getTime() + 60 * 60 * 1000);
  const uid = `utsarang-opp-${opp.id}@utsarang.app`;
  const summary = opp.deadline
    ? `Deadline: ${opp.title} (${opp.provider})`
    : `${opp.title} (${opp.provider})`;
  const description = `${opp.description}\nOfficial Link: ${sanitizeExternalUrl(opp.registrationUrl)}`;

  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//UTSARANG//CSE Opportunity Hub//EN',
    'CALSCALE:GREGORIAN',
    'BEGIN:VEVENT',
    `UID:${uid}`,
    `DTSTAMP:${formatIcsUtcDate(new Date())}`,
    `DTSTART:${formatIcsUtcDate(validStart)}`,
    `DTEND:${formatIcsUtcDate(end)}`,
    `SUMMARY:${escapeIcsText(summary)}`,
    `DESCRIPTION:${escapeIcsText(description)}`,
    `LOCATION:${escapeIcsText(opp.location || opp.mode)}`,
    `URL:${sanitizeExternalUrl(opp.registrationUrl)}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');
}

export function formatDeadlineRelative(isoDate: string | null | undefined, now: Date = new Date()): string {
  if (!isoDate) return 'Rolling / Self-paced';
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return 'TBA';
  const diffDays = Math.ceil((date.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
  if (diffDays < 0) return 'Expired';
  if (diffDays === 0) return 'Closes today';
  if (diffDays === 1) return '1 day left';
  if (diffDays <= 14) return `${diffDays} days left`;
  return date.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}
