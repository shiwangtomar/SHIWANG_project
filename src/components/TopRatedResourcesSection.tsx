import { useEffect, useMemo, useState } from 'react';
import { BookMarked, ExternalLink, Star } from 'lucide-react';
import {
  FEATURE_RESOURCE_LABELS,
  getTopRatedResourcesForFeature,
  sortFeatureResourcesByRating,
  TOP_RATED_FEATURE_RESOURCES,
  applyLocalResourceRating,
  type FeatureResourceKey,
} from '../utils/featureResourcesData.ts';
import { sanitizeExternalUrl } from '../utils/opportunityLogic.ts';

const RATINGS_STORAGE_KEY = 'utsarang_top_resource_ratings_v1';
const RATINGS_EVENT = 'utsarang:resource-ratings-changed';

function loadStoredRatings(): Record<string, number> {
  try {
    const raw = localStorage.getItem(RATINGS_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, number>) : {};
  } catch {
    return {};
  }
}

interface TopRatedResourcesSectionProps {
  featureKey: FeatureResourceKey;
  title?: string;
  subtitle?: string;
  showFeatureFilter?: boolean;
  onShowToast?: (msg: string) => void;
}

const FEATURE_FILTER_ORDER: FeatureResourceKey[] = [
  'home',
  'ai-studio',
  'student-perks',
  'certifications',
  'study-materials',
  'interview-prep',
  'contests',
  'roadmaps',
  'resume',
  'hackathons',
  'internships',
  'events',
  'quizzes',
  'typing',
  'meet',
  'teams',
  'freelance',
  'interviews',
  'bookmarks',
];

export function TopRatedResourcesSection({
  featureKey,
  title,
  subtitle,
  showFeatureFilter = false,
  onShowToast,
}: TopRatedResourcesSectionProps) {
  const [selectedFeature, setSelectedFeature] = useState<'all_top' | FeatureResourceKey>(
    showFeatureFilter ? 'all_top' : featureKey
  );
  const [userRatings, setUserRatings] = useState<Record<string, number>>(loadStoredRatings);
  const [hoveredStar, setHoveredStar] = useState<{ id: string; stars: number } | null>(null);

  useEffect(() => {
    setSelectedFeature(showFeatureFilter ? 'all_top' : featureKey);
  }, [featureKey, showFeatureFilter]);

  useEffect(() => {
    const syncRatings = () => setUserRatings(loadStoredRatings());
    window.addEventListener(RATINGS_EVENT, syncRatings);
    return () => window.removeEventListener(RATINGS_EVENT, syncRatings);
  }, []);

  const resources = useMemo(() => {
    if (showFeatureFilter && selectedFeature === 'all_top') {
      return sortFeatureResourcesByRating(
        TOP_RATED_FEATURE_RESOURCES.map((item) =>
          applyLocalResourceRating(item, userRatings[item.id])
        )
      ).slice(0, 6);
    }
    const target = selectedFeature === 'all_top' ? featureKey : selectedFeature;
    return getTopRatedResourcesForFeature(target, userRatings);
  }, [featureKey, selectedFeature, showFeatureFilter, userRatings]);

  const handleRate = (resourceId: string, resourceTitle: string, stars: number) => {
    const next = { ...userRatings, [resourceId]: stars };
    setUserRatings(next);
    try {
      localStorage.setItem(RATINGS_STORAGE_KEY, JSON.stringify(next));
      window.dispatchEvent(new Event(RATINGS_EVENT));
    } catch {
      // Ignore storage limits
    }
    onShowToast?.(`Rated "${resourceTitle}" ${stars}/5 stars.`);
  };

  const sectionHeading =
    title ?? `Top-Rated Free Resources · ${FEATURE_RESOURCE_LABELS[featureKey]}`;
  const sectionSub =
    subtitle ??
    'Highest-rated official guides, playbooks, and tools curated for this section — 100% free access.';

  return (
    <section
      data-testid={`top-rated-resources-${featureKey}`}
      aria-label={sectionHeading}
      className="pt-2 space-y-4"
    >
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-[0.14em] text-neutral-500 dark:text-neutral-400">
            <BookMarked className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Top-Rated Free Directory</span>
          </div>
          <h2 className="font-display text-lg sm:text-xl font-bold tracking-tight text-neutral-950 dark:text-white">
            {sectionHeading}
          </h2>
          <p className="text-xs text-neutral-500 dark:text-neutral-400">{sectionSub}</p>
        </div>

        <span className="text-[11px] font-mono text-neutral-500 dark:text-neutral-400 tabular-nums shrink-0">
          Ranked {resources[0]?.rating.toFixed(1) ?? '4.9'}★ top · Rate 1–5★
        </span>
      </div>

      {showFeatureFilter && (
        <div className="flex flex-wrap gap-1.5 pb-1">
          <button
            type="button"
            onClick={() => setSelectedFeature('all_top')}
            className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
              selectedFeature === 'all_top'
                ? 'bg-neutral-950 text-white dark:bg-white dark:text-neutral-950'
                : 'bg-white dark:bg-[#111113] border border-neutral-200 dark:border-neutral-800 text-neutral-700 dark:text-neutral-300 hover:border-neutral-400'
            }`}
          >
            All Top Rated (5.0★)
          </button>
          {FEATURE_FILTER_ORDER.map((fk) => (
            <button
              key={fk}
              type="button"
              onClick={() => setSelectedFeature(fk)}
              className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                selectedFeature === fk
                  ? 'bg-neutral-950 text-white dark:bg-white dark:text-neutral-950'
                  : 'bg-white dark:bg-[#111113] border border-neutral-200 dark:border-neutral-800 text-neutral-700 dark:text-neutral-300 hover:border-neutral-400'
              }`}
            >
              {FEATURE_RESOURCE_LABELS[fk]}
            </button>
          ))}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {resources.map((item) => {
          const activeRating = userRatings[item.id] ?? 0;
          return (
            <article
              key={item.id}
              className="rounded-xl border border-neutral-200/90 dark:border-neutral-800 bg-white dark:bg-[#111113] p-4 sm:p-5 flex flex-col justify-between gap-4 hover:border-neutral-400 dark:hover:border-neutral-600 transition-colors"
            >
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2 text-[11px] font-mono">
                  <span className="uppercase tracking-wider text-neutral-500 dark:text-neutral-400 truncate">
                    {showFeatureFilter && selectedFeature === 'all_top'
                      ? `${FEATURE_RESOURCE_LABELS[item.feature]} · ${item.tag}`
                      : item.tag}
                  </span>
                  <span className="inline-flex items-center gap-1 font-bold text-neutral-950 dark:text-white tabular-nums shrink-0">
                    <Star
                      className="w-3.5 h-3.5 text-amber-500 fill-amber-500"
                      aria-hidden="true"
                    />
                    <span>{item.rating.toFixed(1)}</span>
                    <span className="text-neutral-400 font-normal">
                      ({item.ratingCount.toLocaleString('en-US')})
                    </span>
                  </span>
                </div>

                <div>
                  <h3 className="font-display text-sm sm:text-base font-bold text-neutral-950 dark:text-white leading-snug">
                    {item.title}
                  </h3>
                  <p className="text-[11px] font-mono text-neutral-500 dark:text-neutral-400 mt-0.5">
                    {item.provider} · {item.format}
                  </p>
                </div>

                <p className="text-xs text-neutral-600 dark:text-neutral-300 leading-relaxed line-clamp-3">
                  {item.description}
                </p>
              </div>

              <div className="pt-3 border-t border-neutral-100 dark:border-neutral-800 flex items-center justify-between gap-2">
                <div
                  className="inline-flex items-center gap-0.5"
                  aria-label={`Rate ${item.title}`}
                >
                  {[1, 2, 3, 4, 5].map((starVal) => {
                    const previewCount =
                      hoveredStar?.id === item.id ? hoveredStar.stars : activeRating;
                    const lit = starVal <= previewCount;
                    return (
                      <button
                        key={starVal}
                        type="button"
                        onMouseEnter={() => setHoveredStar({ id: item.id, stars: starVal })}
                        onMouseLeave={() => setHoveredStar(null)}
                        onClick={() => handleRate(item.id, item.title, starVal)}
                        aria-label={`Rate ${item.title} ${starVal} stars`}
                        className="p-0.5 text-neutral-300 dark:text-neutral-600 hover:scale-110 transition-transform"
                      >
                        <Star
                          className={`w-3.5 h-3.5 ${
                            lit ? 'text-amber-500 fill-amber-500' : ''
                          }`}
                          aria-hidden="true"
                        />
                      </button>
                    );
                  })}
                </div>

                <a
                  href={sanitizeExternalUrl(item.url)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-neutral-950 dark:text-white hover:underline underline-offset-4 whitespace-nowrap"
                >
                  <span>Open Resource</span>
                  <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                </a>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
