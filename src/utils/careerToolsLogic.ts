export type VoiceNavTarget =
  | 'home'
  | 'ai-studio'
  | 'certifications'
  | 'study-materials'
  | 'roadmaps'
  | 'quizzes'
  | 'typing'
  | 'resume'
  | 'interview-prep'
  | 'contests'
  | 'interviews'
  | 'meet'
  | 'student-perks'
  | 'hackathons'
  | 'teams'
  | 'freelance'
  | 'events'
  | 'internships'
  | 'bookmarks'
  | 'profile';

export const ALLOWED_VOICE_NAV_TARGETS: ReadonlySet<string> = new Set([
  'home',
  'ai-studio',
  'certifications',
  'study-materials',
  'roadmaps',
  'quizzes',
  'typing',
  'resume',
  'interview-prep',
  'contests',
  'interviews',
  'meet',
  'student-perks',
  'hackathons',
  'teams',
  'freelance',
  'events',
  'internships',
  'bookmarks',
  'profile',
]);

export interface VoiceCommandMatch {
  tab: VoiceNavTarget;
  spokenFeedback: string;
}

export type SiriUiAction = 'set_dark' | 'set_light' | 'toggle_theme' | 'search';

export interface SiriWorkspaceAction {
  navigateTab: VoiceNavTarget | null;
  navigationLabel: string | null;
  uiAction: SiriUiAction | null;
  actionQuery: string | null;
  spokenFeedback: string;
}

/**
 * Matches direct voice navigation commands before or alongside Gemini AI responses
 * so hands-free audio commands feel instantaneous and reliable.
 */
export function parseVoiceNavigationCommand(transcript: string): VoiceCommandMatch | null {
  const lower = transcript.trim().toLowerCase();
  if (!lower) return null;

  const isNavIntent =
    /\b(open|go to|show|navigate|launch|start|take me to|switch to|create|pull up)\b/.test(lower);
  if (!isNavIntent) return null;

  if (/\b(ai studio|utsarang studio|chatbot|app builder|mini app|build app|multi llm)\b/.test(lower)) {
    return { tab: 'ai-studio', spokenFeedback: 'Opening UTSARANG AI Studio & Multi-LLM Chatbot.' };
  }
  if (/\b(resumes?|cv|ats)\b/.test(lower)) {
    return { tab: 'resume', spokenFeedback: 'Opening the AI Resume Analyzer.' };
  }
  if (/\b(meet|video call|meetings?|rooms?|google meet|study rooms?)\b/.test(lower)) {
    return { tab: 'meet', spokenFeedback: 'Opening 1-Hour Free Study Meet.' };
  }
  if (/\b(contests?|codeforces|codechef|leetcode|coding alerts?)\b/.test(lower)) {
    return { tab: 'contests', spokenFeedback: 'Opening Coding Contests and Alerts.' };
  }
  if (/\b(aptitude|mock tests?|interview questions?|interview prep)\b/.test(lower)) {
    return { tab: 'interview-prep', spokenFeedback: 'Opening Aptitude Mock Tests and Interview Prep.' };
  }
  if (/\b(student perks?|ai perks?|server perks?|student discounts?|free credits?|github pack|cloud credits?|free servers?|paid models?|reddit)\b/.test(lower)) {
    return { tab: 'student-perks', spokenFeedback: 'Opening Student Perks, AI Discounts & Free Cloud Credits.' };
  }
  if (/\b(online interviews?|interview opportunit\w*|hiring drives?|interview drives?)\b/.test(lower)) {
    return { tab: 'interviews', spokenFeedback: 'Opening Online Interview Opportunities.' };
  }
  if (/\b(typing|code rain|boss rush|ghost racer|wpm)\b/.test(lower)) {
    return { tab: 'typing', spokenFeedback: 'Opening the CSE Typing Arena.' };
  }
  if (/\b(roadmaps?|skill paths?|career paths?)\b/.test(lower)) {
    return { tab: 'roadmaps', spokenFeedback: 'Opening CSE Skill Roadmaps.' };
  }
  if (/\b(quiz|quizzes|leaderboard)\b/.test(lower)) {
    return { tab: 'quizzes', spokenFeedback: 'Opening Practice Quizzes.' };
  }
  if (/\b(certifications?|free courses?)\b/.test(lower)) {
    return { tab: 'certifications', spokenFeedback: 'Opening Free Certifications.' };
  }
  if (/\b(study materials?|notes|books?)\b/.test(lower)) {
    return { tab: 'study-materials', spokenFeedback: 'Opening Free Study Materials.' };
  }
  if (/\b(hackathon teams?|squads?|team chat)\b/.test(lower)) {
    return { tab: 'teams', spokenFeedback: 'Opening Hackathon Teams.' };
  }
  if (/\b(hackathons?)\b/.test(lower)) {
    return { tab: 'hackathons', spokenFeedback: 'Opening Live Hackathons.' };
  }
  if (/\b(freelance|gigs?|projects?)\b/.test(lower)) {
    return { tab: 'freelance', spokenFeedback: 'Opening Freelance Work.' };
  }
  if (/\b(internships?)\b/.test(lower)) {
    return { tab: 'internships', spokenFeedback: 'Opening Internships.' };
  }
  if (/\b(events?|workshops?|webinars?)\b/.test(lower)) {
    return { tab: 'events', spokenFeedback: 'Opening Tech Events and Workshops.' };
  }
  if (/\b(bookmarks?|saved)\b/.test(lower)) {
    return { tab: 'bookmarks', spokenFeedback: 'Opening your saved bookmarks.' };
  }
  if (/\b(profile|settings)\b/.test(lower)) {
    return { tab: 'profile', spokenFeedback: 'Opening your Student Profile.' };
  }
  if (/\b(home|dashboard)\b/.test(lower)) {
    return { tab: 'home', spokenFeedback: 'Returning to the UTSARANG Dashboard.' };
  }

  return null;
}

/**
 * Parses richer Siri-style voice & text workspace actions (navigation, theme, live search).
 */
export function parseSiriWorkspaceAction(transcript: string): SiriWorkspaceAction | null {
  const trimmed = transcript.trim();
  const lower = trimmed.toLowerCase();
  if (!lower) return null;

  // Theme controls ("switch to dark mode", "turn on light theme", "toggle theme")
  if (/\b(dark mode|dark theme|night mode)\b/.test(lower) && /\b(turn on|switch|enable|activate|use|set|go)\b/.test(lower)) {
    return {
      navigateTab: null,
      navigationLabel: null,
      uiAction: 'set_dark',
      actionQuery: null,
      spokenFeedback: 'Done — switched UTSARANG to Dark Mode.',
    };
  }
  if (/\b(light mode|light theme|day mode)\b/.test(lower) && /\b(turn on|switch|enable|activate|use|set|go)\b/.test(lower)) {
    return {
      navigateTab: null,
      navigationLabel: null,
      uiAction: 'set_light',
      actionQuery: null,
      spokenFeedback: 'Done — switched UTSARANG to Light Mode.',
    };
  }
  if (/\b(toggle theme|switch theme|change theme)\b/.test(lower)) {
    return {
      navigateTab: null,
      navigationLabel: null,
      uiAction: 'toggle_theme',
      actionQuery: null,
      spokenFeedback: 'Toggled your display theme.',
    };
  }

  // Direct tab navigation
  const navMatch = parseVoiceNavigationCommand(trimmed);
  if (navMatch) {
    return {
      navigateTab: navMatch.tab,
      navigationLabel: navMatch.tab,
      uiAction: null,
      actionQuery: null,
      spokenFeedback: navMatch.spokenFeedback,
    };
  }

  // Search commands ("search opportunities for React", "find AI internships")
  const searchMatch = trimmed.match(/^(?:search|find|filter|look up)\s+(?:opportunities\s+)?(?:for\s+)?(.{2,60})$/i);
  if (searchMatch && searchMatch[1]) {
    const query = searchMatch[1].replace(/[.?!]+$/, '').trim();
    if (query.length >= 2 && !/\b(explain|what is|how to|why)\b/i.test(query)) {
      return {
        navigateTab: 'home',
        navigationLabel: 'home',
        uiAction: 'search',
        actionQuery: query,
        spokenFeedback: `Searching UTSARANG for "${query}" on your dashboard.`,
      };
    }
  }

  return null;
}

/**
 * Strips markdown symbols cleanly so SpeechSynthesis reads replies naturally like Siri.
 */
export function stripSpeechMarkdown(text: string): string {
  return text
    .replace(/```[\s\S]*?```/g, ' Code snippet shown on screen. ')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/\*([^*]+)\*/g, '$1')
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/^\s*[-*•]\s+/gm, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export interface StatelessAssistantHistoryItem {
  role: 'user' | 'assistant';
  text: string;
}

/**
 * Builds stateless Interactions API step turns (`store: false`) from bounded chat history
 * alongside the current user text or multimodal audio payload.
 */
export function buildAssistantInteractionInput(params: {
  message: string;
  history?: StatelessAssistantHistoryItem[];
  audioBase64?: string | null;
  audioMimeType?: string | null;
}): Array<
  | { type: 'user_input'; content: Array<{ type: 'text'; text: string } | { type: 'audio'; mime_type: string; data: string }> }
  | { type: 'model_output'; content: Array<{ type: 'text'; text: string }> }
> {
  const steps: Array<
    | { type: 'user_input'; content: Array<{ type: 'text'; text: string } | { type: 'audio'; mime_type: string; data: string }> }
    | { type: 'model_output'; content: Array<{ type: 'text'; text: string }> }
  > = [];

  for (const item of (params.history ?? []).slice(-8)) {
    const cleanText = String(item.text || '').trim().slice(0, 800);
    if (!cleanText) continue;
    if (item.role === 'assistant') {
      steps.push({
        type: 'model_output',
        content: [{ type: 'text', text: cleanText }],
      });
    } else {
      steps.push({
        type: 'user_input',
        content: [{ type: 'text', text: cleanText }],
      });
    }
  }

  const currentContent: Array<{ type: 'text'; text: string } | { type: 'audio'; mime_type: string; data: string }> = [];
  if (params.audioBase64 && params.audioMimeType) {
    currentContent.push({
      type: 'audio',
      mime_type: params.audioMimeType,
      data: params.audioBase64,
    });
  }
  const cleanPrompt = params.message.trim().slice(0, 1600) ||
    (params.audioBase64 ? 'Please listen to the user audio and respond helpfully like Siri and Gemini.' : '');
  if (cleanPrompt) {
    currentContent.push({ type: 'text', text: cleanPrompt });
  }

  steps.push({
    type: 'user_input',
    content: currentContent,
  });

  return steps;
}

/**
 * Computes exact remaining seconds & active status for a 1-hour free Meet room.
 */
export const MEET_DURATION_MS = 60 * 60 * 1000; // 60 minutes exact

export function computeMeetRoomRemaining(
  expiresAtIso: string | Date,
  isEnded: boolean,
  nowMs: number = Date.now()
): {
  isExpired: boolean;
  remainingSeconds: number;
  formattedCountdown: string;
} {
  if (isEnded) {
    return { isExpired: true, remainingSeconds: 0, formattedCountdown: '00:00' };
  }
  const expMs = typeof expiresAtIso === 'string' ? new Date(expiresAtIso).getTime() : expiresAtIso.getTime();
  if (Number.isNaN(expMs)) {
    return { isExpired: true, remainingSeconds: 0, formattedCountdown: '00:00' };
  }
  const remainingSeconds = Math.max(0, Math.floor((expMs - nowMs) / 1000));
  const mins = Math.floor(remainingSeconds / 60);
  const secs = remainingSeconds % 60;
  const formattedCountdown = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  return {
    isExpired: remainingSeconds <= 0,
    remainingSeconds,
    formattedCountdown,
  };
}

/**
 * Computes deterministic contest status and human countdown text.
 */
export function formatContestCountdown(
  startTimeIso: string,
  endTimeIso: string,
  nowMs: number = Date.now()
): { status: 'upcoming' | 'live' | 'finished'; label: string } {
  const start = new Date(startTimeIso).getTime();
  const end = new Date(endTimeIso).getTime();
  if (Number.isNaN(start) || Number.isNaN(end)) {
    return { status: 'upcoming', label: 'Scheduled' };
  }
  if (nowMs >= end) {
    return { status: 'finished', label: 'Ended' };
  }
  if (nowMs >= start && nowMs < end) {
    const minsLeft = Math.max(1, Math.round((end - nowMs) / 60000));
    return { status: 'live', label: `Live · ${minsLeft}m left` };
  }
  const diffMins = Math.max(1, Math.round((start - nowMs) / 60000));
  if (diffMins < 60) {
    return { status: 'upcoming', label: `Starts in ${diffMins}m` };
  }
  const diffHours = Math.floor(diffMins / 60);
  const remMins = diffMins % 60;
  if (diffHours < 48) {
    return { status: 'upcoming', label: `Starts in ${diffHours}h ${remMins}m` };
  }
  const diffDays = Math.floor(diffHours / 24);
  return { status: 'upcoming', label: `Starts in ${diffDays}d` };
}

/**
 * Generates an RFC 5545 .ics calendar file for a coding contest with a built-in VALARM alert.
 */
export function buildContestAlertIcs(contest: {
  name: string;
  platform: string;
  url: string;
  startTime: string;
  endTime: string;
  remindMinutesBefore?: number;
}): string {
  const fmt = (iso: string) =>
    new Date(iso)
      .toISOString()
      .replace(/[-:]/g, '')
      .replace(/\.\d{3}Z$/, 'Z');
  const startStr = fmt(contest.startTime);
  const endStr = fmt(contest.endTime);
  const remind = Math.min(180, Math.max(5, contest.remindMinutesBefore ?? 30));
  const cleanTitle = `${contest.platform}: ${contest.name}`.replace(/[\r\n,;]/g, ' ').slice(0, 120);

  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//UTSARANG//Coding Contest Alerts//EN',
    'BEGIN:VEVENT',
    `DTSTART:${startStr}`,
    `DTEND:${endStr}`,
    `SUMMARY:${cleanTitle}`,
    `DESCRIPTION:Register and compete at ${contest.url}`,
    `URL:${contest.url}`,
    'BEGIN:VALARM',
    `TRIGGER:-PT${remind}M`,
    'ACTION:DISPLAY',
    `DESCRIPTION:${cleanTitle} starts in ${remind} minutes!`,
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');
}

export const MAX_RESUME_TEXT_BYTES = 2 * 1024 * 1024;
export const MAX_RESUME_PDF_BYTES = 5 * 1024 * 1024;

export function sanitizeResumeText(raw: string): string {
  return raw
    .replace(/\u0000/g, '')
    .replace(/[\x01-\x08\x0B\x0C\x0E-\x1F\x7F]/g, ' ')
    .replace(/\r\n/g, '\n')
    .trim()
    .slice(0, 35000);
}

export function detectResumeFileKind(
  fileName: string,
  mimeType = ''
): 'pdf' | 'text' | 'unsupported' {
  const lowerName = fileName.trim().toLowerCase();
  const lowerMime = mimeType.trim().toLowerCase();
  if (lowerMime === 'application/pdf' || lowerName.endsWith('.pdf')) {
    return 'pdf';
  }
  const textExts = ['.txt', '.md', '.tex', '.rtf', '.json'];
  if (lowerMime.startsWith('text/') || textExts.some((ext) => lowerName.endsWith(ext))) {
    return 'text';
  }
  return 'unsupported';
}

export function extractBase64FromDataUrl(dataUrl: string): string {
  const trimmed = dataUrl.trim();
  const commaIdx = trimmed.indexOf(',');
  if (trimmed.startsWith('data:') && commaIdx !== -1) {
    return trimmed.slice(commaIdx + 1).replace(/\s+/g, '');
  }
  return trimmed.replace(/\s+/g, '');
}

export function isValidPdfBase64(base64: string): boolean {
  const clean = base64.replace(/\s+/g, '');
  if (clean.length < 40) return false;
  try {
    // Check base64 prefix of "%PDF-" ("JVBERi0") or decode first 8 bytes safely in browser & Node
    if (clean.startsWith('JVBERi0')) return true;
    const sample = clean.slice(0, 16);
    const decoded =
      typeof atob === 'function'
        ? atob(sample)
        : Buffer.from(sample, 'base64').toString('latin1');
    return decoded.startsWith('%PDF-');
  } catch {
    return false;
  }
}

export function estimateBase64ByteLength(base64: string): number {
  const clean = base64.replace(/\s+/g, '');
  if (!clean) return 0;
  const padding = clean.endsWith('==') ? 2 : clean.endsWith('=') ? 1 : 0;
  return Math.max(0, Math.floor((clean.length * 3) / 4) - padding);
}

export function formatFileSizeKb(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 KB';
  if (bytes >= 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

