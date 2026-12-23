import {
  ArrowRight,
  BellRing,
  Briefcase,
  CalendarPlus,
  Clock,
  ExternalLink,
  FileSearch,
  GraduationCap,
  KeyRound,
  Keyboard,
  Laptop,
  Map as MapIcon,
  RefreshCw,
  Star,
  Users,
  Video,
  Zap,
} from 'lucide-react';
import type {
  BookmarkRecord,
  FreelanceGig,
  Opportunity,
  StudentProfile,
  StudyMaterial,
} from '../../types/opportunity.ts';
import type { DiscoveryStatusPayload } from '../../lib/api.ts';
import {
  formatDeadlineRelative,
  getPersonalizedRecommendations,
  isConfirmedFreeCertificate,
  sanitizeExternalUrl,
} from '../../utils/opportunityLogic.ts';
import { OpportunityCard } from '../OpportunityCard.tsx';
import { FeaturePhotoSlider } from '../FeaturePhotoSlider.tsx';
import { FeatureShowcaseCarousel } from '../FeatureShowcaseCarousel.tsx';
import { FEATURE_PHOTO_ALBUMS } from '../../utils/featureSlidesData.ts';
import { TopRatedResourcesSection } from '../TopRatedResourcesSection.tsx';

type NavTab =
  | 'home'
  | 'student-perks'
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
  | 'hackathons'
  | 'teams'
  | 'freelance'
  | 'events'
  | 'internships'
  | 'bookmarks'
  | 'profile'
  | 'admin';

interface DashboardViewProps {
  opportunities: Opportunity[];
  studyMaterials: StudyMaterial[];
  freelanceGigs: FreelanceGig[];
  discoveryStatus: DiscoveryStatusPayload | null;
  profile: StudentProfile;
  bookmarksMap: Map<number, BookmarkRecord>;
  searchQuery: string;
  onNavigate: (tab: NavTab) => void;
  onToggleBookmark: (opp: Opportunity) => void;
  onViewDetails: (opp: Opportunity) => void;
  onAddToCalendar: (opp: Opportunity) => void;
  onExternalClick: (opp: Opportunity) => void;
}

export function DashboardView({
  opportunities,
  studyMaterials,
  freelanceGigs,
  discoveryStatus,
  profile,
  bookmarksMap,
  searchQuery,
  onNavigate,
  onToggleBookmark,
  onViewDetails,
  onAddToCalendar,
  onExternalClick,
}: DashboardViewProps) {
  const active = opportunities.filter(
    (o) => o.status !== 'expired' && o.status !== 'closed'
  );

  const freeCertCount = active.filter(
    (o) => o.type === 'certification' && o.isFreeLearning
  ).length;
  const confirmedFreeCertCount = active.filter(
    (o) => o.type === 'certification' && isConfirmedFreeCertificate(o)
  ).length;
  const upcomingHackathons = active.filter((o) => o.type === 'hackathon');
  const upcomingEvents = active.filter((o) => o.type === 'event');
  const openInternships = active.filter((o) => o.type === 'internship');
  const onlineInterviews = active.filter((o) => o.type === 'interview');
  const closingSoon = active
    .filter((o) => o.deadline !== null)
    .sort((a, b) => new Date(a.deadline!).getTime() - new Date(b.deadline!).getTime())
    .slice(0, 6);

  const recommendations = getPersonalizedRecommendations(active, profile, 6);
  const recentlyAdded = active.slice(0, 6);
  const topStudyMaterials = [...studyMaterials]
    .sort((a, b) => b.averageRating - a.averageRating || b.ratingCount - a.ratingCount)
    .slice(0, 3);

  const lastSyncDate = discoveryStatus?.lastSuccessful?.completedAt
    ? new Date(discoveryStatus.lastSuccessful.completedAt).toLocaleString('en-IN', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      })
    : 'Not synced yet';

  const kpis: Array<{
    tab: NavTab;
    label: string;
    value: number;
    sub: string;
  }> = [
    {
      tab: 'certifications',
      label: 'Free Certifications',
      value: freeCertCount,
      sub: `${confirmedFreeCertCount} free cert confirmed`,
    },
    {
      tab: 'study-materials',
      label: 'Study Materials',
      value: studyMaterials.length,
      sub: 'Top-rated CSE guides',
    },
    {
      tab: 'hackathons',
      label: 'Hackathons',
      value: upcomingHackathons.length,
      sub: 'India & International',
    },
    {
      tab: 'events',
      label: 'Events & Workshops',
      value: upcomingEvents.length,
      sub: 'GDG, AWS & Microsoft',
    },
    {
      tab: 'internships',
      label: 'Internships',
      value: openInternships.length,
      sub: 'Fellowships & Roles',
    },
    {
      tab: 'bookmarks',
      label: 'Saved Deadlines',
      value: bookmarksMap.size,
      sub: 'Tracked by you',
    },
  ];

  const careerTools: Array<{
    tab: NavTab;
    icon: typeof FileSearch;
    title: string;
    desc: string;
  }> = [
    {
      tab: 'resume',
      icon: FileSearch,
      title: 'AI Resume Analyzer',
      desc: 'ATS score, missing CSE keywords & rewritten STAR bullets.',
    },
    {
      tab: 'interview-prep',
      icon: GraduationCap,
      title: 'Aptitude & Interview Prep',
      desc: 'Timed aptitude mocks, interview Q&A bank & study guides.',
    },
    {
      tab: 'contests',
      icon: BellRing,
      title: 'Coding Contest Alerts',
      desc: 'Live Codeforces, LeetCode & CodeChef reminders.',
    },
    {
      tab: 'interviews',
      icon: Briefcase,
      title: `Online Interviews (${onlineInterviews.length})`,
      desc: 'Auto-updated virtual hiring drives & mock slots.',
    },
    {
      tab: 'meet',
      icon: Video,
      title: 'Free 1-Hr Study Meet',
      desc: 'Instant shareable video & chat room free for 60 mins.',
    },
  ];

  return (
    <div className="space-y-10">
      {/* Architectural Monochrome Hero Split */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-7 bg-white dark:bg-[#111113] border border-neutral-200/90 dark:border-neutral-800 rounded-2xl p-6 sm:p-8 flex flex-col justify-between shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
          <div>
            <p className="text-[11px] font-mono uppercase tracking-[0.16em] text-neutral-500 dark:text-neutral-400 mb-3">
              CSE B.Tech Studio · Weekly Auto-Updated
            </p>
            <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-[-0.025em] text-neutral-950 dark:text-white leading-[1.1] text-balance">
              UTSARANG{' '}
              <span className="font-devanagari font-normal text-neutral-500 dark:text-neutral-400">
                (उत्सरंग)
              </span>
            </h1>
            <p className="font-display text-base font-medium text-neutral-600 dark:text-neutral-300 mt-1.5">
              Har Mauke Ka Apna Rang.
            </p>
            <p className="text-sm text-neutral-600 dark:text-neutral-400 leading-relaxed mt-3.5 max-w-2xl">
              Claim $5,000+ in student AI model &amp; cloud server credits with complete setup
              playbooks and Reddit guides, explore verified free CSE certifications, track live
              coding contests, audit your resume, and launch 1-hour Study Meet rooms.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 mt-7 pt-5 border-t border-neutral-100 dark:border-neutral-800/80">
            <button
              type="button"
              onClick={() => onNavigate('student-perks')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-neutral-950 hover:bg-neutral-800 text-white dark:bg-white dark:text-neutral-950 dark:hover:bg-neutral-200 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap"
            >
              <KeyRound className="w-4 h-4" aria-hidden="true" />
              <span>AI &amp; Server Student Perks</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('resume')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-white hover:bg-neutral-100 dark:bg-neutral-900 dark:hover:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 text-neutral-900 dark:text-neutral-100 text-xs sm:text-sm font-medium transition-colors whitespace-nowrap"
            >
              <FileSearch className="w-4 h-4 text-neutral-500" aria-hidden="true" />
              <span>AI Resume Analyzer</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('meet')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-white hover:bg-neutral-100 dark:bg-neutral-900 dark:hover:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 text-neutral-900 dark:text-neutral-100 text-xs sm:text-sm font-medium transition-colors whitespace-nowrap"
            >
              <Video className="w-4 h-4 text-neutral-500" aria-hidden="true" />
              <span>1-Hr Study Meet</span>
            </button>
          </div>
        </div>

        <FeaturePhotoSlider
          slides={FEATURE_PHOTO_ALBUMS.dashboard}
          variant="hero"
          heading="UTSARANG Platform Highlights Slideshow"
          className="lg:col-span-5 min-h-[260px]"
          onSlideAction={(slide) => {
            if (slide.targetTab && slide.targetTab !== 'auth' && slide.targetTab !== 'dashboard') {
              onNavigate(slide.targetTab as NavTab);
            }
          }}
        />
      </section>

      {/* Architectural 6-Column Monochrome KPI Strip */}
      <section aria-label="Opportunity statistics">
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {kpis.map((item) => (
            <button
              key={item.tab}
              type="button"
              onClick={() => onNavigate(item.tab)}
              className="text-left rounded-2xl border border-neutral-200/90 dark:border-neutral-800 bg-white dark:bg-[#111113] p-4 hover:border-neutral-400 dark:hover:border-neutral-600 transition-colors"
            >
              <div className="text-[11px] font-medium text-neutral-500 dark:text-neutral-400 truncate">
                {item.label}
              </div>
              <div className="font-mono tabular-nums text-2xl font-bold text-neutral-950 dark:text-white mt-1.5">
                {item.value}
              </div>
              <div className="text-[11px] text-neutral-500 dark:text-neutral-400 mt-1 truncate">
                {item.sub}
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Slideable Photo Showcase Across All 10 Features */}
      <FeatureShowcaseCarousel onNavigate={(tab) => onNavigate(tab)} />

      {/* Featured High-Contrast Obsidian Spotlight: Student AI Models, Cloud Servers & Reddit Guides */}
      <section
        aria-label="Student discounts on AI models and online servers"
        className="rounded-2xl bg-neutral-950 dark:bg-[#141417] text-white border border-neutral-800 p-6 sm:p-7"
      >
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2 max-w-3xl">
            <div className="inline-flex items-center gap-2 text-[11px] font-mono uppercase tracking-[0.16em] text-neutral-400">
              <KeyRound className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Student Discounts · Free Cloud Servers · Paid AI Models · Reddit Fallback</span>
            </div>
            <h2 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-white">
              Unlock $5,000+ in Free AI Models, Cloud VPS Servers &amp; Developer Credits
            </h2>
            <p className="text-xs sm:text-sm text-neutral-400 leading-relaxed">
              Complete step-by-step claim and setup guides for GitHub Student Pack (Copilot Pro free),
              Oracle Always Free 24GB ARM servers, Azure $100 (no card), free paid-model APIs
              (Gemini, GitHub Models, Groq, OpenRouter), plus live Reddit lookup when official docs fall short.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('student-perks')}
            className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-white hover:bg-neutral-200 text-neutral-950 text-xs sm:text-sm font-semibold shrink-0 whitespace-nowrap self-start lg:self-center transition-colors"
          >
            <span>Open Claim &amp; Setup Playbooks</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </section>

      {/* Placement & AI Career Suite Row */}
      <section
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3"
        aria-label="Placement and AI Career Tools"
      >
        {careerTools.map((tool) => {
          const Icon = tool.icon;
          return (
            <button
              key={tool.tab}
              type="button"
              onClick={() => onNavigate(tool.tab)}
              className="text-left p-4 rounded-2xl border border-neutral-200/90 dark:border-neutral-800 bg-white dark:bg-[#111113] hover:border-neutral-400 dark:hover:border-neutral-600 transition-colors space-y-2"
            >
              <div className="inline-flex items-center gap-2 text-xs font-semibold text-neutral-950 dark:text-white">
                <Icon className="w-4 h-4 text-neutral-500 dark:text-neutral-400" aria-hidden="true" />
                <span>{tool.title}</span>
              </div>
              <p className="text-xs text-neutral-500 dark:text-neutral-400 leading-relaxed">
                {tool.desc}
              </p>
            </button>
          );
        })}
      </section>

      {/* Studio Collaboration & Practice Hub */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-4" aria-label="Student collaboration and practice">
        <div className="rounded-2xl border border-neutral-200/90 dark:border-neutral-800 bg-white dark:bg-[#111113] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
              <Users className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Hackathon Teams &amp; Chat</span>
            </div>
            <h2 className="font-display text-base font-bold text-neutral-950 dark:text-white">
              Form a hackathon squad &amp; collaborate live
            </h2>
            <p className="text-xs text-neutral-500 dark:text-neutral-400">
              Recruit teammates by role for SIH, Devfolio, or MLH and coordinate in your team room.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('teams')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-neutral-200 dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-900 dark:text-neutral-100 text-xs font-semibold shrink-0 whitespace-nowrap self-start sm:self-center transition-colors"
          >
            <span>Open Teams</span>
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>

        <div className="rounded-2xl border border-neutral-200/90 dark:border-neutral-800 bg-white dark:bg-[#111113] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
              <Laptop className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Freelance · {freelanceGigs.length} Open Projects</span>
            </div>
            <h2 className="font-display text-base font-bold text-neutral-950 dark:text-white">
              Paid remote CSE projects with clear scope
            </h2>
            <p className="text-xs text-neutral-500 dark:text-neutral-400">
              React, FastAPI, Flutter, AI/RAG, and DevOps gigs with transparent budgets and hours.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('freelance')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-neutral-200 dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-900 dark:text-neutral-100 text-xs font-semibold shrink-0 whitespace-nowrap self-start sm:self-center transition-colors"
          >
            <span>Explore Work</span>
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>

        <div className="rounded-2xl border border-neutral-200/90 dark:border-neutral-800 bg-white dark:bg-[#111113] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
              <MapIcon className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Skill Roadmaps · 5 Placement Tracks</span>
            </div>
            <h2 className="font-display text-base font-bold text-neutral-950 dark:text-white">
              Milestone checklists for DSA, AI/ML &amp; Cloud
            </h2>
            <p className="text-xs text-neutral-500 dark:text-neutral-400">
              Track structured milestones linked directly to free courses and open textbooks.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('roadmaps')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-neutral-200 dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-900 dark:text-neutral-100 text-xs font-semibold shrink-0 whitespace-nowrap self-start sm:self-center transition-colors"
          >
            <span>Roadmaps</span>
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>

        <div className="rounded-2xl border border-neutral-200/90 dark:border-neutral-800 bg-white dark:bg-[#111113] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
              <Zap className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Quizzes &amp; Typing Arena</span>
            </div>
            <h2 className="font-display text-base font-bold text-neutral-950 dark:text-white">
              CS interview sprints &amp; 4-mode Coding Typing Game
            </h2>
            <p className="text-xs text-neutral-500 dark:text-neutral-400">
              Practice OS/DBMS/DSA quizzes or race Code Rain Defense &amp; Syntax Boss Rush.
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0 self-start sm:self-center">
            <button
              type="button"
              onClick={() => onNavigate('quizzes')}
              className="px-3 py-2 rounded-lg border border-neutral-200 dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-900 dark:text-neutral-100 text-xs font-semibold whitespace-nowrap transition-colors"
            >
              Quizzes
            </button>
            <button
              type="button"
              onClick={() => onNavigate('typing')}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-neutral-950 hover:bg-neutral-800 text-white dark:bg-white dark:text-neutral-950 dark:hover:bg-neutral-200 text-xs font-semibold whitespace-nowrap transition-colors"
            >
              <Keyboard className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Typing</span>
            </button>
          </div>
        </div>
      </section>

      {/* Automated Weekly Update Transparency Strip */}
      {discoveryStatus && (
        <section className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-5 py-3.5 rounded-xl bg-white dark:bg-[#111113] border border-neutral-200/90 dark:border-neutral-800 text-xs text-neutral-600 dark:text-neutral-400">
          <div className="flex items-start sm:items-center gap-2.5">
            <RefreshCw className="w-3.5 h-3.5 text-neutral-500 shrink-0 mt-0.5 sm:mt-0" aria-hidden="true" />
            <div>
              <span className="font-semibold text-neutral-950 dark:text-white">
                Weekly Schedule: {discoveryStatus.scheduleDescription}
              </span>
              {' · '}
              <span className="font-mono tabular-nums">Last sync: {lastSyncDate}</span>
              {discoveryStatus.latest?.status === 'failed' && (
                <span className="text-red-600 dark:text-red-400 font-medium">
                  {' '}
                  · Latest automated sync encountered an error.
                </span>
              )}
              {discoveryStatus.isStale && (
                <span className="text-amber-700 dark:text-amber-400 font-medium">
                  {' '}
                  · Sync older than 7 days.
                </span>
              )}
            </div>
          </div>
          <span className="shrink-0 text-neutral-500 font-mono text-[11px]">
            Verified official links prioritized
          </span>
        </section>
      )}

      {/* Search Results Override if active */}
      {searchQuery.trim() !== '' && (
        <section className="space-y-4">
          <div className="flex items-baseline justify-between">
            <h2 className="font-display text-xl font-bold text-neutral-950 dark:text-white">
              Search Results for &ldquo;{searchQuery}&rdquo;
            </h2>
            <span className="text-xs font-mono tabular-nums text-neutral-500 dark:text-neutral-400">
              {active.length} matching opportunities
            </span>
          </div>
          {active.length === 0 ? (
            <div className="p-10 text-center bg-white dark:bg-[#111113] border border-neutral-200 dark:border-neutral-800 rounded-2xl text-sm text-neutral-500 dark:text-neutral-400">
              No active opportunities match &ldquo;{searchQuery}&rdquo;. Try broader terms like Python, AI, Devfolio, or Cloud.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
              {active.slice(0, 9).map((opp) => (
                <OpportunityCard
                  key={opp.id}
                  opportunity={opp}
                  isBookmarked={bookmarksMap.has(opp.id)}
                  trackingStatus={bookmarksMap.get(opp.id)?.trackingStatus}
                  onToggleBookmark={onToggleBookmark}
                  onViewDetails={onViewDetails}
                  onAddToCalendar={onAddToCalendar}
                  onExternalClick={onExternalClick}
                />
              ))}
            </div>
          )}
        </section>
      )}

      {/* Personalized Recommendations */}
      {searchQuery.trim() === '' && (
        <>
          <section className="space-y-4">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <h2 className="font-display text-xl font-bold text-neutral-950 dark:text-white tracking-tight">
                  Personalized for Your CSE Track
                </h2>
                <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
                  Year {profile.btechYear} (Sem {profile.semester}) · {profile.branch} · {profile.skillLevel}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('profile')}
                className="text-xs font-semibold text-neutral-900 dark:text-neutral-200 hover:underline underline-offset-4 whitespace-nowrap"
              >
                Update Interests &amp; Year
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
              {recommendations.map(({ opportunity, reasons }) => (
                <OpportunityCard
                  key={opportunity.id}
                  opportunity={opportunity}
                  isBookmarked={bookmarksMap.has(opportunity.id)}
                  trackingStatus={bookmarksMap.get(opportunity.id)?.trackingStatus}
                  matchReasons={reasons}
                  onToggleBookmark={onToggleBookmark}
                  onViewDetails={onViewDetails}
                  onAddToCalendar={onAddToCalendar}
                  onExternalClick={onExternalClick}
                />
              ))}
            </div>
          </section>

          {/* Most-Rated Free Study Materials Spotlight */}
          {topStudyMaterials.length > 0 && (
            <section className="space-y-4">
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                  <h2 className="font-display text-xl font-bold text-neutral-950 dark:text-white tracking-tight">
                    Most-Rated Free Study Materials
                  </h2>
                  <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
                    Highest-rated open-access CSE textbooks, DSA sheets, and university lectures
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('study-materials')}
                  className="text-xs font-semibold text-neutral-900 dark:text-neutral-200 hover:underline underline-offset-4 whitespace-nowrap"
                >
                  Browse All {studyMaterials.length} Resources
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                {topStudyMaterials.map((item) => (
                  <article
                    key={item.id}
                    className="flex flex-col justify-between bg-white dark:bg-[#111113] border border-neutral-200/90 dark:border-neutral-800 rounded-2xl p-5 hover:border-neutral-400 dark:hover:border-neutral-600 transition-colors"
                  >
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between gap-2 text-[11px]">
                        <span className="font-mono uppercase tracking-wider text-neutral-500 dark:text-neutral-400 truncate">
                          {item.subject}
                        </span>
                        <span className="inline-flex items-center gap-1 font-mono tabular-nums font-semibold text-neutral-900 dark:text-neutral-100 shrink-0">
                          <Star
                            className="w-3.5 h-3.5 text-neutral-900 dark:text-white fill-current"
                            aria-hidden="true"
                          />
                          {item.averageRating.toFixed(1)}
                          <span className="text-neutral-400 font-normal">({item.ratingCount})</span>
                        </span>
                      </div>

                      <div>
                        <h3 className="font-display text-base font-bold text-neutral-950 dark:text-white leading-snug">
                          {item.title}
                        </h3>
                        <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
                          {item.author} · {item.format}
                        </p>
                      </div>

                      <p className="text-xs text-neutral-600 dark:text-neutral-300 leading-relaxed line-clamp-2">
                        {item.description}
                      </p>
                    </div>

                    <div className="mt-4 pt-3 border-t border-neutral-100 dark:border-neutral-800 flex items-center justify-between gap-2 text-xs">
                      <span className="font-medium text-emerald-700 dark:text-emerald-400">
                        100% Free
                      </span>
                      <a
                        href={sanitizeExternalUrl(item.resourceUrl)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 font-semibold text-neutral-950 dark:text-white hover:underline underline-offset-4 whitespace-nowrap"
                      >
                        <span>Open Resource</span>
                        <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                      </a>
                    </div>
                  </article>
                ))}
              </div>
            </section>
          )}

          {/* Upcoming Registration Deadlines Table */}
          <section className="space-y-4">
            <div className="flex items-end justify-between gap-3">
              <div>
                <h2 className="font-display text-xl font-bold text-neutral-950 dark:text-white tracking-tight">
                  Upcoming Registration Deadlines
                </h2>
                <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
                  Sorted chronologically so you never miss a cutoff
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('hackathons')}
                className="text-xs font-semibold text-neutral-900 dark:text-neutral-200 hover:underline underline-offset-4 whitespace-nowrap"
              >
                View All Hackathons
              </button>
            </div>

            <div className="bg-white dark:bg-[#111113] border border-neutral-200/90 dark:border-neutral-800 rounded-2xl overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-neutral-200 dark:border-neutral-800 bg-neutral-50/80 dark:bg-neutral-900/60 text-[11px] font-mono uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
                    <th className="py-3 px-4 font-semibold">Opportunity</th>
                    <th className="py-3 px-4 font-semibold">Type</th>
                    <th className="py-3 px-4 font-semibold">Platform</th>
                    <th className="py-3 px-4 font-semibold">Deadline</th>
                    <th className="py-3 px-4 font-semibold text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800/80">
                  {closingSoon.map((opp) => (
                    <tr
                      key={opp.id}
                      className="hover:bg-neutral-50 dark:hover:bg-neutral-900/40 transition-colors"
                    >
                      <td className="py-3 px-4 font-medium text-neutral-900 dark:text-neutral-100 max-w-xs truncate">
                        <button
                          type="button"
                          onClick={() => onViewDetails(opp)}
                          className="hover:underline underline-offset-4 text-left truncate max-w-full"
                        >
                          {opp.title}
                        </button>
                      </td>
                      <td className="py-3 px-4 capitalize text-xs font-mono text-neutral-600 dark:text-neutral-400 whitespace-nowrap">
                        {opp.type}
                      </td>
                      <td className="py-3 px-4 text-neutral-600 dark:text-neutral-400 whitespace-nowrap">
                        {opp.sourcePlatform}
                      </td>
                      <td className="py-3 px-4 font-mono tabular-nums whitespace-nowrap text-xs">
                        <span
                          className={
                            opp.status === 'closing_soon'
                              ? 'text-amber-700 dark:text-amber-400 font-semibold inline-flex items-center gap-1'
                              : 'text-neutral-700 dark:text-neutral-300 inline-flex items-center gap-1'
                          }
                        >
                          <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                          {formatDeadlineRelative(opp.deadline)}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => onAddToCalendar(opp)}
                            aria-label={`Add ${opp.title} deadline to calendar`}
                            className="p-1.5 rounded text-neutral-500 hover:text-neutral-950 dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-neutral-800"
                          >
                            <CalendarPlus className="w-4 h-4" aria-hidden="true" />
                          </button>
                          <a
                            href={sanitizeExternalUrl(opp.registrationUrl)}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={() => onExternalClick(opp)}
                            className="inline-flex items-center gap-1 text-xs font-semibold text-neutral-950 dark:text-white hover:underline underline-offset-4"
                          >
                            <span>Register</span>
                            <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                          </a>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* Recently Added */}
          <section className="space-y-4">
            <div className="flex items-end justify-between gap-3">
              <div>
                <h2 className="font-display text-xl font-bold text-neutral-950 dark:text-white tracking-tight">
                  Recently Added Opportunities
                </h2>
                <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
                  Latest additions across certifications, hackathons, workshops, and internships
                </p>
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
              {recentlyAdded.map((opp) => (
                <OpportunityCard
                  key={opp.id}
                  opportunity={opp}
                  isBookmarked={bookmarksMap.has(opp.id)}
                  trackingStatus={bookmarksMap.get(opp.id)?.trackingStatus}
                  onToggleBookmark={onToggleBookmark}
                  onViewDetails={onViewDetails}
                  onAddToCalendar={onAddToCalendar}
                  onExternalClick={onExternalClick}
                />
              ))}
            </div>
          </section>

          <TopRatedResourcesSection
            featureKey="home"
            title="Top-Rated Free Resources Across Every Feature"
            subtitle="Filter highest-rated tools, sheets, textbooks, and portals across all UTSARANG sections."
            showFeatureFilter={true}
          />
        </>
      )}
    </div>
  );
}
