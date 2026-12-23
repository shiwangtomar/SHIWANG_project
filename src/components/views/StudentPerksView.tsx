import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowUpRight,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Circle,
  CreditCard,
  Globe,
  Loader2,
  MessageSquare,
  RefreshCw,
  Search,
  Server,
  ShieldCheck,
  Sparkles,
  Terminal,
} from 'lucide-react';
import {
  fetchStudentPerks,
  researchStudentPerkWithReddit,
  syncRedditStudentPerks,
  updateStudentPerkClaim,
  type StudentPerkClaimRecord,
  type StudentPerkResearchResponse,
} from '../../lib/api.ts';
import {
  filterStudentPerks,
  sanitizeRedditPermalink,
  STUDENT_PERK_PLAYBOOKS,
  type RedditPerkThreadItem,
  type StudentPerkCategory,
  type StudentPerkPlaybook,
  type StudentPerksSummary,
} from '../../utils/studentPerksData.ts';
import { sanitizeExternalUrl } from '../../utils/opportunityLogic.ts';
import { FeaturePhotoSlider } from '../FeaturePhotoSlider.tsx';
import { FEATURE_PHOTO_ALBUMS } from '../../utils/featureSlidesData.ts';
import { TopRatedResourcesSection } from '../TopRatedResourcesSection.tsx';

interface StudentPerksViewProps {
  onShowToast: (msg: string) => void;
}

const CATEGORY_TABS: Array<{ id: 'all' | StudentPerkCategory; label: string }> = [
  { id: 'all', label: 'All Playbooks' },
  { id: 'ai-models', label: 'AI Models & Pro Plans' },
  { id: 'cloud-servers', label: 'Cloud Servers & VPS' },
  { id: 'dev-tools', label: 'Pro IDEs & Tools' },
  { id: 'hosting-domains', label: 'Domains & Hosting' },
];

const QUICK_REDDIT_RESEARCH = [
  'Claude Pro / API student credits',
  'Cursor Pro student discount India',
  'Oracle Cloud Always Free ARM VPS',
  'OpenAI / DeepSeek free API setup',
  'Hetzner / DigitalOcean student credits',
];

export function StudentPerksView({ onShowToast }: StudentPerksViewProps) {
  const [playbooks, setPlaybooks] = useState<StudentPerkPlaybook[]>(STUDENT_PERK_PLAYBOOKS);
  const [claims, setClaims] = useState<StudentPerkClaimRecord[]>([]);
  const [redditThreads, setRedditThreads] = useState<RedditPerkThreadItem[]>([]);
  const [summary, setSummary] = useState<StudentPerksSummary | null>(null);
  const [loading, setLoading] = useState(true);

  // Filters & interactive expansion
  const [category, setCategory] = useState<'all' | StudentPerkCategory>('all');
  const [noCardOnly, setNoCardOnly] = useState(false);
  const [noEduOnly, setNoEduOnly] = useState(false);
  const [search, setSearch] = useState('');
  const [expandedSlug, setExpandedSlug] = useState<string | null>('github-student-developer-pack');
  const [savingSlug, setSavingSlug] = useState<string | null>(null);

  // Live Reddit sync & custom AI+Reddit tool lookup
  const [syncingReddit, setSyncingReddit] = useState(false);
  const [researchQuery, setResearchQuery] = useState('');
  const [researching, setResearching] = useState(false);
  const [researchResult, setResearchResult] = useState<StudentPerkResearchResponse | null>(null);
  const [researchError, setResearchError] = useState<string | null>(null);

  const loadPerks = useCallback(async () => {
    setLoading(true);
    try {
      const data = await fetchStudentPerks();
      setPlaybooks(data.playbooks);
      setClaims(data.claims);
      setRedditThreads(data.redditThreads);
      setSummary(data.summary);
    } catch {
      // Keep bundled playbooks visible even if network blips
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadPerks();
  }, [loadPerks]);

  const claimMap = useMemo(() => {
    const map = new Map<string, StudentPerkClaimRecord>();
    for (const c of claims) {
      map.set(c.perkSlug, c);
    }
    return map;
  }, [claims]);

  const filteredPlaybooks = useMemo(
    () =>
      filterStudentPerks(playbooks, {
        category,
        noCardOnly,
        noEduOnly,
        search,
      }),
    [playbooks, category, noCardOnly, noEduOnly, search]
  );

  const handleToggleClaim = async (perk: StudentPerkPlaybook) => {
    setSavingSlug(perk.slug);
    try {
      const res = await updateStudentPerkClaim({ perkSlug: perk.slug, action: 'toggle' });
      setClaims(res.claims);
      setSummary(res.summary);
      const isNowClaimed = res.claims.some(
        (c) => c.perkSlug === perk.slug && c.status === 'claimed'
      );
      onShowToast(
        isNowClaimed
          ? `Marked "${perk.title}" as claimed (+$${perk.estimatedValueUsd} value unlocked).`
          : `Moved "${perk.title}" back to in progress.`
      );
    } catch (err) {
      onShowToast(err instanceof Error ? err.message : 'Unable to save perk status.');
    } finally {
      setSavingSlug(null);
    }
  };

  const handleToggleStep = async (perkSlug: string, stepIndex: number) => {
    try {
      const res = await updateStudentPerkClaim({
        perkSlug,
        action: 'toggle_step',
        stepIndex,
      });
      setClaims(res.claims);
      setSummary(res.summary);
    } catch (err) {
      onShowToast(err instanceof Error ? err.message : 'Unable to save step checklist.');
    }
  };

  const handleSyncReddit = async () => {
    setSyncingReddit(true);
    try {
      const res = await syncRedditStudentPerks();
      setRedditThreads(res.threads);
      onShowToast(
        res.liveRedditFetched
          ? `Synced ${res.syncedCount} live Reddit discussions for student credits & AI models.`
          : 'Loaded verified Reddit community threads.'
      );
    } catch (err) {
      onShowToast(err instanceof Error ? err.message : 'Reddit sync failed.');
    } finally {
      setSyncingReddit(false);
    }
  };

  const handleResearchSubmit = async (customQuery?: string) => {
    const q = (customQuery ?? researchQuery).trim();
    if (q.length < 2) {
      setResearchError('Enter an AI model, cloud server, or developer tool to look up.');
      return;
    }
    if (customQuery) setResearchQuery(customQuery);
    setResearchError(null);
    setResearching(true);
    try {
      const res = await researchStudentPerkWithReddit(q);
      setResearchResult(res);
      onShowToast(
        res.usedRedditFallback
          ? `Found live Reddit tips + complete setup guide for "${res.guide.toolName}".`
          : `Generated complete student claim & setup guide for "${res.guide.toolName}".`
      );
    } catch (err) {
      setResearchError(err instanceof Error ? err.message : 'Lookup failed. Please try again.');
    } finally {
      setResearching(false);
    }
  };

  const totalValue = summary?.totalEstimatedValueUsd ?? 5329;
  const claimedValue = summary?.claimedValueUsd ?? 0;
  const claimedCount = summary?.claimedCount ?? 0;
  const noCardCount = summary?.noCardCount ?? 6;

  return (
    <div className="space-y-8">
      {/* Editorial Architectural Header */}
      <section className="rounded-2xl bg-white dark:bg-[#111113] border border-neutral-200/90 dark:border-neutral-800 p-7 sm:p-9 shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="space-y-2.5 max-w-2xl">
            <div className="text-xs font-medium text-neutral-500 dark:text-neutral-400">
              Student Perks &amp; Cloud Credits · Official Guides + Reddit Community Fallback
            </div>
            <h1 className="font-display text-2xl sm:text-4xl font-semibold tracking-tight text-neutral-950 dark:text-white text-balance">
              Free AI Models, Cloud Servers &amp; Student Discounts
            </h1>
            <p className="text-sm sm:text-[15px] text-neutral-600 dark:text-neutral-400 leading-relaxed">
              Complete step-by-step playbooks to verify your B.Tech student status (with or without a
              .edu email), claim free cloud server credits, access paid frontier AI models legally at
              zero cost, and search Reddit when official details are unclear.
            </p>
          </div>

          <div className="grid grid-cols-3 gap-6 pt-4 lg:pt-0 border-t lg:border-t-0 lg:border-l border-neutral-200 dark:border-neutral-800 lg:pl-7 shrink-0">
            <div>
              <div className="text-xs text-neutral-500 dark:text-neutral-400">Total Value</div>
              <div className="font-mono tabular-nums text-2xl font-semibold text-neutral-950 dark:text-white mt-0.5">
                ${totalValue.toLocaleString()}+
              </div>
            </div>
            <div>
              <div className="text-xs text-neutral-500 dark:text-neutral-400">Claimed</div>
              <div className="font-mono tabular-nums text-2xl font-semibold text-neutral-950 dark:text-white mt-0.5">
                ${claimedValue.toLocaleString()}
              </div>
              <div className="text-[11px] font-mono tabular-nums text-neutral-500 dark:text-neutral-400">
                {claimedCount} of {playbooks.length}
              </div>
            </div>
            <div>
              <div className="text-xs text-neutral-500 dark:text-neutral-400">No Card Needed</div>
              <div className="font-mono tabular-nums text-2xl font-semibold text-neutral-950 dark:text-white mt-0.5">
                {noCardCount}
              </div>
              <div className="text-[11px] text-neutral-500 dark:text-neutral-400">playbooks</div>
            </div>
          </div>
        </div>
      </section>

      {/* Slideable Feature Photo Gallery */}
      <FeaturePhotoSlider
        slides={FEATURE_PHOTO_ALBUMS['student-perks']}
        variant="gallery"
        heading="AI Models, Cloud Servers & Reddit Setup Slides"
      />

      {/* Live Reddit + AI Tool Discount & Setup Finder */}
      <section className="rounded-2xl bg-white dark:bg-[#111113] border border-neutral-200/90 dark:border-neutral-800 p-6 sm:p-7 space-y-5 shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-semibold text-neutral-950 dark:text-white">
              Lookup Any AI Model or Server (Checks Official Docs &amp; Reddit)
            </h2>
            <p className="text-xs sm:text-sm text-neutral-600 dark:text-neutral-400 mt-0.5">
              Can&rsquo;t find a student discount online? Search any paid AI model, API, or VPS and
              we&rsquo;ll pull real Reddit threads (r/Btechtards, r/developersIndia, r/LocalLLaMA,
              r/selfhosted) and build a complete claim &amp; setup guide.
            </p>
          </div>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void handleResearchSubmit();
          }}
          className="flex flex-col sm:flex-row gap-2.5"
        >
          <div className="relative flex-1">
            <Search
              className="w-4 h-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <label htmlFor="perk-research-input" className="sr-only">
              Search any AI model, cloud server, or developer tool
            </label>
            <input
              id="perk-research-input"
              type="text"
              value={researchQuery}
              onChange={(e) => setResearchQuery(e.target.value)}
              placeholder="e.g., Claude Pro, Cursor Pro, Oracle Cloud VPS, AWS Activate, OpenRouter..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50/70 dark:bg-neutral-950 text-sm text-neutral-950 dark:text-neutral-100 placeholder:text-neutral-400 focus:outline-none focus:ring-2 focus:ring-neutral-900 dark:focus:ring-neutral-200"
            />
          </div>
          <button
            type="submit"
            disabled={researching}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-neutral-950 hover:bg-neutral-800 dark:bg-white dark:hover:bg-neutral-200 text-white dark:text-neutral-950 text-sm font-medium disabled:opacity-60 transition-colors whitespace-nowrap shrink-0"
          >
            {researching ? (
              <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
            ) : (
              <Sparkles className="w-4 h-4" aria-hidden="true" />
            )}
            <span>{researching ? 'Searching Reddit & Docs...' : 'Build Setup Guide'}</span>
          </button>
        </form>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="text-neutral-500 dark:text-neutral-400">Try:</span>
          {QUICK_REDDIT_RESEARCH.map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => void handleResearchSubmit(item)}
              className="px-2.5 py-1 rounded-lg border border-neutral-200 dark:border-neutral-800 text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-900 transition-colors whitespace-nowrap"
            >
              {item}
            </button>
          ))}
        </div>

        {researchError && (
          <div
            role="alert"
            className="p-3.5 rounded-xl border border-red-200 dark:border-red-900/60 bg-red-50/60 dark:bg-red-950/20 text-xs text-red-700 dark:text-red-300"
          >
            {researchError}
          </div>
        )}

        {researchResult && (
          <div className="pt-5 border-t border-neutral-200 dark:border-neutral-800 space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="space-y-1">
                <div className="text-xs text-neutral-500 dark:text-neutral-400">
                  {researchResult.guide.hasOfficialStudentDiscount
                    ? 'Official Student Discount Available'
                    : 'No Direct Student Discount — Legal Free Tier & Reddit Workarounds'}
                  {researchResult.usedRedditFallback ? ' · Enriched with Live Reddit Threads' : ''}
                </div>
                <h3 className="font-display text-xl font-semibold text-neutral-950 dark:text-white">
                  {researchResult.guide.toolName}
                </h3>
                <p className="text-sm text-neutral-600 dark:text-neutral-300 max-w-3xl">
                  {researchResult.guide.discountSummary}
                </p>
              </div>
              <span className="text-xs font-mono text-neutral-500 dark:text-neutral-400">
                Eligibility: {researchResult.guide.eligibility}
              </span>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="space-y-2.5">
                <h4 className="text-xs font-semibold text-neutral-900 dark:text-neutral-100">
                  01. How to Verify &amp; Claim
                </h4>
                <ol className="space-y-2 text-xs sm:text-sm text-neutral-700 dark:text-neutral-300 list-decimal pl-5">
                  {researchResult.guide.claimSteps.map((step, i) => (
                    <li key={i} className="leading-relaxed">
                      {step}
                    </li>
                  ))}
                </ol>
              </div>

              <div className="space-y-2.5">
                <h4 className="text-xs font-semibold text-neutral-900 dark:text-neutral-100">
                  02. Complete Setup &amp; Zero-Bill Guardrails
                </h4>
                <ol className="space-y-2 text-xs sm:text-sm text-neutral-700 dark:text-neutral-300 list-decimal pl-5">
                  {researchResult.guide.setupSteps.map((step, i) => (
                    <li key={i} className="leading-relaxed">
                      {step}
                    </li>
                  ))}
                </ol>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 pt-4 border-t border-neutral-100 dark:border-neutral-800/80">
              <div className="space-y-2">
                <h4 className="text-xs font-semibold text-neutral-900 dark:text-neutral-100">
                  Free Paid-Model &amp; Server Alternatives
                </h4>
                <ul className="space-y-1.5 text-xs text-neutral-600 dark:text-neutral-400 list-disc pl-4">
                  {researchResult.guide.freePaidModelAlternatives.map((alt, i) => (
                    <li key={i}>{alt}</li>
                  ))}
                </ul>
              </div>

              <div className="space-y-2">
                <h4 className="text-xs font-semibold text-neutral-900 dark:text-neutral-100">
                  Reddit Community Takeaways
                </h4>
                <ul className="space-y-1.5 text-xs text-neutral-600 dark:text-neutral-400 list-disc pl-4">
                  {researchResult.guide.redditTakeaways.map((tip, i) => (
                    <li key={i}>{tip}</li>
                  ))}
                </ul>
              </div>
            </div>

            {researchResult.redditThreads.length > 0 && (
              <div className="pt-4 border-t border-neutral-100 dark:border-neutral-800/80 space-y-2">
                <div className="text-xs font-semibold text-neutral-900 dark:text-neutral-100">
                  Referenced Live Reddit Threads
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                  {researchResult.redditThreads.map((t) => (
                    <a
                      key={t.redditId}
                      href={sanitizeRedditPermalink(t.permalink)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-start justify-between gap-3 p-3 rounded-xl border border-neutral-200 dark:border-neutral-800 hover:border-neutral-400 dark:hover:border-neutral-600 transition-colors"
                    >
                      <div className="min-w-0 space-y-0.5">
                        <div className="text-[11px] font-mono text-neutral-500 dark:text-neutral-400">
                          {t.subreddit} · {t.upvotes} upvotes · {t.commentCount} comments
                        </div>
                        <div className="text-xs font-medium text-neutral-900 dark:text-neutral-100 line-clamp-2">
                          {t.title}
                        </div>
                      </div>
                      <ArrowUpRight className="w-4 h-4 text-neutral-400 shrink-0 mt-0.5" aria-hidden="true" />
                    </a>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </section>

      {/* Filters & Category Controls */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3">
        <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-neutral-200/70 dark:bg-neutral-900 border border-neutral-200/80 dark:border-neutral-800 overflow-x-auto max-w-full">
          {CATEGORY_TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setCategory(tab.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                category === tab.id
                  ? 'bg-white dark:bg-neutral-800 text-neutral-950 dark:text-white shadow-xs'
                  : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-950 dark:hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <label className="inline-flex items-center gap-2 text-xs text-neutral-700 dark:text-neutral-300 cursor-pointer select-none whitespace-nowrap">
            <input
              type="checkbox"
              checked={noCardOnly}
              onChange={(e) => setNoCardOnly(e.target.checked)}
              className="rounded border-neutral-300 dark:border-neutral-700 accent-neutral-900 dark:accent-white"
            />
            <span>No Credit Card</span>
          </label>
          <label className="inline-flex items-center gap-2 text-xs text-neutral-700 dark:text-neutral-300 cursor-pointer select-none whitespace-nowrap">
            <input
              type="checkbox"
              checked={noEduOnly}
              onChange={(e) => setNoEduOnly(e.target.checked)}
              className="rounded border-neutral-300 dark:border-neutral-700 accent-neutral-900 dark:accent-white"
            />
            <span>No .edu Required</span>
          </label>
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter playbooks..."
            className="px-3 py-1.5 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#111113] text-xs text-neutral-900 dark:text-neutral-100 focus:outline-none focus:ring-2 focus:ring-neutral-900 dark:focus:ring-neutral-200 w-40"
          />
        </div>
      </div>

      {/* Playbooks Accordion Grid */}
      {loading && playbooks.length === 0 ? (
        <div className="space-y-3" aria-busy="true">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="h-28 rounded-2xl bg-neutral-200/60 dark:bg-neutral-900 animate-pulse"
            />
          ))}
        </div>
      ) : filteredPlaybooks.length === 0 ? (
        <div className="rounded-2xl bg-white dark:bg-[#111113] border border-neutral-200 dark:border-neutral-800 p-10 text-center space-y-2">
          <p className="text-sm font-medium text-neutral-900 dark:text-neutral-100">
            No playbooks match these filters.
          </p>
          <p className="text-xs text-neutral-500 dark:text-neutral-400">
            Try clearing a filter or use the Reddit &amp; Docs Lookup above to generate a custom
            guide.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredPlaybooks.map((perk) => {
            const isExpanded = expandedSlug === perk.slug;
            const claim = claimMap.get(perk.slug);
            const isClaimed = claim?.status === 'claimed';
            const completedStepSet = new Set(claim?.completedSteps || []);
            const totalSteps = perk.claimSteps.length + perk.setupAndBillingGuardSteps.length;

            return (
              <article
                key={perk.slug}
                className="rounded-2xl bg-white dark:bg-[#111113] border border-neutral-200/90 dark:border-neutral-800 shadow-[0_1px_2px_rgba(0,0,0,0.03)] overflow-hidden transition-colors"
              >
                {/* Header Summary Row */}
                <div className="p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-neutral-500 dark:text-neutral-400">
                      <span className="font-medium text-neutral-800 dark:text-neutral-200">
                        {perk.provider}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">
                        Est. Value ${perk.estimatedValueUsd.toLocaleString()}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>
                        {perk.creditCardRequired ? 'Card Verification Needed' : 'No Credit Card'}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>
                        {perk.eduEmailRequired ? '.edu / College Email' : 'ID Card / No .edu OK'}
                      </span>
                      {isClaimed && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                            Claimed
                          </span>
                        </>
                      )}
                    </div>

                    <h3 className="font-display text-lg sm:text-xl font-semibold text-neutral-950 dark:text-white leading-snug">
                      {perk.title}
                    </h3>
                    <p className="text-xs sm:text-sm text-neutral-600 dark:text-neutral-400 leading-relaxed max-w-3xl">
                      {perk.summary}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                    <button
                      type="button"
                      disabled={savingSlug === perk.slug}
                      onClick={() => void handleToggleClaim(perk)}
                      className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-medium border transition-colors whitespace-nowrap ${
                        isClaimed
                          ? 'bg-neutral-950 text-white border-neutral-950 dark:bg-white dark:text-neutral-950 dark:border-white'
                          : 'bg-white dark:bg-neutral-950 border-neutral-300 dark:border-neutral-700 text-neutral-800 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-900'
                      }`}
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{isClaimed ? 'Claimed' : 'Mark Claimed'}</span>
                    </button>

                    <button
                      type="button"
                      aria-expanded={isExpanded}
                      onClick={() => setExpandedSlug(isExpanded ? null : perk.slug)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-medium bg-neutral-100 hover:bg-neutral-200/80 dark:bg-neutral-900 dark:hover:bg-neutral-800 text-neutral-900 dark:text-neutral-100 transition-colors whitespace-nowrap"
                    >
                      <span>{isExpanded ? 'Hide Playbook' : 'Complete Setup Guide'}</span>
                      {isExpanded ? (
                        <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
                      ) : (
                        <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
                      )}
                    </button>
                  </div>
                </div>

                {/* Expanded Complete Setup & Claim Playbook */}
                {isExpanded && (
                  <div className="px-5 sm:px-6 pb-6 pt-5 border-t border-neutral-200/80 dark:border-neutral-800 bg-neutral-50/50 dark:bg-neutral-950/40 space-y-6">
                    {/* Included Resources & Eligibility */}
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                      <div className="space-y-2.5">
                        <div className="flex items-center gap-2 text-xs font-semibold text-neutral-900 dark:text-neutral-100">
                          <Server className="w-3.5 h-3.5 text-neutral-500" aria-hidden="true" />
                          <span>What You Unlock Free</span>
                        </div>
                        <ul className="space-y-1.5 text-xs sm:text-sm text-neutral-700 dark:text-neutral-300 list-disc pl-5">
                          {perk.includedModelsOrResources.map((item, idx) => (
                            <li key={idx}>{item}</li>
                          ))}
                        </ul>
                      </div>

                      <div className="space-y-2.5">
                        <div className="flex items-center gap-2 text-xs font-semibold text-neutral-900 dark:text-neutral-100">
                          <CreditCard className="w-3.5 h-3.5 text-neutral-500" aria-hidden="true" />
                          <span>Eligibility &amp; Verification ({perk.verificationMethod})</span>
                        </div>
                        <ul className="space-y-1.5 text-xs sm:text-sm text-neutral-700 dark:text-neutral-300 list-disc pl-5">
                          {perk.eligibilityRequirements.map((req, idx) => (
                            <li key={idx}>{req}</li>
                          ))}
                        </ul>
                      </div>
                    </div>

                    {/* Interactive Checkable Step-by-Step Claim & Setup Guide */}
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 pt-4 border-t border-neutral-200/70 dark:border-neutral-800">
                      <div className="space-y-3">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-semibold text-neutral-900 dark:text-neutral-100">
                            01. Step-by-Step Verification &amp; Claim
                          </span>
                          <span className="font-mono tabular-nums text-neutral-500 dark:text-neutral-400">
                            {completedStepSet.size}/{totalSteps} done
                          </span>
                        </div>
                        <div className="space-y-2">
                          {perk.claimSteps.map((step, idx) => {
                            const done = completedStepSet.has(idx);
                            return (
                              <button
                                key={idx}
                                type="button"
                                onClick={() => void handleToggleStep(perk.slug, idx)}
                                className="w-full text-left flex items-start gap-2.5 p-2.5 rounded-xl hover:bg-white dark:hover:bg-neutral-900 transition-colors"
                              >
                                {done ? (
                                  <Check
                                    className="w-4 h-4 text-neutral-950 dark:text-white shrink-0 mt-0.5"
                                    aria-hidden="true"
                                  />
                                ) : (
                                  <Circle
                                    className="w-4 h-4 text-neutral-400 shrink-0 mt-0.5"
                                    aria-hidden="true"
                                  />
                                )}
                                <span
                                  className={`text-xs sm:text-sm leading-relaxed ${
                                    done
                                      ? 'line-through text-neutral-400 dark:text-neutral-500'
                                      : 'text-neutral-700 dark:text-neutral-300'
                                  }`}
                                >
                                  <span className="font-mono text-neutral-400 mr-1.5">
                                    {idx + 1}.
                                  </span>
                                  {step}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <div className="space-y-3">
                        <div className="flex items-center gap-2 text-xs font-semibold text-neutral-900 dark:text-neutral-100">
                          <Terminal className="w-3.5 h-3.5 text-neutral-500" aria-hidden="true" />
                          <span>02. Complete Technical Setup &amp; Zero-Bill Guardrails</span>
                        </div>
                        <div className="space-y-2">
                          {perk.setupAndBillingGuardSteps.map((step, sIdx) => {
                            const globalIdx = perk.claimSteps.length + sIdx;
                            const done = completedStepSet.has(globalIdx);
                            return (
                              <button
                                key={globalIdx}
                                type="button"
                                onClick={() => void handleToggleStep(perk.slug, globalIdx)}
                                className="w-full text-left flex items-start gap-2.5 p-2.5 rounded-xl hover:bg-white dark:hover:bg-neutral-900 transition-colors"
                              >
                                {done ? (
                                  <Check
                                    className="w-4 h-4 text-neutral-950 dark:text-white shrink-0 mt-0.5"
                                    aria-hidden="true"
                                  />
                                ) : (
                                  <ShieldCheck
                                    className="w-4 h-4 text-neutral-400 shrink-0 mt-0.5"
                                    aria-hidden="true"
                                  />
                                )}
                                <span
                                  className={`text-xs sm:text-sm leading-relaxed ${
                                    done
                                      ? 'line-through text-neutral-400 dark:text-neutral-500'
                                      : 'text-neutral-700 dark:text-neutral-300'
                                  }`}
                                >
                                  {step}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>

                    {/* Reddit Community Tips & Official Action Footer */}
                    <div className="pt-4 border-t border-neutral-200/70 dark:border-neutral-800 flex flex-col lg:flex-row lg:items-end justify-between gap-4">
                      <div className="space-y-1.5 max-w-3xl">
                        <div className="flex items-center gap-1.5 text-xs font-semibold text-neutral-900 dark:text-neutral-100">
                          <MessageSquare className="w-3.5 h-3.5 text-neutral-500" aria-hidden="true" />
                          <span>
                            Reddit Community Notes ({perk.recommendedSubreddits.join(' · ')})
                          </span>
                        </div>
                        <ul className="space-y-1 text-xs text-neutral-600 dark:text-neutral-400 list-disc pl-4">
                          {perk.redditCommunityTips.map((tip, i) => (
                            <li key={i} className="leading-relaxed">
                              {tip}
                            </li>
                          ))}
                        </ul>
                      </div>

                      <div className="flex items-center gap-3 shrink-0">
                        <a
                          href={sanitizeExternalUrl(perk.officialUrl)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-neutral-950 hover:bg-neutral-800 dark:bg-white dark:hover:bg-neutral-200 text-white dark:text-neutral-950 text-xs font-medium transition-colors whitespace-nowrap"
                        >
                          <Globe className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Open Official Portal</span>
                          <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                        </a>
                      </div>
                    </div>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}

      {/* Live Reddit Community Knowledge Feed */}
      <section className="rounded-2xl bg-white dark:bg-[#111113] border border-neutral-200/90 dark:border-neutral-800 p-6 sm:p-7 space-y-5 shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-semibold text-neutral-950 dark:text-white">
              Reddit Community Feed · Student AI &amp; Cloud Workarounds
            </h2>
            <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
              Real discussions synced from r/Btechtards, r/developersIndia, r/LocalLLaMA, and
              r/selfhosted for when official pages don&rsquo;t list regional tips.
            </p>
          </div>
          <button
            type="button"
            disabled={syncingReddit}
            onClick={() => void handleSyncReddit()}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-neutral-300 dark:border-neutral-700 text-xs font-medium text-neutral-800 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-900 disabled:opacity-60 transition-colors whitespace-nowrap self-start sm:self-auto"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 ${syncingReddit ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
            <span>{syncingReddit ? 'Syncing Reddit...' : 'Refresh Reddit Feed'}</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {redditThreads.map((thread) => (
            <a
              key={thread.redditId}
              href={sanitizeRedditPermalink(thread.permalink)}
              target="_blank"
              rel="noopener noreferrer"
              className="group p-4 rounded-xl border border-neutral-200/90 dark:border-neutral-800 hover:border-neutral-400 dark:hover:border-neutral-600 transition-colors flex flex-col justify-between gap-3"
            >
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2 text-[11px] font-mono text-neutral-500 dark:text-neutral-400">
                  <span>
                    {thread.subreddit} · {thread.topicTag}
                  </span>
                  <span className="tabular-nums">
                    {thread.upvotes}↑ · {thread.commentCount} replies
                  </span>
                </div>
                <h3 className="text-sm font-semibold text-neutral-950 dark:text-white group-hover:underline leading-snug">
                  {thread.title}
                </h3>
                <p className="text-xs text-neutral-600 dark:text-neutral-400 leading-relaxed line-clamp-3">
                  {thread.excerpt}
                </p>
              </div>
              <div className="inline-flex items-center gap-1 text-xs font-medium text-neutral-800 dark:text-neutral-200">
                <span>Read thread on Reddit</span>
                <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
              </div>
            </a>
          ))}
        </div>
      </section>

      <TopRatedResourcesSection
        featureKey="student-perks"
        onShowToast={onShowToast}
      />
    </div>
  );
}
