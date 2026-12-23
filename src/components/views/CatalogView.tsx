import { useMemo, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import type {
  BookmarkRecord,
  Opportunity,
  OpportunityFilters,
  OpportunityType,
  VerificationStatus,
} from '../../types/opportunity.ts';
import {
  CERTIFICATION_CATEGORIES,
  EVENT_CATEGORIES,
  filterOpportunities,
  HACKATHON_PLATFORMS,
} from '../../utils/opportunityLogic.ts';
import { OpportunityCard } from '../OpportunityCard.tsx';
import { FeaturePhotoSlider } from '../FeaturePhotoSlider.tsx';
import { FEATURE_PHOTO_ALBUMS } from '../../utils/featureSlidesData.ts';
import { TopRatedResourcesSection } from '../TopRatedResourcesSection.tsx';

interface CatalogViewProps {
  sectionType: OpportunityType;
  opportunities: Opportunity[];
  bookmarksMap: Map<number, BookmarkRecord>;
  searchQuery: string;
  onToggleBookmark: (opp: Opportunity) => void;
  onViewDetails: (opp: Opportunity) => void;
  onAddToCalendar: (opp: Opportunity) => void;
  onExternalClick: (opp: Opportunity) => void;
}

const SECTION_META: Record<
  OpportunityType,
  {
    title: string;
    subtitle: string;
    eyebrow: string;
    imageUrl?: string;
    imageAlt?: string;
    caption?: string;
  }
> = {
  certification: {
    eyebrow: 'Verified Free Learning · 15 CSE Tracks',
    title: 'Free Certification Finder',
    subtitle:
      'Curated CSE courses across 15 core engineering tracks. Courses are never labeled as offering a free certificate unless explicitly confirmed by the provider.',
    imageUrl: '/src/assets/images/utsarang_cert_workspace_1796963860291.jpg',
    imageAlt: 'Minimalist CSE student study desk with laptop and architecture diagrams',
    caption: 'Strict certificate transparency · Free learning vs. confirmed free certificate',
  },
  hackathon: {
    eyebrow: 'Live Engineering Sprints · India & Global',
    title: 'Hackathon Discovery',
    subtitle:
      'Live engineering hackathons from Devfolio, Unstop, HackerEarth, Devpost, MLH, Smart India Hackathon, Hack2skill, DoraHacks, and university pages.',
    imageUrl: '/src/assets/images/utsarang_hackathon_studio_1796963860819.jpg',
    imageAlt: 'University students collaborating during a software hackathon',
    caption: 'Verified platforms · Prize pools listed only when officially confirmed',
  },
  event: {
    eyebrow: 'Community Tech Sessions · Free Events Prioritized',
    title: 'Free Technical Events & Workshops',
    subtitle:
      'AI/ML workshops, Google Developer Groups, AWS & cloud labs, Microsoft technical events, cybersecurity webinars, college fests, and coding contests.',
  },
  internship: {
    eyebrow: 'Career Launchpad · Fellowships & Mentorships',
    title: 'Internships & Student Programs',
    subtitle:
      'Undergraduate summer research fellowships, open-source mentorship programs (GSoC, LFX), and official student developer opportunities for CSE B.Tech.',
  },
  interview: {
    eyebrow: 'Auto-Updated Weekly · Virtual Hiring & Mock Drives',
    title: 'Online Interview Opportunities',
    subtitle:
      'Currently open online hiring assessments, virtual campus interview drives (TCS NQT, Infosys HackWithInfy, Amazon WoW, HackerEarth, Unstop), and free peer mock interviews—automatically refreshed weekly.',
  },
};

export function CatalogView({
  sectionType,
  opportunities,
  bookmarksMap,
  searchQuery,
  onToggleBookmark,
  onViewDetails,
  onAddToCalendar,
  onExternalClick,
}: CatalogViewProps) {
  const [category, setCategory] = useState('All');
  const [difficulty, setDifficulty] = useState('All');
  const [duration, setDuration] = useState('All');
  const [mode, setMode] = useState('All');
  const [region, setRegion] = useState('All');
  const [freeLearningOnly, setFreeLearningOnly] = useState(false);
  const [freeCertificateOnly, setFreeCertificateOnly] = useState(false);
  const [freeRegistrationOnly, setFreeRegistrationOnly] = useState(false);
  const [verifiedPrizeOnly, setVerifiedPrizeOnly] = useState(false);
  const [upcomingDeadlinesOnly, setUpcomingDeadlinesOnly] = useState(false);
  const [verificationFilter, setVerificationFilter] = useState<'all' | VerificationStatus>('all');

  const meta = SECTION_META[sectionType];
  const albumKey =
    sectionType === 'certification'
      ? 'certifications'
      : sectionType === 'hackathon'
      ? 'hackathons'
      : sectionType === 'event'
      ? 'events'
      : sectionType === 'internship'
      ? 'internships'
      : 'interviews';

  const categoryOptions = useMemo(() => {
    if (sectionType === 'certification') return ['All', ...CERTIFICATION_CATEGORIES];
    if (sectionType === 'event') return ['All', ...EVENT_CATEGORIES];
    const dynamic = Array.from(
      new Set(opportunities.filter((o) => o.type === sectionType).map((o) => o.category))
    ).sort();
    return ['All', ...dynamic];
  }, [sectionType, opportunities]);

  const filters: OpportunityFilters = useMemo(
    () => ({
      type: sectionType,
      search: searchQuery,
      category,
      difficulty,
      duration,
      mode,
      region,
      freeLearningOnly,
      freeCertificateOnly,
      freeRegistrationOnly,
      verifiedPrizeOnly,
      upcomingDeadlinesOnly,
      verificationFilter,
      includeExpired: false,
    }),
    [
      sectionType,
      searchQuery,
      category,
      difficulty,
      duration,
      mode,
      region,
      freeLearningOnly,
      freeCertificateOnly,
      freeRegistrationOnly,
      verifiedPrizeOnly,
      upcomingDeadlinesOnly,
      verificationFilter,
    ]
  );

  const filtered = useMemo(
    () => filterOpportunities(opportunities, filters),
    [opportunities, filters]
  );

  const resetFilters = () => {
    setCategory('All');
    setDifficulty('All');
    setDuration('All');
    setMode('All');
    setRegion('All');
    setFreeLearningOnly(false);
    setFreeCertificateOnly(false);
    setFreeRegistrationOnly(false);
    setVerifiedPrizeOnly(false);
    setUpcomingDeadlinesOnly(false);
    setVerificationFilter('all');
  };

  const hasActiveFilters =
    category !== 'All' ||
    difficulty !== 'All' ||
    duration !== 'All' ||
    mode !== 'All' ||
    region !== 'All' ||
    freeLearningOnly ||
    freeCertificateOnly ||
    freeRegistrationOnly ||
    verifiedPrizeOnly ||
    upcomingDeadlinesOnly ||
    verificationFilter !== 'all';

  return (
    <div className="space-y-6">
      {/* Architectural Monochrome Section Header + 3-Photo Slideable Showcase */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-7 bg-white dark:bg-[#111113] border border-neutral-200/90 dark:border-neutral-800 rounded-2xl p-6 sm:p-7 flex flex-col justify-between">
          <div>
            <p className="text-[11px] font-mono uppercase tracking-[0.15em] text-neutral-500 dark:text-neutral-400 mb-2">
              {meta.eyebrow}
            </p>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-neutral-950 dark:text-white tracking-tight">
              {meta.title}
            </h1>
            <p className="text-sm text-neutral-600 dark:text-neutral-400 leading-relaxed mt-2 max-w-3xl">
              {meta.subtitle}
            </p>
          </div>
          {sectionType === 'hackathon' && (
            <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-4 pt-3 border-t border-neutral-100 dark:border-neutral-800">
              Tracked sources: {HACKATHON_PLATFORMS.join(' · ')}
            </p>
          )}
          {sectionType === 'certification' && (
            <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-4 pt-3 border-t border-neutral-100 dark:border-neutral-800">
              Showing{' '}
              <span className="font-mono tabular-nums font-bold text-neutral-950 dark:text-white">
                {filtered.length}
              </span>{' '}
              active courses across 15 CSE specializations
            </p>
          )}
          {sectionType === 'interview' && (
            <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-4 pt-3 border-t border-neutral-100 dark:border-neutral-800">
              Auto-sync active: New online hiring assessments &amp; virtual interviews are discovered every Monday at 08:00 IST and expired drives are archived automatically.
            </p>
          )}
        </div>

        <FeaturePhotoSlider
          slides={FEATURE_PHOTO_ALBUMS[albumKey]}
          variant="hero"
          heading={`${meta.title} Photo Slideshow`}
          className="lg:col-span-5 min-h-[210px]"
        />
      </section>

      {/* Filter Bar */}
      <section
        aria-label="Opportunity filters"
        className="bg-white dark:bg-[#111113] border border-neutral-200/90 dark:border-neutral-800 rounded-2xl p-4 sm:p-5 space-y-4"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {/* Category select */}
          <div>
            <label
              htmlFor="filter-category"
              className="block text-xs font-medium text-zinc-500 dark:text-zinc-400 mb-1"
            >
              Category
            </label>
            <select
              id="filter-category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-sm text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-indigo-600"
            >
              {categoryOptions.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          {/* Certification-specific Difficulty & Duration */}
          {(sectionType === 'certification' || sectionType === 'internship') && (
            <div>
              <label
                htmlFor="filter-difficulty"
                className="block text-xs font-medium text-zinc-500 dark:text-zinc-400 mb-1"
              >
                Difficulty Level
              </label>
              <select
                id="filter-difficulty"
                value={difficulty}
                onChange={(e) => setDifficulty(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-sm text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-indigo-600"
              >
                <option value="All">All Levels</option>
                <option value="Beginner">Beginner</option>
                <option value="Intermediate">Intermediate</option>
                <option value="Advanced">Advanced</option>
              </select>
            </div>
          )}

          {sectionType === 'certification' && (
            <div>
              <label
                htmlFor="filter-duration"
                className="block text-xs font-medium text-zinc-500 dark:text-zinc-400 mb-1"
              >
                Course Duration
              </label>
              <select
                id="filter-duration"
                value={duration}
                onChange={(e) => setDuration(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-sm text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-indigo-600"
              >
                <option value="All">Any Duration</option>
                <option value="Under 10 hrs">Under 10 hours</option>
                <option value="10–35 hrs">10–35 hours</option>
                <option value="35+ hrs / Multi-week">35+ hours / Multi-week</option>
              </select>
            </div>
          )}

          {/* Mode & Region for Hackathons / Events / Internships */}
          {sectionType !== 'certification' && (
            <>
              <div>
                <label
                  htmlFor="filter-mode"
                  className="block text-xs font-medium text-zinc-500 dark:text-zinc-400 mb-1"
                >
                  Mode
                </label>
                <select
                  id="filter-mode"
                  value={mode}
                  onChange={(e) => setMode(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-sm text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-indigo-600"
                >
                  <option value="All">All Modes</option>
                  <option value="Online">Online</option>
                  <option value="Offline">Offline</option>
                  <option value="Hybrid">Hybrid</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="filter-region"
                  className="block text-xs font-medium text-zinc-500 dark:text-zinc-400 mb-1"
                >
                  Region
                </label>
                <select
                  id="filter-region"
                  value={region}
                  onChange={(e) => setRegion(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-sm text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-indigo-600"
                >
                  <option value="All">All Regions</option>
                  <option value="India">India</option>
                  <option value="International">International</option>
                  <option value="Global">Global</option>
                </select>
              </div>
            </>
          )}

          {/* Verification Source Filter */}
          <div>
            <label
              htmlFor="filter-verification"
              className="block text-xs font-medium text-zinc-500 dark:text-zinc-400 mb-1"
            >
              Listing Source
            </label>
            <select
              id="filter-verification"
              value={verificationFilter}
              onChange={(e) =>
                setVerificationFilter(e.target.value as 'all' | VerificationStatus)
              }
              className="w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-sm text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-indigo-600"
            >
              <option value="all">All Active Listings</option>
              <option value="verified">Verified Official Only</option>
              <option value="pending_review">Auto-Discovered (Pending)</option>
              <option value="demo">Sample / Demo Only</option>
            </select>
          </div>
        </div>

        {/* Interactive Toggle Buttons Row */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-neutral-100 dark:border-neutral-800">
          <div className="flex flex-wrap items-center gap-2">
            {sectionType === 'certification' && (
              <>
                <button
                  type="button"
                  onClick={() => setFreeLearningOnly((v) => !v)}
                  aria-pressed={freeLearningOnly}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap ${
                    freeLearningOnly
                      ? 'bg-neutral-950 text-white border-neutral-950 dark:bg-white dark:text-neutral-950 dark:border-white'
                      : 'bg-white dark:bg-neutral-950 text-neutral-700 dark:text-neutral-300 border-neutral-200 dark:border-neutral-800 hover:border-neutral-400'
                  }`}
                >
                  Free Courses Only
                </button>
                <button
                  type="button"
                  onClick={() => setFreeCertificateOnly((v) => !v)}
                  aria-pressed={freeCertificateOnly}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap ${
                    freeCertificateOnly
                      ? 'bg-neutral-950 text-white border-neutral-950 dark:bg-white dark:text-neutral-950 dark:border-white'
                      : 'bg-white dark:bg-neutral-950 text-neutral-700 dark:text-neutral-300 border-neutral-200 dark:border-neutral-800 hover:border-neutral-400'
                  }`}
                >
                  Confirmed Free Certificate Only
                </button>
              </>
            )}

            {sectionType === 'hackathon' && (
              <>
                <button
                  type="button"
                  onClick={() => setFreeRegistrationOnly((v) => !v)}
                  aria-pressed={freeRegistrationOnly}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap ${
                    freeRegistrationOnly
                      ? 'bg-neutral-950 text-white border-neutral-950 dark:bg-white dark:text-neutral-950 dark:border-white'
                      : 'bg-white dark:bg-neutral-950 text-neutral-700 dark:text-neutral-300 border-neutral-200 dark:border-neutral-800 hover:border-neutral-400'
                  }`}
                >
                  Free Registration
                </button>
                <button
                  type="button"
                  onClick={() => setVerifiedPrizeOnly((v) => !v)}
                  aria-pressed={verifiedPrizeOnly}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap ${
                    verifiedPrizeOnly
                      ? 'bg-neutral-950 text-white border-neutral-950 dark:bg-white dark:text-neutral-950 dark:border-white'
                      : 'bg-white dark:bg-neutral-950 text-neutral-700 dark:text-neutral-300 border-neutral-200 dark:border-neutral-800 hover:border-neutral-400'
                  }`}
                >
                  Verified Prize Pool
                </button>
                <button
                  type="button"
                  onClick={() => setUpcomingDeadlinesOnly((v) => !v)}
                  aria-pressed={upcomingDeadlinesOnly}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap ${
                    upcomingDeadlinesOnly
                      ? 'bg-neutral-950 text-white border-neutral-950 dark:bg-white dark:text-neutral-950 dark:border-white'
                      : 'bg-white dark:bg-neutral-950 text-neutral-700 dark:text-neutral-300 border-neutral-200 dark:border-neutral-800 hover:border-neutral-400'
                  }`}
                >
                  Closing Within 30 Days
                </button>
              </>
            )}

            {sectionType === 'event' && (
              <>
                <button
                  type="button"
                  onClick={() => setFreeRegistrationOnly((v) => !v)}
                  aria-pressed={freeRegistrationOnly}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap ${
                    freeRegistrationOnly
                      ? 'bg-neutral-950 text-white border-neutral-950 dark:bg-white dark:text-neutral-950 dark:border-white'
                      : 'bg-white dark:bg-neutral-950 text-neutral-700 dark:text-neutral-300 border-neutral-200 dark:border-neutral-800 hover:border-neutral-400'
                  }`}
                >
                  Free Events Only
                </button>
                <button
                  type="button"
                  onClick={() => setUpcomingDeadlinesOnly((v) => !v)}
                  aria-pressed={upcomingDeadlinesOnly}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap ${
                    upcomingDeadlinesOnly
                      ? 'bg-neutral-950 text-white border-neutral-950 dark:bg-white dark:text-neutral-950 dark:border-white'
                      : 'bg-white dark:bg-neutral-950 text-neutral-700 dark:text-neutral-300 border-neutral-200 dark:border-neutral-800 hover:border-neutral-400'
                  }`}
                >
                  Upcoming Within 30 Days
                </button>
              </>
            )}

            {(sectionType === 'internship' || sectionType === 'interview') && (
              <>
                <button
                  type="button"
                  onClick={() => setFreeRegistrationOnly((v) => !v)}
                  aria-pressed={freeRegistrationOnly}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap ${
                    freeRegistrationOnly
                      ? 'bg-neutral-950 text-white border-neutral-950 dark:bg-white dark:text-neutral-950 dark:border-white'
                      : 'bg-white dark:bg-neutral-950 text-neutral-700 dark:text-neutral-300 border-neutral-200 dark:border-neutral-800 hover:border-neutral-400'
                  }`}
                >
                  Free Registration
                </button>
                <button
                  type="button"
                  onClick={() => setUpcomingDeadlinesOnly((v) => !v)}
                  aria-pressed={upcomingDeadlinesOnly}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap ${
                    upcomingDeadlinesOnly
                      ? 'bg-neutral-950 text-white border-neutral-950 dark:bg-white dark:text-neutral-950 dark:border-white'
                      : 'bg-white dark:bg-neutral-950 text-neutral-700 dark:text-neutral-300 border-neutral-200 dark:border-neutral-800 hover:border-neutral-400'
                  }`}
                >
                  Open Deadlines (30d)
                </button>
              </>
            )}
          </div>

          <div className="flex items-center gap-3 text-xs text-neutral-500 dark:text-neutral-400">
            <span className="font-mono tabular-nums">{filtered.length} results</span>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex items-center gap-1 text-neutral-950 dark:text-white font-semibold hover:underline whitespace-nowrap"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Reset filters</span>
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Results Grid or Empty State */}
      {filtered.length === 0 ? (
        <div className="bg-white dark:bg-[#111113] border border-neutral-200 dark:border-neutral-800 rounded-2xl p-12 text-center space-y-3">
          <h2 className="font-display text-lg font-semibold text-neutral-950 dark:text-white">
            No matching {sectionType}s found
          </h2>
          <p className="text-sm text-neutral-500 dark:text-neutral-400 max-w-md mx-auto">
            Try widening your category, region, or certificate criteria to view more active opportunities.
          </p>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="mt-2 px-4 py-2 rounded-lg bg-neutral-950 hover:bg-neutral-800 text-white dark:bg-white dark:text-neutral-950 text-xs font-semibold transition-colors"
            >
              Clear All Filters
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filtered.map((opp) => (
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

      <TopRatedResourcesSection
        featureKey={
          sectionType === 'certification'
            ? 'certifications'
            : sectionType === 'hackathon'
              ? 'hackathons'
              : sectionType === 'interview'
                ? 'interviews'
                : sectionType === 'internship'
                  ? 'internships'
                  : 'events'
        }
      />
    </div>
  );
}
