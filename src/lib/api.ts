import { authFetch, getActiveBearerToken, setSessionToken } from './firebase.ts';
import type {
  AdminStudentRecord,
  AdminStudentsSummary,
  BookmarkRecord,
  CategoryItem,
  CodingContestItem,
  ContestAlertItem,
  DiscoveryJob,
  FreelanceGig,
  HackathonTeam,
  LeaderboardEntry,
  MeetMessage,
  MeetParticipant,
  MeetRoomInfo,
  MeetSignal,
  NotificationItem,
  Opportunity,
  QuizAttemptRecord,
  ResumeAnalysisRecord,
  RoadmapProgressRecord,
  StudentProfile,
  StudioAppRecord,
  StudyMaterial,
  TeamChatMessage,
  TokenTransactionRecord,
  TrackingStatus,
  TypingLeaderboardEntry,
  TypingSessionRecord,
} from '../types/opportunity.ts';
import type {
  LlmModelSpec,
  LlmProviderId,
  ProviderConsoleLink,
  StudioBuildCategory,
} from '../utils/aiStudioLogic.ts';
import type { QuizGradeReport } from '../utils/learningHubData.ts';
import type { AptitudeGradeReport } from '../utils/interviewPrepData.ts';

export interface DiscoveryStatusPayload {
  latest: DiscoveryJob | null;
  lastSuccessful: DiscoveryJob | null;
  isStale: boolean;
  scheduleDescription: string;
  recentJobs: DiscoveryJob[];
}

export interface AdminOverviewPayload {
  analytics: {
    totalOpportunities: number;
    verifiedCount: number;
    pendingReviewCount: number;
    demoCount: number;
    expiredCount: number;
    brokenLinksCount: number;
    duplicateGroupsCount: number;
    totalUsers: number;
    totalBookmarks: number;
    totalClicks: number;
    byType: {
      certification: number;
      hackathon: number;
      event: number;
      internship: number;
      interview?: number;
    };
  };
  opportunities: Opportunity[];
  duplicateGroups: Opportunity[][];
  jobs: DiscoveryJob[];
  categories: CategoryItem[];
}

async function parseJson<T>(res: Response): Promise<T> {
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg =
      typeof (data as { error?: unknown }).error === 'string'
        ? (data as { error: string }).error
        : `Request failed (${res.status})`;
    throw new Error(msg);
  }
  return data as T;
}

export async function fetchOpportunities(): Promise<{
  opportunities: Opportunity[];
  discoveryStatus: DiscoveryStatusPayload;
}> {
  const res = await fetch('/api/opportunities');
  return parseJson(res);
}

export async function fetchCategories(): Promise<{ categories: CategoryItem[] }> {
  const res = await fetch('/api/categories');
  return parseJson(res);
}

export async function recordOpportunityClick(id: number): Promise<void> {
  try {
    await fetch(`/api/opportunities/${id}/click`, { method: 'POST' });
  } catch {
    // Best-effort analytics increment
  }
}

export async function fetchNotifications(): Promise<{ notifications: NotificationItem[] }> {
  const token = await getActiveBearerToken();
  const res = token
    ? await authFetch('/api/notifications')
    : await fetch('/api/notifications');
  return parseJson(res);
}

export async function markNotificationRead(id: number): Promise<void> {
  const token = await getActiveBearerToken();
  if (!token) return;
  const res = await authFetch(`/api/notifications/${id}/read`, { method: 'PATCH' });
  await parseJson(res);
}

export async function signUpStudent(payload: {
  displayName: string;
  email: string;
  password: string;
  phone: string;
  college: string;
  rollNumber: string;
  city: string;
  btechYear: number;
  semester: number;
  graduationYear?: number;
  branch: string;
  skillLevel: string;
  githubUrl?: string;
}): Promise<{ token: string; profile: StudentProfile; signupBonusAwarded?: number }> {
  const res = await fetch('/api/auth/signup', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await parseJson<{
    token: string;
    profile: StudentProfile;
    signupBonusAwarded?: number;
  }>(res);
  setSessionToken(data.token);
  return data;
}

export async function loginStudent(payload: {
  email: string;
  password: string;
}): Promise<{ token: string; profile: StudentProfile }> {
  const res = await fetch('/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await parseJson<{ token: string; profile: StudentProfile }>(res);
  setSessionToken(data.token);
  return data;
}

export async function fetchStudyMaterials(): Promise<{ materials: StudyMaterial[] }> {
  const token = await getActiveBearerToken();
  const res = token
    ? await authFetch('/api/study-materials')
    : await fetch('/api/study-materials');
  return parseJson(res);
}

export async function rateStudyMaterial(
  materialId: number,
  stars: number
): Promise<{ material: StudyMaterial }> {
  const res = await authFetch(`/api/study-materials/${materialId}/rate`, {
    method: 'POST',
    body: JSON.stringify({ stars }),
  });
  return parseJson(res);
}

export async function fetchProfile(): Promise<{ profile: StudentProfile }> {
  const res = await authFetch('/api/profile');
  return parseJson(res);
}

export async function saveProfile(profile: Partial<StudentProfile>): Promise<{ profile: StudentProfile }> {
  const res = await authFetch('/api/profile', {
    method: 'PUT',
    body: JSON.stringify(profile),
  });
  return parseJson(res);
}

export async function fetchBookmarks(): Promise<{ bookmarks: BookmarkRecord[] }> {
  const res = await authFetch('/api/bookmarks');
  return parseJson(res);
}

export async function upsertBookmark(
  opportunityId: number,
  trackingStatus: TrackingStatus = 'saved',
  notes = ''
): Promise<{ bookmark: BookmarkRecord }> {
  const res = await authFetch('/api/bookmarks', {
    method: 'POST',
    body: JSON.stringify({ opportunityId, trackingStatus, notes }),
  });
  return parseJson(res);
}

export async function updateBookmarkStatus(
  opportunityId: number,
  trackingStatus: TrackingStatus,
  notes?: string
): Promise<{ bookmark: BookmarkRecord }> {
  const res = await authFetch(`/api/bookmarks/${opportunityId}`, {
    method: 'PATCH',
    body: JSON.stringify({ trackingStatus, ...(notes !== undefined ? { notes } : {}) }),
  });
  return parseJson(res);
}

export async function removeBookmark(opportunityId: number): Promise<void> {
  const res = await authFetch(`/api/bookmarks/${opportunityId}`, {
    method: 'DELETE',
  });
  await parseJson(res);
}

// --- ADMIN API ---
export async function fetchAdminOverview(): Promise<AdminOverviewPayload> {
  const res = await authFetch('/api/admin/overview');
  return parseJson(res);
}

export async function createAdminOpportunity(
  payload: Record<string, unknown>
): Promise<{ opportunity: Opportunity }> {
  const res = await authFetch('/api/admin/opportunities', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return parseJson(res);
}

export async function updateAdminOpportunity(
  id: number,
  payload: Record<string, unknown>
): Promise<{ opportunity: Opportunity }> {
  const res = await authFetch(`/api/admin/opportunities/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
  return parseJson(res);
}

export async function deleteAdminOpportunity(id: number): Promise<void> {
  const res = await authFetch(`/api/admin/opportunities/${id}`, {
    method: 'DELETE',
  });
  await parseJson(res);
}

export async function verifyAdminLink(id: number): Promise<{
  opportunity: Opportunity;
  verification: { status: string; httpCode: number | null };
}> {
  const res = await authFetch(`/api/admin/opportunities/${id}/verify-link`, {
    method: 'POST',
  });
  return parseJson(res);
}

export async function triggerAdminDiscovery(
  mode: 'manual_admin' | 'link_check'
): Promise<{ job: DiscoveryJob }> {
  const res = await authFetch('/api/admin/discovery/run', {
    method: 'POST',
    body: JSON.stringify({ mode }),
  });
  return parseJson(res);
}

export async function createAdminCategory(payload: {
  name: string;
  opportunityType: string;
  description: string;
}): Promise<{ category: CategoryItem }> {
  const res = await authFetch('/api/admin/categories', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return parseJson(res);
}

export async function deleteAdminCategory(id: number): Promise<void> {
  const res = await authFetch(`/api/admin/categories/${id}`, {
    method: 'DELETE',
  });
  await parseJson(res);
}

export async function fetchAdminStudents(): Promise<{
  students: AdminStudentRecord[];
  summary: AdminStudentsSummary;
}> {
  const res = await authFetch('/api/admin/students');
  return parseJson(res);
}

export async function updateAdminStudent(
  id: number,
  payload: Partial<AdminStudentRecord>
): Promise<{ student: StudentProfile }> {
  const res = await authFetch(`/api/admin/students/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
  return parseJson(res);
}

// --- HACKATHON TEAMS & CHAT API ---
export async function fetchTeams(): Promise<{ teams: HackathonTeam[] }> {
  const res = await authFetch('/api/teams');
  return parseJson(res);
}

export async function createTeam(payload: {
  name: string;
  hackathonName: string;
  opportunityId?: number | null;
  description: string;
  neededRoles: string[];
  techStack: string[];
  maxMembers: number;
  memberRole: string;
}): Promise<{ team: HackathonTeam }> {
  const res = await authFetch('/api/teams', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return parseJson(res);
}

export async function joinTeam(
  teamId: number,
  memberRole: string,
  introNote = ''
): Promise<{ team: HackathonTeam }> {
  const res = await authFetch(`/api/teams/${teamId}/join`, {
    method: 'POST',
    body: JSON.stringify({ memberRole, introNote }),
  });
  return parseJson(res);
}

export async function leaveTeam(
  teamId: number
): Promise<{ ok: boolean; deleted?: boolean; team?: HackathonTeam }> {
  const res = await authFetch(`/api/teams/${teamId}/leave`, {
    method: 'POST',
  });
  return parseJson(res);
}

export async function updateTeamStatus(
  teamId: number,
  status: 'recruiting' | 'closed'
): Promise<{ team: HackathonTeam }> {
  const res = await authFetch(`/api/teams/${teamId}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ status }),
  });
  return parseJson(res);
}

export async function fetchTeamMessages(
  teamId: number
): Promise<{ messages: TeamChatMessage[] }> {
  const res = await authFetch(`/api/teams/${teamId}/messages`);
  return parseJson(res);
}

export async function sendTeamMessage(
  teamId: number,
  content: string
): Promise<{ message: TeamChatMessage }> {
  const res = await authFetch(`/api/teams/${teamId}/messages`, {
    method: 'POST',
    body: JSON.stringify({ content }),
  });
  return parseJson(res);
}

// --- FREELANCE WORK API ---
export async function fetchFreelanceGigs(): Promise<{ gigs: FreelanceGig[] }> {
  const res = await fetch('/api/freelance');
  return parseJson(res);
}

export async function createAdminFreelanceGig(
  payload: Record<string, unknown>
): Promise<{ gig: FreelanceGig }> {
  const res = await authFetch('/api/admin/freelance', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return parseJson(res);
}

// --- CSE ROADMAPS PROGRESS API ---
export async function fetchRoadmapProgress(): Promise<{ completed: RoadmapProgressRecord[] }> {
  const res = await authFetch('/api/roadmaps/progress');
  return parseJson(res);
}

export async function toggleRoadmapStep(
  roadmapSlug: string,
  stepId: string
): Promise<{ toggled: 'completed' | 'removed'; completed: RoadmapProgressRecord[] }> {
  const res = await authFetch('/api/roadmaps/progress/toggle', {
    method: 'POST',
    body: JSON.stringify({ roadmapSlug, stepId }),
  });
  return parseJson(res);
}

// --- PRACTICE QUIZZES & CAMPUS LEADERBOARD API ---
export interface QuizSummaryPayload {
  totalXp: number;
  attempts: QuizAttemptRecord[];
  bestByTopic: Record<
    string,
    { bestScore: number; totalQuestions: number; bestAccuracy: number; attempts: number }
  >;
  leaderboard: LeaderboardEntry[];
}

export async function fetchQuizSummary(): Promise<QuizSummaryPayload> {
  const res = await authFetch('/api/quizzes/summary');
  return parseJson(res);
}

export async function submitQuizAnswers(
  topicSlug: string,
  answers: Record<string, number>
): Promise<{ attempt: QuizAttemptRecord; report: QuizGradeReport }> {
  const res = await authFetch('/api/quizzes/submit', {
    method: 'POST',
    body: JSON.stringify({ topicSlug, answers }),
  });
  return parseJson(res);
}

// --- TYPING ARENA & WPM LEADERBOARD API ---
export interface TypingSummaryPayload {
  bestWpm: number;
  avgAccuracy: number;
  totalXp: number;
  totalRuns: number;
  bestByMode: Record<string, { bestWpm: number; bestScore: number; runs: number }>;
  sessions: TypingSessionRecord[];
  leaderboard: TypingLeaderboardEntry[];
}

export async function fetchTypingSummary(): Promise<TypingSummaryPayload> {
  const res = await authFetch('/api/typing/summary');
  return parseJson(res);
}

export async function submitTypingSession(payload: {
  mode: 'speed-sprint' | 'code-rain' | 'boss-rush' | 'ghost-racer';
  theme: string;
  wpm: number;
  accuracyPercent: number;
  score: number;
  maxCombo: number;
  wordsTyped: number;
  durationSeconds: number;
  outcome: 'completed' | 'victory' | 'defeated';
}): Promise<{ session: TypingSessionRecord }> {
  const res = await authFetch('/api/typing/sessions', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return parseJson(res);
}

// --- AI RESUME ANALYZER API ---
export async function fetchResumeAnalyses(): Promise<{ analyses: ResumeAnalysisRecord[] }> {
  const res = await authFetch('/api/resume/analyses');
  return parseJson(res);
}

export async function analyzeResumeWithAi(payload: {
  resumeText?: string;
  pdfBase64?: string;
  pdfMimeType?: 'application/pdf';
  targetRole: string;
  fileName?: string;
}): Promise<{ analysis: ResumeAnalysisRecord }> {
  const res = await authFetch('/api/resume/analyze', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return parseJson(res);
}

// --- APTITUDE MOCK TESTS API ---
export async function submitAptitudeMockTest(
  testSlug: string,
  answers: Record<string, number>
): Promise<{ attempt: QuizAttemptRecord; report: AptitudeGradeReport }> {
  const res = await authFetch('/api/aptitude/submit', {
    method: 'POST',
    body: JSON.stringify({ testSlug, answers }),
  });
  return parseJson(res);
}

// --- SIRI & GEMINI VOICE AI ASSISTANT API ---
export interface AiAssistantSource {
  url: string;
  title?: string;
}

export interface AiAssistantResponse {
  reply: string;
  navigateTab: string | null;
  navigationLabel: string | null;
  uiAction: 'set_dark' | 'set_light' | 'toggle_theme' | 'search' | null;
  actionQuery: string | null;
  sources?: AiAssistantSource[];
}

export interface AiAssistantRequestPayload {
  message: string;
  history?: Array<{ role: 'user' | 'assistant'; text: string }>;
  mode?: 'siri' | 'gemini';
  webGrounding?: boolean;
  audioBase64?: string;
  audioMimeType?: string;
}

export async function sendAiAssistantMessage(
  payload: AiAssistantRequestPayload
): Promise<AiAssistantResponse> {
  const res = await authFetch('/api/ai/assistant', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return parseJson(res);
}

export async function streamAiAssistantMessage(
  payload: AiAssistantRequestPayload,
  callbacks: {
    onDelta: (chunk: string) => void;
    signal?: AbortSignal;
  }
): Promise<AiAssistantResponse> {
  const token = await getActiveBearerToken();
  const res = await fetch('/api/ai/assistant/stream', {
    method: 'POST',
    credentials: 'same-origin',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify(payload),
    signal: callbacks.signal,
  });

  if (!res.ok || !res.body) {
    const errPayload = await res.json().catch(() => ({}));
    throw new Error(
      (errPayload as { error?: string }).error || `Assistant stream failed (${res.status}).`
    );
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  let finalResult: AiAssistantResponse | null = null;
  let assembledText = '';

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });

    let splitIdx = buffer.indexOf('\n\n');
    while (splitIdx !== -1) {
      const rawBlock = buffer.slice(0, splitIdx);
      buffer = buffer.slice(splitIdx + 2);
      splitIdx = buffer.indexOf('\n\n');

      for (const line of rawBlock.split('\n')) {
        if (!line.startsWith('data: ')) continue;
        const jsonStr = line.slice(6).trim();
        if (!jsonStr) continue;
        const evt = JSON.parse(jsonStr) as {
          type?: 'delta' | 'done' | 'error';
          text?: string;
          error?: string;
          reply?: string;
          navigateTab?: string | null;
          navigationLabel?: string | null;
          uiAction?: 'set_dark' | 'set_light' | 'toggle_theme' | 'search' | null;
          actionQuery?: string | null;
          sources?: AiAssistantSource[];
        };
        if (evt.type === 'error') {
          throw new Error(evt.error || 'AI Assistant returned an error.');
        }
        if (evt.type === 'delta' && evt.text) {
          assembledText += evt.text;
          callbacks.onDelta(evt.text);
        }
        if (evt.type === 'done') {
          finalResult = {
            reply: evt.reply || assembledText,
            navigateTab: evt.navigateTab ?? null,
            navigationLabel: evt.navigationLabel ?? null,
            uiAction: evt.uiAction ?? null,
            actionQuery: evt.actionQuery ?? null,
            sources: evt.sources ?? [],
          };
        }
      }
    }
  }

  if (finalResult) return finalResult;
  if (assembledText) {
    return {
      reply: assembledText,
      navigateTab: null,
      navigationLabel: null,
      uiAction: null,
      actionQuery: null,
      sources: [],
    };
  }
  throw new Error('No response received from AI Assistant.');
}

// --- CODING CONTESTS & ALERTS API ---
export interface ContestsPayload {
  contests: CodingContestItem[];
  alerts: ContestAlertItem[];
  subscribedPlatforms: string[];
  subscribedContestIds: string[];
  syncSummary?: { syncedCount: number; liveSources: string[]; alertsDispatched: number };
}

export async function fetchCodingContests(): Promise<ContestsPayload> {
  const token = await getActiveBearerToken();
  const res = token ? await authFetch('/api/contests') : await fetch('/api/contests');
  return parseJson(res);
}

export async function syncCodingContestsLive(): Promise<ContestsPayload> {
  const res = await authFetch('/api/contests/sync', { method: 'POST' });
  return parseJson(res);
}

export async function toggleCodingContestAlert(payload: {
  platform: 'Codeforces' | 'LeetCode' | 'CodeChef';
  contestExternalId?: string;
  contestName?: string;
  remindMinutesBefore?: number;
}): Promise<{
  enabled: boolean;
  alerts: ContestAlertItem[];
  subscribedPlatforms: string[];
  subscribedContestIds: string[];
}> {
  const res = await authFetch('/api/contests/alerts/toggle', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return parseJson(res);
}

// --- FREE 1-HOUR STUDY MEET API ---
export interface MeetRoomSummary extends MeetRoomInfo {
  remainingSeconds: number;
  expired: boolean;
  activeParticipants?: number;
}

export interface MeetRoomStatePayload {
  room: MeetRoomSummary;
  participants: MeetParticipant[];
  messages: MeetMessage[];
  signals: MeetSignal[];
}

export async function fetchMeetRooms(): Promise<{ rooms: MeetRoomSummary[] }> {
  const res = await authFetch('/api/meet/rooms');
  return parseJson(res);
}

export async function createMeetRoom(payload: {
  title?: string;
  topic?: string;
}): Promise<{ room: MeetRoomSummary }> {
  const res = await authFetch('/api/meet/rooms', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return parseJson(res);
}

export async function fetchMeetRoomState(
  code: string,
  sinceSignalId = 0
): Promise<MeetRoomStatePayload> {
  const res = await authFetch(
    `/api/meet/rooms/${encodeURIComponent(code)}?sinceSignalId=${sinceSignalId}`
  );
  return parseJson(res);
}

export async function heartbeatMeetRoom(
  code: string,
  state: { micOn: boolean; camOn: boolean; handRaised: boolean }
): Promise<{ ok: boolean; remainingSeconds: number }> {
  const res = await authFetch(`/api/meet/rooms/${encodeURIComponent(code)}/join`, {
    method: 'POST',
    body: JSON.stringify(state),
  });
  return parseJson(res);
}

export async function leaveMeetRoom(code: string): Promise<void> {
  const res = await authFetch(`/api/meet/rooms/${encodeURIComponent(code)}/leave`, {
    method: 'POST',
  });
  await parseJson(res);
}

export async function sendMeetRoomMessage(
  code: string,
  content: string
): Promise<{ message: MeetMessage }> {
  const res = await authFetch(`/api/meet/rooms/${encodeURIComponent(code)}/messages`, {
    method: 'POST',
    body: JSON.stringify({ content }),
  });
  return parseJson(res);
}

export async function sendMeetSignal(
  code: string,
  payload: { toUserId: number; signalType: 'offer' | 'answer' | 'ice'; payload: string }
): Promise<{ signal: MeetSignal }> {
  const res = await authFetch(`/api/meet/rooms/${encodeURIComponent(code)}/signals`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return parseJson(res);
}

export async function endMeetRoom(code: string): Promise<void> {
  const res = await authFetch(`/api/meet/rooms/${encodeURIComponent(code)}/end`, {
    method: 'POST',
  });
  await parseJson(res);
}

// --- STUDENT PERKS, AI DISCOUNTS, FREE CREDITS & REDDIT PLAYBOOKS API ---
export interface StudentPerkClaimRecord {
  id: number;
  userId: number;
  perkSlug: string;
  status: 'claimed' | 'in_progress';
  completedSteps: number[];
  notes: string;
  updatedAt: string;
}

export interface StudentPerksPayload {
  playbooks: import('../utils/studentPerksData.ts').StudentPerkPlaybook[];
  claims: StudentPerkClaimRecord[];
  redditThreads: import('../utils/studentPerksData.ts').RedditPerkThreadItem[];
  summary: import('../utils/studentPerksData.ts').StudentPerksSummary;
}

export interface StudentPerkResearchResponse {
  query: string;
  usedRedditFallback: boolean;
  redditThreads: import('../utils/studentPerksData.ts').RedditPerkThreadItem[];
  guide: {
    toolName: string;
    discountSummary: string;
    hasOfficialStudentDiscount: boolean;
    eligibility: string;
    claimSteps: string[];
    setupSteps: string[];
    freePaidModelAlternatives: string[];
    redditTakeaways: string[];
  };
}

export async function fetchStudentPerks(): Promise<StudentPerksPayload> {
  const token = await getActiveBearerToken();
  const res = token ? await authFetch('/api/student-perks') : await fetch('/api/student-perks');
  return parseJson(res);
}

export async function updateStudentPerkClaim(payload: {
  perkSlug: string;
  action?: 'toggle' | 'toggle_step';
  stepIndex?: number;
}): Promise<{
  claims: StudentPerkClaimRecord[];
  summary: import('../utils/studentPerksData.ts').StudentPerksSummary;
}> {
  const res = await authFetch('/api/student-perks/claim', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return parseJson(res);
}

export async function syncRedditStudentPerks(): Promise<{
  syncedCount: number;
  liveRedditFetched: boolean;
  threads: import('../utils/studentPerksData.ts').RedditPerkThreadItem[];
}> {
  const res = await authFetch('/api/student-perks/reddit-sync', {
    method: 'POST',
  });
  return parseJson(res);
}

export async function researchStudentPerkWithReddit(
  query: string
): Promise<StudentPerkResearchResponse> {
  const res = await authFetch('/api/student-perks/research', {
    method: 'POST',
    body: JSON.stringify({ query }),
  });
  return parseJson(res);
}

// --- UTSARANG MULTI-LLM CHATBOT & AI STUDIO APP BUILDER API ---
export interface StudioModelAvailability extends LlmModelSpec {
  available: boolean;
}

export interface StudioStatePayload {
  utsarangTokens: number;
  unlimited?: boolean;
  contextTokenLimit?: number;
  outputTokenLimit?: number;
  buildOutputTokenLimit?: number;
  models: StudioModelAvailability[];
  providers: Record<LlmProviderId, boolean>;
  providerConsoles?: ProviderConsoleLink[];
  transactions: TokenTransactionRecord[];
  apps: StudioAppRecord[];
}

export interface StudioChatResponse {
  reply: string;
  sources: Array<{ url: string; title?: string }>;
  modelUsed: string;
  providerUsed: LlmProviderId;
  tokensSpent: number;
  utsarangTokens: number;
  transaction: TokenTransactionRecord | null;
}

export interface StudioBuildAppResponse {
  app: StudioAppRecord;
  assistantNote?: string;
  tokensSpent: number;
  utsarangTokens: number;
  transaction: TokenTransactionRecord | null;
}

export async function fetchStudioState(): Promise<StudioStatePayload> {
  const res = await authFetch('/api/studio/state');
  return parseJson(res);
}

export async function sendStudioChatMessage(payload: {
  message: string;
  modelId: string;
  preset: string;
  webGrounding?: boolean;
  speedMode?: import('../utils/aiStudioLogic.ts').StudioBuildSpeed;
  history?: Array<{ role: 'user' | 'assistant'; text: string }>;
}): Promise<StudioChatResponse> {
  const res = await authFetch('/api/studio/chat', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return parseJson(res);
}

export async function buildStudioMiniApp(payload: {
  prompt: string;
  modelId: string;
  title?: string;
  buildCategory?: StudioBuildCategory;
  speedMode?: import('../utils/aiStudioLogic.ts').StudioBuildSpeed;
  buildHistory?: Array<{ role: 'user' | 'assistant'; text: string }>;
  previousHtmlCode?: string;
}): Promise<StudioBuildAppResponse> {
  const res = await authFetch('/api/studio/build-app', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return parseJson(res);
}

export async function streamStudioMiniApp(
  payload: {
    prompt: string;
    modelId: string;
    title?: string;
    buildCategory?: StudioBuildCategory;
    speedMode?: import('../utils/aiStudioLogic.ts').StudioBuildSpeed;
    buildHistory?: Array<{ role: 'user' | 'assistant'; text: string }>;
    previousHtmlCode?: string;
  },
  callbacks: {
    signal?: AbortSignal;
    onStatus?: (info: { phase: string; modelUsed?: string }) => void;
    onDelta: (chunkText: string, assembledText: string) => void;
  }
): Promise<StudioBuildAppResponse> {
  const token = await getActiveBearerToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const res = await fetch('/api/studio/build-app-stream', {
    method: 'POST',
    headers,
    credentials: 'include',
    body: JSON.stringify(payload),
    signal: callbacks.signal,
  });

  if (!res.ok) {
    const errBody = await res.json().catch(() => ({ error: 'Unable to start build stream.' }));
    throw new Error(
      (errBody as { error?: string }).error || `Request failed with status ${res.status}`
    );
  }

  const reader = res.body?.getReader();
  if (!reader) {
    throw new Error('Streaming is not supported in this browser.');
  }

  const decoder = new TextDecoder();
  let buffer = '';
  let assembledText = '';
  let finalResult: StudioBuildAppResponse | null = null;

  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });

    let sepIdx: number;
    while ((sepIdx = buffer.indexOf('\n\n')) !== -1) {
      const rawBlock = buffer.slice(0, sepIdx).trim();
      buffer = buffer.slice(sepIdx + 2);
      if (!rawBlock) continue;

      for (const line of rawBlock.split('\n')) {
        if (!line.startsWith('data: ')) continue;
        const jsonStr = line.slice(6).trim();
        if (!jsonStr) continue;
        const evt = JSON.parse(jsonStr) as {
          type?: 'status' | 'delta' | 'done' | 'error';
          phase?: string;
          modelUsed?: string;
          text?: string;
          error?: string;
          app?: StudioAppRecord;
          assistantNote?: string;
          tokensSpent?: number;
          utsarangTokens?: number;
          transaction?: TokenTransactionRecord | null;
        };

        if (evt.type === 'error') {
          throw new Error(evt.error || 'AI Studio Build returned an error.');
        }
        if (evt.type === 'status' && evt.phase) {
          callbacks.onStatus?.({ phase: evt.phase, modelUsed: evt.modelUsed });
        }
        if (evt.type === 'delta' && evt.text) {
          assembledText += evt.text;
          callbacks.onDelta(evt.text, assembledText);
        }
        if (evt.type === 'done' && evt.app) {
          finalResult = {
            app: evt.app,
            assistantNote: evt.assistantNote,
            tokensSpent: Number(evt.tokensSpent) || 0,
            utsarangTokens: Number(evt.utsarangTokens) || 0,
            transaction: evt.transaction ?? null,
          };
        }
      }
    }
  }

  if (finalResult) return finalResult;
  throw new Error('Build stream ended before the generated app finished saving.');
}

export async function deleteStudioApp(id: number): Promise<{ ok: boolean }> {
  const res = await authFetch(`/api/studio/apps/${id}`, {
    method: 'DELETE',
  });
  return parseJson(res);
}




