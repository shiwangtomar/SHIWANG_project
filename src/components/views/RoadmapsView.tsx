import { useEffect, useMemo, useState } from 'react';
import {
  Award,
  BookOpen,
  CheckCircle2,
  Circle,
  Clock,
  ExternalLink,
  Map as MapIcon,
  Target,
} from 'lucide-react';
import { fetchRoadmapProgress, toggleRoadmapStep } from '../../lib/api.ts';
import type {
  Opportunity,
  RoadmapProgressRecord,
  StudyMaterial,
} from '../../types/opportunity.ts';
import {
  CSE_ROADMAPS,
  computeRoadmapProgress,
  type CareerRoadmap,
} from '../../utils/learningHubData.ts';
import { sanitizeExternalUrl } from '../../utils/opportunityLogic.ts';
import { FeaturePhotoSlider } from '../FeaturePhotoSlider.tsx';
import { FEATURE_PHOTO_ALBUMS } from '../../utils/featureSlidesData.ts';
import { TopRatedResourcesSection } from '../TopRatedResourcesSection.tsx';

interface RoadmapsViewProps {
  opportunities: Opportunity[];
  studyMaterials: StudyMaterial[];
  onViewOpportunity: (opp: Opportunity) => void;
  onShowToast: (msg: string) => void;
}

const MONO_TRACK_STYLE = {
  activeBtn:
    'border-neutral-950 bg-neutral-950 text-white dark:border-white dark:bg-white dark:text-neutral-950',
  badge: 'text-neutral-500 dark:text-neutral-400',
  progress: 'bg-neutral-900 dark:bg-white',
};

const ACCENT_STYLES: Record<
  CareerRoadmap['accent'],
  { activeBtn: string; badge: string; progress: string }
> = {
  indigo: MONO_TRACK_STYLE,
  emerald: MONO_TRACK_STYLE,
  cyan: MONO_TRACK_STYLE,
  amber: MONO_TRACK_STYLE,
  rose: MONO_TRACK_STYLE,
};

export function RoadmapsView({
  opportunities,
  studyMaterials,
  onViewOpportunity,
  onShowToast,
}: RoadmapsViewProps) {
  const [selectedSlug, setSelectedSlug] = useState<string>(CSE_ROADMAPS[0].slug);
  const [completedRecords, setCompletedRecords] = useState<RoadmapProgressRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [togglingStepId, setTogglingStepId] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetchRoadmapProgress()
      .then((res) => {
        if (active) setCompletedRecords(res.completed);
      })
      .catch(() => {
        // Ignore if not loaded yet
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const completedByRoadmap = useMemo(() => {
    const map = new Map<string, Set<string>>();
    for (const r of completedRecords) {
      const set = map.get(r.roadmapSlug) || new Set<string>();
      set.add(r.stepId);
      map.set(r.roadmapSlug, set);
    }
    return map;
  }, [completedRecords]);

  const activeRoadmap =
    CSE_ROADMAPS.find((r) => r.slug === selectedSlug) || CSE_ROADMAPS[0];
  const activeAccent = ACCENT_STYLES[activeRoadmap.accent];
  const activeCompletedSet = completedByRoadmap.get(activeRoadmap.slug) || new Set<string>();
  const activeStats = computeRoadmapProgress(activeRoadmap, activeCompletedSet);

  const totalAllSteps = CSE_ROADMAPS.reduce((acc, r) => acc + r.steps.length, 0);
  const totalCompletedAll = completedRecords.length;
  const overallPercent =
    totalAllSteps > 0 ? Math.round((totalCompletedAll / totalAllSteps) * 100) : 0;

  const matchingCerts = useMemo(() => {
    return opportunities
      .filter((o) => {
        if (o.status === 'expired' || o.status === 'closed') return false;
        const text = `${o.title} ${o.category} ${o.skills.join(' ')} ${o.description}`.toLowerCase();
        return activeRoadmap.matchKeywords.some((kw) => text.includes(kw));
      })
      .slice(0, 4);
  }, [opportunities, activeRoadmap]);

  const matchingMaterials = useMemo(() => {
    return studyMaterials
      .filter((m) => {
        const text = `${m.title} ${m.subject} ${m.topics.join(' ')} ${m.description}`.toLowerCase();
        return activeRoadmap.matchKeywords.some((kw) => text.includes(kw));
      })
      .slice(0, 3);
  }, [studyMaterials, activeRoadmap]);

  const handleToggleStep = async (stepId: string, title: string) => {
    setTogglingStepId(stepId);
    try {
      const res = await toggleRoadmapStep(activeRoadmap.slug, stepId);
      setCompletedRecords(res.completed);
      onShowToast(
        res.toggled === 'completed'
          ? `Marked "${title}" completed.`
          : `Unmarked "${title}".`
      );
    } catch (err) {
      onShowToast(err instanceof Error ? err.message : 'Unable to save milestone progress.');
    } finally {
      setTogglingStepId(null);
    }
  };

  return (
    <div className="space-y-8">
      {/* Architectural Monochrome Hero Header */}
      <section className="relative overflow-hidden rounded-2xl bg-white dark:bg-[#111113] border border-neutral-200/90 dark:border-neutral-800 p-6 sm:p-8">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-2 text-[11px] font-mono uppercase tracking-[0.14em] text-neutral-500 dark:text-neutral-400">
              <MapIcon className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Structured CSE Career Roadmaps · Synced to Your Account</span>
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-neutral-950 dark:text-white">
              B.Tech CSE Skill Roadmaps
            </h1>
            <p className="text-sm text-neutral-600 dark:text-neutral-400 leading-relaxed">
              Follow industry-verified learning paths inspired by top engineering portals. Check off
              milestones as you build projects, and jump directly into matching free certifications
              and open-access study guides.
            </p>
          </div>

          <div className="bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl p-4 min-w-[230px] space-y-2">
            <div className="flex items-baseline justify-between text-xs text-neutral-600 dark:text-neutral-400">
              <span>Overall Progress</span>
              <span className="font-mono tabular-nums font-bold text-neutral-950 dark:text-white">
                {totalCompletedAll} / {totalAllSteps} milestones
              </span>
            </div>
            <div className="h-1.5 rounded-full bg-neutral-200 dark:bg-neutral-800 overflow-hidden">
              <div
                className="h-full bg-neutral-950 dark:bg-white transition-all duration-300"
                style={{ width: `${overallPercent}%` }}
              />
            </div>
            <div className="text-[11px] font-mono tabular-nums text-neutral-500 dark:text-neutral-400">
              {overallPercent}% placement &amp; project readiness across 5 tracks
            </div>
          </div>
        </div>
      </section>

      {/* Slideable Feature Photo Gallery */}
      <FeaturePhotoSlider
        slides={FEATURE_PHOTO_ALBUMS.roadmaps}
        variant="gallery"
        heading="CSE B.Tech Career Roadmaps Slides"
      />

      {/* 5-Track Selector Grid */}
      <section aria-label="Select CSE roadmap track">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {CSE_ROADMAPS.map((track) => {
            const set = completedByRoadmap.get(track.slug) || new Set<string>();
            const stats = computeRoadmapProgress(track, set);
            const isSelected = track.slug === activeRoadmap.slug;

            return (
              <button
                key={track.slug}
                type="button"
                onClick={() => setSelectedSlug(track.slug)}
                aria-pressed={isSelected}
                className={`text-left p-4 rounded-2xl border transition-all flex flex-col justify-between gap-3 ${
                  isSelected
                    ? 'border-neutral-950 bg-neutral-950 text-white dark:border-white dark:bg-white dark:text-neutral-950 shadow-sm'
                    : 'bg-white dark:bg-[#111113] border-neutral-200/90 dark:border-neutral-800 hover:border-neutral-400 dark:hover:border-neutral-600 text-neutral-950 dark:text-white'
                }`}
              >
                <div>
                  <div
                    className={`text-[11px] font-mono tabular-nums ${
                      isSelected
                        ? 'text-neutral-300 dark:text-neutral-600'
                        : 'text-neutral-500 dark:text-neutral-400'
                    }`}
                  >
                    {track.targetYears} · {track.totalWeeks} wks
                  </div>
                  <div className="font-display text-sm font-bold mt-1 leading-snug">
                    {track.title}
                  </div>
                </div>
                <div className="space-y-1.5">
                  <div
                    className={`flex items-center justify-between text-[11px] font-mono tabular-nums ${
                      isSelected
                        ? 'text-neutral-300 dark:text-neutral-600'
                        : 'text-neutral-500 dark:text-neutral-400'
                    }`}
                  >
                    <span>
                      {stats.completedCount}/{stats.totalCount} done
                    </span>
                    <span className="font-semibold">{stats.percent}%</span>
                  </div>
                  <div
                    className={`h-1 rounded-full overflow-hidden ${
                      isSelected
                        ? 'bg-white/20 dark:bg-neutral-300'
                        : 'bg-neutral-200 dark:bg-neutral-800'
                    }`}
                  >
                    <div
                      className={`h-full transition-all ${
                        isSelected
                          ? 'bg-white dark:bg-neutral-950'
                          : 'bg-neutral-900 dark:bg-white'
                      }`}
                      style={{ width: `${stats.percent}%` }}
                    />
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Active Roadmap Milestones + Cross-linked Free Resources */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-xl font-bold text-slate-950 dark:text-white">
                {activeRoadmap.title}
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-400 mt-0.5">
                {activeRoadmap.subtitle}
              </p>
            </div>
            <div className="font-mono tabular-nums text-sm font-bold text-slate-900 dark:text-slate-100">
              {activeStats.completedCount}/{activeStats.totalCount} Completed ({activeStats.percent}%)
            </div>
          </div>

          {loading ? (
            <div className="p-8 text-center text-sm text-slate-500">Loading your milestones...</div>
          ) : (
            <div className="space-y-3">
              {activeRoadmap.steps.map((step, index) => {
                const isDone = activeCompletedSet.has(step.id);
                const isBusy = togglingStepId === step.id;
                return (
                  <div
                    key={step.id}
                    className={`rounded-2xl border p-5 transition-all ${
                      isDone
                        ? 'bg-emerald-50/70 dark:bg-emerald-950/25 border-emerald-300/80 dark:border-emerald-900/70'
                        : 'bg-white/95 dark:bg-slate-900/90 border-slate-200/90 dark:border-slate-800'
                    }`}
                  >
                    <div className="flex items-start gap-4">
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleToggleStep(step.id, step.title)}
                        aria-label={
                          isDone
                            ? `Mark ${step.title} incomplete`
                            : `Mark ${step.title} completed`
                        }
                        aria-pressed={isDone}
                        className="mt-0.5 shrink-0 text-slate-400 hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors disabled:opacity-50"
                      >
                        {isDone ? (
                          <CheckCircle2
                            className="w-6 h-6 text-emerald-600 dark:text-emerald-400"
                            aria-hidden="true"
                          />
                        ) : (
                          <Circle className="w-6 h-6" aria-hidden="true" />
                        )}
                      </button>

                      <div className="flex-1 min-w-0 space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                          <span className={`font-mono tabular-nums font-semibold ${activeAccent.badge}`}>
                            Step {index + 1} · {step.phase}
                          </span>
                          <span className="inline-flex items-center gap-1 font-mono tabular-nums text-slate-500 dark:text-slate-400">
                            <Clock className="w-3.5 h-3.5" aria-hidden="true" />~{step.estimatedWeeks}{' '}
                            weeks
                          </span>
                        </div>

                        <h3
                          className={`font-display text-base font-bold ${
                            isDone
                              ? 'line-through text-slate-500 dark:text-slate-400'
                              : 'text-slate-950 dark:text-white'
                          }`}
                        >
                          {step.title}
                        </h3>

                        <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                          {step.summary}
                        </p>

                        <div className="pt-2 border-t border-slate-200/70 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                          <div className="inline-flex items-start gap-1.5 text-slate-700 dark:text-slate-300">
                            <Target
                              className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400 shrink-0 mt-0.5"
                              aria-hidden="true"
                            />
                            <span>
                              <strong>Deliverable:</strong> {step.deliverable}
                            </span>
                          </div>
                          <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400 shrink-0">
                            {step.skills.join(' · ')}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Right Column: Matching Free Certifications & Free Study Guides */}
        <aside className="lg:col-span-4 space-y-5">
          <div className="rounded-2xl bg-white/95 dark:bg-slate-900/90 border border-slate-200/90 dark:border-slate-800 p-5 space-y-4">
            <div className="flex items-center gap-2 text-sm font-bold text-slate-950 dark:text-white">
              <Award className="w-4 h-4 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
              <span>Matching Free Opportunities</span>
            </div>
            {matchingCerts.length === 0 ? (
              <p className="text-xs text-slate-500">
                Explore Certifications and Hackathons to pair with this track.
              </p>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {matchingCerts.map((opp) => (
                  <div key={opp.id} className="py-3 first:pt-0 last:pb-0 space-y-1">
                    <button
                      type="button"
                      onClick={() => onViewOpportunity(opp)}
                      className="text-left text-xs font-bold text-slate-900 dark:text-slate-100 hover:text-indigo-700 dark:hover:text-indigo-400 leading-snug"
                    >
                      {opp.title}
                    </button>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      {opp.provider} · {opp.certificateType}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="rounded-2xl bg-white/95 dark:bg-slate-900/90 border border-amber-200/80 dark:border-amber-900/60 p-5 space-y-4">
            <div className="flex items-center gap-2 text-sm font-bold text-slate-950 dark:text-white">
              <BookOpen className="w-4 h-4 text-amber-600 dark:text-amber-400" aria-hidden="true" />
              <span>Recommended Free Study Guides</span>
            </div>
            {matchingMaterials.length === 0 ? (
              <p className="text-xs text-slate-500">
                Visit Free Study Materials for top-rated textbooks and sheets.
              </p>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {matchingMaterials.map((mat) => (
                  <div key={mat.id} className="py-3 first:pt-0 last:pb-0 space-y-1">
                    <div className="text-xs font-bold text-slate-900 dark:text-slate-100">
                      {mat.title}
                    </div>
                    <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                      <span>
                        {mat.author} · {mat.averageRating.toFixed(1)}★
                      </span>
                      <a
                        href={sanitizeExternalUrl(mat.resourceUrl)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-0.5 font-semibold text-amber-700 dark:text-amber-400 hover:underline"
                      >
                        <span>Open</span>
                        <ExternalLink className="w-3 h-3" aria-hidden="true" />
                      </a>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </aside>
      </section>

      <TopRatedResourcesSection featureKey="roadmaps" onShowToast={onShowToast} />
    </div>
  );
}
