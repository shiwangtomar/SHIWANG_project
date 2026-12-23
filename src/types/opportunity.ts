export type OpportunityType = 'certification' | 'hackathon' | 'event' | 'internship' | 'interview';
export type DifficultyLevel = 'Beginner' | 'Intermediate' | 'Advanced';
export type CertificateType =
  | 'Free Certificate'
  | 'Paid Certificate'
  | 'Audit Free / Paid Cert'
  | 'No Certificate'
  | 'Not Applicable';
export type EventMode = 'Online' | 'Offline' | 'Hybrid';
export type RegionScope = 'India' | 'International' | 'Global';
export type OpportunityStatus = 'open' | 'closing_soon' | 'expired' | 'closed';
export type VerificationStatus = 'verified' | 'pending_review' | 'unverified' | 'demo';
export type LinkStatus = 'ok' | 'broken' | 'unchecked';
export type TrackingStatus = 'saved' | 'in_progress' | 'applied' | 'completed';

export interface Opportunity {
  id: number;
  type: OpportunityType;
  title: string;
  provider: string;
  category: string;
  description: string;
  skills: string[];
  difficulty: DifficultyLevel;
  duration: string | null;
  isFreeLearning: boolean;
  certificateType: CertificateType;
  certificateAvailable: boolean;
  mode: EventMode;
  location: string | null;
  region: RegionScope;
  startDate: string | null;
  deadline: string | null;
  timezone: string | null;
  eligibility: string | null;
  participationType: string | null;
  teamSize: string | null;
  themes: string[];
  prizePool: string | null;
  fee: string;
  sourcePlatform: string;
  registrationUrl: string;
  sourceUrl: string;
  dedupeHash: string;
  status: OpportunityStatus;
  verificationStatus: VerificationStatus;
  isDemo: boolean;
  linkStatus: LinkStatus;
  linkHttpCode: number | null;
  lastVerifiedAt: string | null;
  clickCount: number;
  bookmarkCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface StudentProfile {
  id?: number;
  uid?: string;
  email?: string;
  displayName?: string | null;
  role: 'student' | 'admin';
  phone?: string | null;
  college?: string | null;
  rollNumber?: string | null;
  city?: string | null;
  githubUrl?: string | null;
  linkedinUrl?: string | null;
  bio?: string | null;
  graduationYear?: number | null;
  authProvider?: 'email' | 'google';
  lastLoginAt?: string | null;
  btechYear: number;
  semester: number;
  branch: string;
  skillLevel: DifficultyLevel;
  interests: string[];
  preferredTypes: OpportunityType[];
  onboardingCompleted: boolean;
  notifyNewCerts: boolean;
  notifyHackathons: boolean;
  notifyEvents: boolean;
  notifyDeadlines: boolean;
  notifyWeeklyDigest: boolean;
  notifySavedUpdates: boolean;
  emailNotifications: boolean;
  browserPushEnabled: boolean;
  utsarangTokens?: number;
  createdAt?: string;
}

export interface TokenTransactionRecord {
  id: number;
  userId: number;
  delta: number;
  balanceAfter: number;
  reason: string;
  modelId: string | null;
  provider: string | null;
  summary: string;
  createdAt: string;
}

export interface StudioAppRecord {
  id: number;
  userId: number;
  title: string;
  prompt: string;
  modelId: string;
  provider: string;
  htmlCode: string;
  tokensSpent: number;
  createdAt: string;
}

export interface AdminStudentRecord {
  id: number;
  uid?: string;
  displayName: string | null;
  email: string;
  phone: string | null;
  college: string | null;
  rollNumber: string | null;
  city: string | null;
  btechYear: number | null;
  semester: number | null;
  graduationYear?: number | null;
  branch: string | null;
  skillLevel: string | null;
  interests: string[];
  preferredTypes?: string[];
  githubUrl: string | null;
  linkedinUrl: string | null;
  bio: string | null;
  authProvider?: 'email' | 'google';
  onboardingCompleted?: boolean;
  profileComplete?: boolean;
  notifyNewCerts?: boolean;
  notifyHackathons?: boolean;
  notifyEvents?: boolean;
  notifyDeadlines?: boolean;
  notifyWeeklyDigest?: boolean;
  emailNotifications?: boolean;
  browserPushEnabled?: boolean;
  utsarangTokens?: number;
  bookmarksCount?: number;
  teamsCount?: number;
  quizzesTaken?: number;
  quizXp?: number;
  roadmapStepsDone?: number;
  role: 'student' | 'admin';
  lastLoginAt?: string | null;
  createdAt: string;
  updatedAt?: string | null;
}

export interface AdminStudentsSummary {
  totalStudents: number;
  completeProfiles: number;
  incompleteProfiles: number;
  emailSignups: number;
  googleSignups: number;
  joinedLast7Days: number;
  activeLast7Days: number;
}

export interface RoadmapProgressRecord {
  roadmapSlug: string;
  stepId: string;
  completedAt: string;
}

export interface QuizAttemptRecord {
  id: number;
  topicSlug: string;
  topicName: string;
  score: number;
  totalQuestions: number;
  accuracyPercent: number;
  xpEarned: number;
  createdAt: string;
}

export interface LeaderboardEntry {
  userId: number;
  displayName: string;
  college: string;
  branch: string;
  btechYear: number;
  totalXp: number;
  quizzesCompleted: number;
  avgAccuracy: number;
}

export interface HackathonTeamMember {
  id: number;
  userId: number;
  displayName: string;
  college: string | null;
  branch: string | null;
  btechYear: number | null;
  skillLevel: string | null;
  githubUrl: string | null;
  linkedinUrl: string | null;
  memberRole: string;
  isLeader: boolean;
  joinedAt: string;
}

export type TeamStatus = 'recruiting' | 'full' | 'closed';

export interface HackathonTeam {
  id: number;
  name: string;
  hackathonName: string;
  opportunityId: number | null;
  description: string;
  neededRoles: string[];
  techStack: string[];
  maxMembers: number;
  status: TeamStatus;
  leaderUserId: number;
  members: HackathonTeamMember[];
  messageCount: number;
  isMember: boolean;
  isLeader: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface TeamChatMessage {
  id: number;
  teamId: number;
  userId: number;
  senderName: string;
  senderRole: string;
  senderBranch: string | null;
  senderYear: number | null;
  content: string;
  createdAt: string;
}

export type FreelancePaymentType = 'Fixed Price' | 'Hourly' | 'Milestone-Based';
export type FreelanceWorkMode = 'Remote' | 'Hybrid';
export type FreelanceStatus = 'open' | 'closing_soon' | 'closed';

export interface FreelanceGig {
  id: number;
  title: string;
  clientName: string;
  clientType: string;
  category: string;
  description: string;
  deliverables: string[];
  skills: string[];
  budget: string;
  paymentType: FreelancePaymentType;
  duration: string;
  weeklyHours: string;
  workMode: FreelanceWorkMode;
  location: string;
  experienceLevel: DifficultyLevel;
  deadline: string | null;
  applyUrl: string;
  contactEmail: string | null;
  status: FreelanceStatus;
  isDemo: boolean;
  slug: string;
  createdAt: string;
}

export interface FreelanceFilters {
  search?: string;
  category?: string;
  paymentType?: string;
  experienceLevel?: string;
  workMode?: string;
  includeClosed?: boolean;
}

export interface BookmarkRecord {
  id: number;
  opportunityId: number;
  trackingStatus: TrackingStatus;
  notes: string;
  createdAt: string;
  updatedAt: string;
  opportunity?: Opportunity;
}

export interface NotificationItem {
  id: number;
  category: 'certification' | 'hackathon' | 'event' | 'deadline' | 'digest' | 'saved_update';
  title: string;
  message: string;
  opportunityId: number | null;
  isRead: boolean;
  createdAt: string;
}

export interface DiscoveryJob {
  id: number;
  triggerType: 'scheduled_weekly' | 'manual_admin' | 'link_check';
  status: 'running' | 'succeeded' | 'partial' | 'failed';
  discoveredCount: number;
  updatedCount: number;
  expiredCount: number;
  duplicatesSkipped: number;
  brokenLinksFound: number;
  sourcesChecked: string[];
  errorSummary: string | null;
  startedAt: string;
  completedAt: string | null;
}

export interface CategoryItem {
  id: number;
  slug: string;
  name: string;
  opportunityType: OpportunityType;
  description: string | null;
  isActive: boolean;
}

export interface OpportunityFilters {
  type?: OpportunityType | 'all';
  search?: string;
  category?: string;
  difficulty?: string;
  duration?: string;
  freeLearningOnly?: boolean;
  freeCertificateOnly?: boolean;
  mode?: string;
  region?: string;
  freeRegistrationOnly?: boolean;
  verifiedPrizeOnly?: boolean;
  upcomingDeadlinesOnly?: boolean;
  includeExpired?: boolean;
  verificationFilter?: 'all' | VerificationStatus;
}

export interface StudyMaterial {
  id: number;
  title: string;
  author: string;
  subject: string;
  format: string;
  semesterTag: string;
  difficulty: DifficultyLevel;
  description: string;
  topics: string[];
  ratingSum: number;
  ratingCount: number;
  averageRating: number;
  userRating?: number | null;
  resourceUrl: string;
  sourcePlatform: string;
  isFree: boolean;
  isDemo: boolean;
  slug: string;
  createdAt: string;
}

export interface StudyMaterialFilters {
  search?: string;
  subject?: string;
  format?: string;
  difficulty?: string;
  semester?: string;
  sortBy?: 'highest_rated' | 'most_rated' | 'beginner_first';
}

export interface TypingSessionRecord {
  id: number;
  userId: number;
  mode: 'speed-sprint' | 'code-rain' | 'boss-rush' | 'ghost-racer';
  theme: string;
  wpm: number;
  accuracyPercent: number;
  score: number;
  maxCombo: number;
  wordsTyped: number;
  durationSeconds: number;
  xpEarned: number;
  outcome: 'completed' | 'victory' | 'defeated';
  createdAt: string;
}

export interface TypingLeaderboardEntry {
  userId: number;
  displayName: string;
  college: string;
  branch: string;
  btechYear: number;
  bestWpm: number;
  avgAccuracy: number;
  totalXp: number;
  sessionsCount: number;
}

export interface ResumeAnalysisRecord {
  id: number;
  userId: number;
  fileName: string;
  targetRole: string;
  atsScore: number;
  summary: string;
  strengths: string[];
  missingKeywords: string[];
  improvements: string[];
  rewrittenBullets: string[];
  createdAt: string;
}

export interface CodingContestItem {
  id: number;
  platform: 'Codeforces' | 'LeetCode' | 'CodeChef';
  externalId: string;
  name: string;
  url: string;
  startTime: string;
  endTime: string;
  durationMinutes: number;
  status: 'upcoming' | 'live' | 'finished';
  lastSyncedAt: string;
}

export interface ContestAlertItem {
  id: number;
  platform: string;
  contestExternalId: string;
  contestName: string;
  remindMinutesBefore: number;
  createdAt: string;
}

export interface MeetParticipant {
  userId: number;
  displayName: string;
  college: string;
  branch: string;
  btechYear: number;
  handRaised: boolean;
  micOn: boolean;
  camOn: boolean;
  isHost: boolean;
  lastSeenAt: string;
}

export interface MeetMessage {
  id: number;
  userId: number;
  senderName: string;
  content: string;
  createdAt: string;
}

export interface MeetSignal {
  id: number;
  fromUserId: number;
  toUserId: number;
  signalType: 'offer' | 'answer' | 'ice';
  payload: string;
  createdAt: string;
}

export interface MeetRoomInfo {
  id: number;
  roomCode: string;
  title: string;
  topic: string;
  hostUserId: number;
  hostName: string;
  createdAt: string;
  expiresAt: string;
  isEnded: boolean;
}



