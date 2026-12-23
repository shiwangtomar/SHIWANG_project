import { relations } from 'drizzle-orm';
import {
  boolean,
  integer,
  jsonb,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from 'drizzle-orm/pg-core';

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  email: text('email').notNull(),
  displayName: text('display_name'),
  passwordHash: text('password_hash'),
  role: text('role').notNull().default('student'),
  btechYear: integer('btech_year').default(2),
  semester: integer('semester').default(4),
  branch: text('branch').default('CSE (Core)'),
  skillLevel: text('skill_level').default('Intermediate'),
  interests: jsonb('interests').$type<string[]>().default([]),
  preferredTypes: jsonb('preferred_types').$type<string[]>().default([]),
  onboardingCompleted: boolean('onboarding_completed').notNull().default(false),
  notifyNewCerts: boolean('notify_new_certs').notNull().default(true),
  notifyHackathons: boolean('notify_hackathons').notNull().default(true),
  notifyEvents: boolean('notify_events').notNull().default(true),
  notifyDeadlines: boolean('notify_deadlines').notNull().default(true),
  notifyWeeklyDigest: boolean('notify_weekly_digest').notNull().default(true),
  notifySavedUpdates: boolean('notify_saved_updates').notNull().default(true),
  emailNotifications: boolean('email_notifications').notNull().default(true),
  browserPushEnabled: boolean('browser_push_enabled').notNull().default(false),
  phone: text('phone').default(''),
  college: text('college').default(''),
  rollNumber: text('roll_number').default(''),
  city: text('city').default(''),
  githubUrl: text('github_url').default(''),
  linkedinUrl: text('linkedin_url').default(''),
  bio: text('bio').default(''),
  graduationYear: integer('graduation_year').default(2028),
  authProvider: text('auth_provider').notNull().default('email'),
  utsarangTokens: integer('utsarang_tokens').notNull().default(1000000),
  lastLoginAt: timestamp('last_login_at'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const categories = pgTable('categories', {
  id: serial('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  name: text('name').notNull(),
  opportunityType: text('opportunity_type').notNull(),
  description: text('description').default(''),
  isActive: boolean('is_active').notNull().default(true),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const opportunities = pgTable('opportunities', {
  id: serial('id').primaryKey(),
  type: text('type').notNull(), // 'certification' | 'hackathon' | 'event' | 'internship'
  title: text('title').notNull(),
  provider: text('provider').notNull(),
  category: text('category').notNull(),
  description: text('description').notNull(),
  skills: jsonb('skills').$type<string[]>().default([]).notNull(),
  difficulty: text('difficulty').notNull().default('Beginner'), // Beginner | Intermediate | Advanced
  duration: text('duration').default('Self-paced'),
  isFreeLearning: boolean('is_free_learning').notNull().default(true),
  certificateType: text('certificate_type').notNull().default('Not Applicable'),
  // 'Free Certificate' | 'Paid Certificate' | 'Audit Free / Paid Cert' | 'No Certificate' | 'Not Applicable'
  certificateAvailable: boolean('certificate_available').notNull().default(false),
  mode: text('mode').notNull().default('Online'), // Online | Offline | Hybrid
  location: text('location').default('Online'),
  region: text('region').notNull().default('Global'), // India | International | Global
  startDate: timestamp('start_date'),
  deadline: timestamp('deadline'),
  timezone: text('timezone').default('IST (UTC+5:30)'),
  eligibility: text('eligibility').default('B.Tech CSE / Undergraduate Students'),
  participationType: text('participation_type').default('Individual'),
  teamSize: text('team_size').default('1'),
  themes: jsonb('themes').$type<string[]>().default([]).notNull(),
  prizePool: text('prize_pool'),
  fee: text('fee').notNull().default('Free'),
  sourcePlatform: text('source_platform').notNull(),
  registrationUrl: text('registration_url').notNull(),
  sourceUrl: text('source_url').notNull(),
  dedupeHash: text('dedupe_hash').notNull().unique(),
  status: text('status').notNull().default('open'), // open | closing_soon | expired | closed
  verificationStatus: text('verification_status').notNull().default('demo'), // verified | pending_review | unverified | demo
  isDemo: boolean('is_demo').notNull().default(false),
  linkStatus: text('link_status').notNull().default('unchecked'), // ok | broken | unchecked
  linkHttpCode: integer('link_http_code'),
  lastVerifiedAt: timestamp('last_verified_at'),
  clickCount: integer('click_count').notNull().default(0),
  bookmarkCount: integer('bookmark_count').notNull().default(0),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const studyMaterials = pgTable('study_materials', {
  id: serial('id').primaryKey(),
  title: text('title').notNull(),
  author: text('author').notNull(),
  subject: text('subject').notNull(),
  format: text('format').notNull(),
  semesterTag: text('semester_tag').notNull().default('All Semesters'),
  difficulty: text('difficulty').notNull().default('Intermediate'),
  description: text('description').notNull(),
  topics: jsonb('topics').$type<string[]>().default([]).notNull(),
  ratingSum: integer('rating_sum').notNull().default(0),
  ratingCount: integer('rating_count').notNull().default(0),
  resourceUrl: text('resource_url').notNull(),
  sourcePlatform: text('source_platform').notNull(),
  isFree: boolean('is_free').notNull().default(true),
  isDemo: boolean('is_demo').notNull().default(true),
  slug: text('slug').notNull().unique(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const studyMaterialRatings = pgTable(
  'study_material_ratings',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),
    materialId: integer('material_id')
      .references(() => studyMaterials.id, { onDelete: 'cascade' })
      .notNull(),
    stars: integer('stars').notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [uniqueIndex('study_material_ratings_user_mat_idx').on(table.userId, table.materialId)]
);

export const bookmarks = pgTable(
  'bookmarks',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),
    opportunityId: integer('opportunity_id')
      .references(() => opportunities.id, { onDelete: 'cascade' })
      .notNull(),
    trackingStatus: text('tracking_status').notNull().default('saved'), // saved | in_progress | applied | completed
    notes: text('notes').default(''),
    reminderSent: boolean('reminder_sent').notNull().default(false),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [uniqueIndex('bookmarks_user_opp_idx').on(table.userId, table.opportunityId)]
);

export const notifications = pgTable('notifications', {
  id: serial('id').primaryKey(),
  userId: integer('user_id').references(() => users.id, { onDelete: 'cascade' }),
  category: text('category').notNull(), // certification | hackathon | event | deadline | digest | saved_update
  title: text('title').notNull(),
  message: text('message').notNull(),
  opportunityId: integer('opportunity_id').references(() => opportunities.id, {
    onDelete: 'set null',
  }),
  isRead: boolean('is_read').notNull().default(false),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const discoveryJobs = pgTable('discovery_jobs', {
  id: serial('id').primaryKey(),
  triggerType: text('trigger_type').notNull(), // scheduled_weekly | manual_admin | link_check
  status: text('status').notNull(), // running | succeeded | partial | failed
  discoveredCount: integer('discovered_count').notNull().default(0),
  updatedCount: integer('updated_count').notNull().default(0),
  expiredCount: integer('expired_count').notNull().default(0),
  duplicatesSkipped: integer('duplicates_skipped').notNull().default(0),
  brokenLinksFound: integer('broken_links_found').notNull().default(0),
  sourcesChecked: jsonb('sources_checked').$type<string[]>().default([]).notNull(),
  errorSummary: text('error_summary'),
  startedAt: timestamp('started_at').defaultNow().notNull(),
  completedAt: timestamp('completed_at'),
});

export const hackathonTeams = pgTable('hackathon_teams', {
  id: serial('id').primaryKey(),
  name: text('name').notNull(),
  hackathonName: text('hackathon_name').notNull(),
  opportunityId: integer('opportunity_id').references(() => opportunities.id, {
    onDelete: 'set null',
  }),
  description: text('description').notNull(),
  neededRoles: jsonb('needed_roles').$type<string[]>().default([]).notNull(),
  techStack: jsonb('tech_stack').$type<string[]>().default([]).notNull(),
  maxMembers: integer('max_members').notNull().default(4),
  status: text('status').notNull().default('recruiting'), // recruiting | full | closed
  leaderUserId: integer('leader_user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  slug: text('slug').unique(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const hackathonTeamMembers = pgTable(
  'hackathon_team_members',
  {
    id: serial('id').primaryKey(),
    teamId: integer('team_id')
      .references(() => hackathonTeams.id, { onDelete: 'cascade' })
      .notNull(),
    userId: integer('user_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),
    memberRole: text('member_role').notNull().default('Full Stack Developer'),
    isLeader: boolean('is_leader').notNull().default(false),
    joinedAt: timestamp('joined_at').defaultNow().notNull(),
  },
  (table) => [uniqueIndex('hackathon_team_members_team_user_idx').on(table.teamId, table.userId)]
);

export const hackathonTeamMessages = pgTable('hackathon_team_messages', {
  id: serial('id').primaryKey(),
  teamId: integer('team_id')
    .references(() => hackathonTeams.id, { onDelete: 'cascade' })
    .notNull(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  content: text('content').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const freelanceGigs = pgTable('freelance_gigs', {
  id: serial('id').primaryKey(),
  title: text('title').notNull(),
  clientName: text('client_name').notNull(),
  clientType: text('client_type').notNull().default('Tech Startup'),
  category: text('category').notNull(),
  description: text('description').notNull(),
  deliverables: jsonb('deliverables').$type<string[]>().default([]).notNull(),
  skills: jsonb('skills').$type<string[]>().default([]).notNull(),
  budget: text('budget').notNull(),
  paymentType: text('payment_type').notNull().default('Fixed Price'), // Fixed Price | Hourly | Milestone-Based
  duration: text('duration').notNull(),
  weeklyHours: text('weekly_hours').notNull().default('10–15 hrs/week'),
  workMode: text('work_mode').notNull().default('Remote'), // Remote | Hybrid
  location: text('location').notNull().default('Remote (India)'),
  experienceLevel: text('experience_level').notNull().default('Intermediate'), // Beginner | Intermediate | Advanced
  deadline: timestamp('deadline'),
  applyUrl: text('apply_url').notNull(),
  contactEmail: text('contact_email').default(''),
  status: text('status').notNull().default('open'), // open | closing_soon | closed
  isDemo: boolean('is_demo').notNull().default(true),
  slug: text('slug').notNull().unique(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const roadmapProgress = pgTable(
  'user_roadmap_progress',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),
    roadmapSlug: text('roadmap_slug').notNull(),
    stepId: text('step_id').notNull(),
    completedAt: timestamp('completed_at').defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex('user_roadmap_progress_unique_idx').on(
      table.userId,
      table.roadmapSlug,
      table.stepId
    ),
  ]
);

export const quizAttempts = pgTable('quiz_attempts', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  topicSlug: text('topic_slug').notNull(),
  topicName: text('topic_name').notNull(),
  score: integer('score').notNull(),
  totalQuestions: integer('total_questions').notNull(),
  accuracyPercent: integer('accuracy_percent').notNull(),
  xpEarned: integer('xp_earned').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const typingSessions = pgTable('typing_sessions', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  mode: text('mode').notNull(), // speed-sprint | code-rain | boss-rush | ghost-racer
  theme: text('theme').notNull().default('dsa'),
  wpm: integer('wpm').notNull(),
  accuracyPercent: integer('accuracy_percent').notNull(),
  score: integer('score').notNull().default(0),
  maxCombo: integer('max_combo').notNull().default(0),
  wordsTyped: integer('words_typed').notNull().default(0),
  durationSeconds: integer('duration_seconds').notNull().default(30),
  xpEarned: integer('xp_earned').notNull().default(0),
  outcome: text('outcome').notNull().default('completed'), // completed | victory | defeated
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const resumeAnalyses = pgTable('resume_analyses', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  fileName: text('file_name').notNull().default('Pasted Resume'),
  targetRole: text('target_role').notNull().default('SDE Intern / B.Tech CSE'),
  atsScore: integer('ats_score').notNull(),
  summary: text('summary').notNull(),
  strengths: jsonb('strengths').$type<string[]>().notNull().default([]),
  missingKeywords: jsonb('missing_keywords').$type<string[]>().notNull().default([]),
  improvements: jsonb('improvements').$type<string[]>().notNull().default([]),
  rewrittenBullets: jsonb('rewritten_bullets').$type<string[]>().notNull().default([]),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const codingContests = pgTable('coding_contests', {
  id: serial('id').primaryKey(),
  platform: text('platform').notNull(), // Codeforces | LeetCode | CodeChef
  externalId: text('external_id').notNull().unique(),
  name: text('name').notNull(),
  url: text('url').notNull(),
  startTime: timestamp('start_time').notNull(),
  endTime: timestamp('end_time').notNull(),
  durationMinutes: integer('duration_minutes').notNull().default(120),
  status: text('status').notNull().default('upcoming'), // upcoming | live | finished
  lastSyncedAt: timestamp('last_synced_at').defaultNow().notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const contestAlerts = pgTable(
  'contest_alerts',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),
    platform: text('platform').notNull(), // Codeforces | LeetCode | CodeChef | contest
    contestExternalId: text('contest_external_id').notNull().default('ALL'),
    contestName: text('contest_name').notNull().default('All Upcoming Contests'),
    remindMinutesBefore: integer('remind_minutes_before').notNull().default(30),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex('contest_alerts_user_unique_idx').on(
      table.userId,
      table.platform,
      table.contestExternalId
    ),
  ]
);

export const meetRooms = pgTable('meet_rooms', {
  id: serial('id').primaryKey(),
  roomCode: text('room_code').notNull().unique(),
  title: text('title').notNull(),
  topic: text('topic').notNull().default('Interview Practice & Study Session'),
  hostUserId: integer('host_user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  expiresAt: timestamp('expires_at').notNull(),
  isEnded: boolean('is_ended').notNull().default(false),
});

export const meetRoomParticipants = pgTable(
  'meet_room_participants',
  {
    id: serial('id').primaryKey(),
    roomId: integer('room_id')
      .references(() => meetRooms.id, { onDelete: 'cascade' })
      .notNull(),
    userId: integer('user_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),
    handRaised: boolean('hand_raised').notNull().default(false),
    micOn: boolean('mic_on').notNull().default(true),
    camOn: boolean('cam_on').notNull().default(true),
    lastSeenAt: timestamp('last_seen_at').defaultNow().notNull(),
    joinedAt: timestamp('joined_at').defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex('meet_room_participants_unique_idx').on(table.roomId, table.userId),
  ]
);

export const meetRoomMessages = pgTable('meet_room_messages', {
  id: serial('id').primaryKey(),
  roomId: integer('room_id')
    .references(() => meetRooms.id, { onDelete: 'cascade' })
    .notNull(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  content: text('content').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const meetSignals = pgTable('meet_signals', {
  id: serial('id').primaryKey(),
  roomId: integer('room_id')
    .references(() => meetRooms.id, { onDelete: 'cascade' })
    .notNull(),
  fromUserId: integer('from_user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  toUserId: integer('to_user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  signalType: text('signal_type').notNull(), // offer | answer | ice
  payload: text('payload').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const studentPerkClaims = pgTable(
  'student_perk_claims',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),
    perkSlug: text('perk_slug').notNull(),
    status: text('status').notNull().default('claimed'), // claimed | in_progress
    completedSteps: jsonb('completed_steps').$type<number[]>().notNull().default([]),
    notes: text('notes').notNull().default(''),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex('student_perk_claims_user_slug_idx').on(table.userId, table.perkSlug),
  ]
);

export const redditPerkThreads = pgTable('reddit_perk_threads', {
  id: serial('id').primaryKey(),
  redditId: text('reddit_id').notNull().unique(),
  subreddit: text('subreddit').notNull(),
  title: text('title').notNull(),
  excerpt: text('excerpt').notNull().default(''),
  permalink: text('permalink').notNull(),
  upvotes: integer('upvotes').notNull().default(0),
  commentCount: integer('comment_count').notNull().default(0),
  topicTag: text('topic_tag').notNull().default('AI & Cloud'),
  fetchedAt: timestamp('fetched_at').defaultNow().notNull(),
});

export const tokenTransactions = pgTable('token_transactions', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  delta: integer('delta').notNull(),
  balanceAfter: integer('balance_after').notNull(),
  reason: text('reason').notNull(), // signup_bonus | chatbot_query | app_builder
  modelId: text('model_id').notNull().default('system'),
  provider: text('provider').notNull().default('utsarang'),
  summary: text('summary').notNull().default(''),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const studioApps = pgTable('studio_apps', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  title: text('title').notNull(),
  prompt: text('prompt').notNull(),
  modelId: text('model_id').notNull(),
  provider: text('provider').notNull(),
  htmlCode: text('html_code').notNull(),
  tokensSpent: integer('tokens_spent').notNull().default(0),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const usersRelations = relations(users, ({ many }) => ({
  bookmarks: many(bookmarks),
  notifications: many(notifications),
  studyMaterialRatings: many(studyMaterialRatings),
  ledTeams: many(hackathonTeams),
  teamMemberships: many(hackathonTeamMembers),
  teamMessages: many(hackathonTeamMessages),
  roadmapProgress: many(roadmapProgress),
  quizAttempts: many(quizAttempts),
  typingSessions: many(typingSessions),
  resumeAnalyses: many(resumeAnalyses),
  contestAlerts: many(contestAlerts),
  hostedMeetRooms: many(meetRooms),
  perkClaims: many(studentPerkClaims),
  tokenTransactions: many(tokenTransactions),
  studioApps: many(studioApps),
}));

export const opportunitiesRelations = relations(opportunities, ({ many }) => ({
  bookmarks: many(bookmarks),
  notifications: many(notifications),
  hackathonTeams: many(hackathonTeams),
}));

export const studyMaterialsRelations = relations(studyMaterials, ({ many }) => ({
  ratings: many(studyMaterialRatings),
}));

export const studyMaterialRatingsRelations = relations(studyMaterialRatings, ({ one }) => ({
  user: one(users, {
    fields: [studyMaterialRatings.userId],
    references: [users.id],
  }),
  material: one(studyMaterials, {
    fields: [studyMaterialRatings.materialId],
    references: [studyMaterials.id],
  }),
}));

export const bookmarksRelations = relations(bookmarks, ({ one }) => ({
  user: one(users, {
    fields: [bookmarks.userId],
    references: [users.id],
  }),
  opportunity: one(opportunities, {
    fields: [bookmarks.opportunityId],
    references: [opportunities.id],
  }),
}));

export const hackathonTeamsRelations = relations(hackathonTeams, ({ one, many }) => ({
  leader: one(users, {
    fields: [hackathonTeams.leaderUserId],
    references: [users.id],
  }),
  opportunity: one(opportunities, {
    fields: [hackathonTeams.opportunityId],
    references: [opportunities.id],
  }),
  members: many(hackathonTeamMembers),
  messages: many(hackathonTeamMessages),
}));

export const hackathonTeamMembersRelations = relations(hackathonTeamMembers, ({ one }) => ({
  team: one(hackathonTeams, {
    fields: [hackathonTeamMembers.teamId],
    references: [hackathonTeams.id],
  }),
  user: one(users, {
    fields: [hackathonTeamMembers.userId],
    references: [users.id],
  }),
}));

export const hackathonTeamMessagesRelations = relations(hackathonTeamMessages, ({ one }) => ({
  team: one(hackathonTeams, {
    fields: [hackathonTeamMessages.teamId],
    references: [hackathonTeams.id],
  }),
  user: one(users, {
    fields: [hackathonTeamMessages.userId],
    references: [users.id],
  }),
}));

export const roadmapProgressRelations = relations(roadmapProgress, ({ one }) => ({
  user: one(users, {
    fields: [roadmapProgress.userId],
    references: [users.id],
  }),
}));

export const quizAttemptsRelations = relations(quizAttempts, ({ one }) => ({
  user: one(users, {
    fields: [quizAttempts.userId],
    references: [users.id],
  }),
}));

export const typingSessionsRelations = relations(typingSessions, ({ one }) => ({
  user: one(users, {
    fields: [typingSessions.userId],
    references: [users.id],
  }),
}));
