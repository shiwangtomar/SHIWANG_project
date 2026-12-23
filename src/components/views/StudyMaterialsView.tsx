import { useMemo, useState } from 'react';
import { BookOpen, ExternalLink, RotateCcw, Star } from 'lucide-react';
import type { StudyMaterial, StudyMaterialFilters } from '../../types/opportunity.ts';
import {
  STUDY_FORMATS,
  STUDY_SUBJECTS,
  filterAndSortStudyMaterials,
} from '../../utils/studyMaterialLogic.ts';
import { sanitizeExternalUrl } from '../../utils/opportunityLogic.ts';
import { FeaturePhotoSlider } from '../FeaturePhotoSlider.tsx';
import { FEATURE_PHOTO_ALBUMS } from '../../utils/featureSlidesData.ts';
import { TopRatedResourcesSection } from '../TopRatedResourcesSection.tsx';

interface StudyMaterialsViewProps {
  materials: StudyMaterial[];
  searchQuery: string;
  onRateMaterial: (materialId: number, stars: number) => Promise<void>;
}

const SEMESTER_OPTIONS = [
  'All',
  'Sem 1–2',
  'Sem 3–4',
  'Sem 5–6',
  'Sem 7–8',
  'All Semesters',
] as const;

function getSubjectAccent(_subject: string): {
  kicker: string;
  hoverBorder: string;
  cta: string;
} {
  return {
    kicker: 'text-neutral-500 dark:text-neutral-400',
    hoverBorder: 'hover:border-neutral-400 dark:hover:border-neutral-600',
    cta: 'bg-neutral-950 hover:bg-neutral-800 text-white dark:bg-white dark:text-neutral-950 dark:hover:bg-neutral-200',
  };
}

export function StudyMaterialsView({
  materials,
  searchQuery,
  onRateMaterial,
}: StudyMaterialsViewProps) {
  const [subject, setSubject] = useState<string>('All');
  const [format, setFormat] = useState<string>('All');
  const [semester, setSemester] = useState<string>('All');
  const [difficulty, setDifficulty] = useState<string>('All');
  const [sortBy, setSortBy] = useState<StudyMaterialFilters['sortBy']>('highest_rated');

  const [hoveredStar, setHoveredStar] = useState<{ id: number; stars: number } | null>(null);
  const [ratingInFlight, setRatingInFlight] = useState<number | null>(null);

  const filtered = useMemo(
    () =>
      filterAndSortStudyMaterials(materials, {
        search: searchQuery,
        subject,
        format,
        semester,
        difficulty,
        sortBy,
      }),
    [materials, searchQuery, subject, format, semester, difficulty, sortBy]
  );

  const hasCustomFilters =
    subject !== 'All' ||
    format !== 'All' ||
    semester !== 'All' ||
    difficulty !== 'All' ||
    sortBy !== 'highest_rated';

  const resetFilters = () => {
    setSubject('All');
    setFormat('All');
    setSemester('All');
    setDifficulty('All');
    setSortBy('highest_rated');
  };

  const handleRate = async (materialId: number, stars: number) => {
    if (ratingInFlight === materialId) return;
    setRatingInFlight(materialId);
    try {
      await onRateMaterial(materialId, stars);
    } finally {
      setRatingInFlight(null);
    }
  };

  const topAvg =
    materials.length > 0
      ? Math.max(...materials.map((m) => m.averageRating)).toFixed(1)
      : '0.0';

  return (
    <div className="space-y-8">
      {/* Editorial Architectural Monochrome Header + Slideable Study Library Showcase */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-7 bg-white dark:bg-[#111113] border border-neutral-200/90 dark:border-neutral-800 rounded-2xl p-6 sm:p-8 flex flex-col justify-between">
          <div>
            <p className="text-[11px] font-mono uppercase tracking-[0.14em] text-neutral-500 dark:text-neutral-400 mb-2">
              100% Free Open-Access CSE Library · Ranked by Student Ratings
            </p>
            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-neutral-950 dark:text-white">
              Most-Rated Free Study Materials
            </h1>
            <p className="text-sm text-neutral-600 dark:text-neutral-400 leading-relaxed mt-2.5 max-w-2xl">
              Curated open textbooks, DSA practice sheets, university lecture series (MIT, CMU,
              Stanford), and GATE/placement archives—every resource listed here is free to study
              without paywalls. Rate resources you have used to help junior batches.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 mt-5 pt-4 border-t border-neutral-100 dark:border-neutral-800/80 text-xs text-neutral-500 dark:text-neutral-400 font-mono tabular-nums">
            <span>
              <strong className="text-neutral-950 dark:text-white">{materials.length}</strong> free resources
            </span>
            <span>
              Top rated: <strong className="text-neutral-950 dark:text-white">{topAvg}/5.0</strong>
            </span>
            <span>Initial seed scores marked Starter</span>
          </div>
        </div>

        <FeaturePhotoSlider
          slides={FEATURE_PHOTO_ALBUMS['study-materials']}
          variant="hero"
          heading="Study Library Photo Slideshow"
          className="lg:col-span-5 min-h-[210px]"
        />
      </section>

      {/* Filter & Sort Controls */}
      <section
        aria-label="Filter study materials"
        className="bg-white dark:bg-[#111113] border border-neutral-200/90 dark:border-neutral-800 rounded-2xl p-4 sm:p-5 space-y-4"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <div>
            <label
              htmlFor="study-filter-subject"
              className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1"
            >
              CSE Subject
            </label>
            <select
              id="study-filter-subject"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-amber-500"
            >
              <option value="All">All Subjects</option>
              {STUDY_SUBJECTS.map((sub) => (
                <option key={sub} value={sub}>
                  {sub}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="study-filter-format"
              className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1"
            >
              Material Format
            </label>
            <select
              id="study-filter-format"
              value={format}
              onChange={(e) => setFormat(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-amber-500"
            >
              <option value="All">All Formats</option>
              {STUDY_FORMATS.map((fmt) => (
                <option key={fmt} value={fmt}>
                  {fmt}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="study-filter-semester"
              className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1"
            >
              Recommended Semester
            </label>
            <select
              id="study-filter-semester"
              value={semester}
              onChange={(e) => setSemester(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-amber-500"
            >
              {SEMESTER_OPTIONS.map((sem) => (
                <option key={sem} value={sem}>
                  {sem === 'All' ? 'All Semesters' : sem}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="study-filter-difficulty"
              className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1"
            >
              Difficulty
            </label>
            <select
              id="study-filter-difficulty"
              value={difficulty}
              onChange={(e) => setDifficulty(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-amber-500"
            >
              <option value="All">All Levels</option>
              <option value="Beginner">Beginner</option>
              <option value="Intermediate">Intermediate</option>
              <option value="Advanced">Advanced</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="study-sort-by"
              className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1"
            >
              Sort By
            </label>
            <select
              id="study-sort-by"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as StudyMaterialFilters['sortBy'])}
              className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-amber-500"
            >
              <option value="highest_rated">Highest Rated First</option>
              <option value="most_rated">Most Student Ratings</option>
              <option value="beginner_first">Beginner Friendly First</option>
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-100 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
          <span className="font-mono tabular-nums">
            Showing <strong className="text-slate-900 dark:text-slate-100">{filtered.length}</strong>{' '}
            of {materials.length} free study resources
            {searchQuery.trim() ? ` matching "${searchQuery.trim()}"` : ''}
          </span>
          {hasCustomFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1.5 font-semibold text-neutral-900 dark:text-neutral-100 hover:underline underline-offset-4"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Reset filters</span>
            </button>
          )}
        </div>
      </section>

      {/* Materials Grid */}
      {filtered.length === 0 ? (
        <div className="p-12 text-center bg-white dark:bg-[#111113] border border-neutral-200/90 dark:border-neutral-800 rounded-2xl space-y-3">
          <p className="text-sm font-medium text-neutral-900 dark:text-neutral-100">
            No free study materials match your current filters.
          </p>
          <p className="text-xs text-neutral-500 dark:text-neutral-400">
            Try switching the subject, format, or clearing your search term.
          </p>
          {hasCustomFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-neutral-950 hover:bg-neutral-800 dark:bg-white dark:text-neutral-950 text-white text-xs font-semibold"
            >
              Reset Filters
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filtered.map((item) => {
            const accent = getSubjectAccent(item.subject);
            const activeHover =
              hoveredStar && hoveredStar.id === item.id ? hoveredStar.stars : null;
            const highlightedStars = activeHover ?? item.userRating ?? 0;

            return (
              <article
                key={item.id}
                className={`flex flex-col justify-between overflow-hidden bg-white dark:bg-[#111113] border border-neutral-200/90 dark:border-neutral-800 rounded-2xl transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md ${accent.hoverBorder}`}
              >
                <div className="p-5 flex-1 flex flex-col justify-between">
                  <div className="space-y-3">
                    {/* Top Kicker Row (Zero-Pill) */}
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className={`font-mono text-[11px] uppercase tracking-wider truncate ${accent.kicker}`}>
                        {item.subject}
                      </span>
                      <span className="font-mono text-[11px] font-medium text-emerald-700 dark:text-emerald-400 whitespace-nowrap shrink-0">
                        100% Free
                      </span>
                    </div>

                    {/* Rating Summary Row */}
                    <div className="flex items-center gap-2 text-xs">
                      <span className="inline-flex items-center gap-1 font-mono tabular-nums font-bold text-sm text-slate-950 dark:text-white">
                        <Star
                          className="w-4 h-4 text-amber-500 fill-amber-500"
                          aria-hidden="true"
                        />
                        {item.averageRating.toFixed(1)}
                      </span>
                      <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400">
                        / 5.0 · {item.ratingCount} ratings
                      </span>
                      {item.isDemo && (
                        <span className="text-slate-400 dark:text-slate-500">· Starter</span>
                      )}
                    </div>

                    {/* Title & Author */}
                    <div>
                      <h2 className="font-display text-base font-bold text-slate-950 dark:text-white leading-snug">
                        {item.title}
                      </h2>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                        {item.author} · {item.sourcePlatform}
                      </p>
                    </div>

                    {/* Description */}
                    <p className="text-sm text-slate-600 dark:text-slate-300/90 leading-relaxed line-clamp-3">
                      {item.description}
                    </p>

                    {/* Format, Semester, Difficulty & Topics */}
                    <div className="space-y-1 text-xs">
                      <div className="font-mono tabular-nums text-slate-600 dark:text-slate-400">
                        {item.format} · {item.semesterTag} · {item.difficulty}
                      </div>
                      {item.topics.length > 0 && (
                        <div className="text-slate-500 dark:text-slate-400 line-clamp-2">
                          <span className="font-semibold text-slate-700 dark:text-slate-200">
                            Topics:
                          </span>{' '}
                          {item.topics.slice(0, 4).join(', ')}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Footer: Interactive 1–5 Star Rating + Direct Resource Link */}
                  <div className="mt-5 pt-4 border-t border-slate-100 dark:border-slate-800 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <div
                        className="flex items-center gap-0.5"
                        onMouseLeave={() => setHoveredStar(null)}
                        role="group"
                        aria-label={`Rate ${item.title}`}
                      >
                        {[1, 2, 3, 4, 5].map((star) => {
                          const filled = star <= highlightedStars;
                          return (
                            <button
                              key={star}
                              type="button"
                              disabled={ratingInFlight === item.id}
                              onMouseEnter={() => setHoveredStar({ id: item.id, stars: star })}
                              onClick={() => handleRate(item.id, star)}
                              aria-label={`Rate ${item.title} ${star} ${star === 1 ? 'star' : 'stars'}`}
                              className="p-1 rounded hover:bg-amber-50 dark:hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 disabled:opacity-50"
                            >
                              <Star
                                className={`w-4 h-4 transition-colors ${
                                  filled
                                    ? 'text-amber-500 fill-amber-500'
                                    : 'text-slate-300 dark:text-slate-700'
                                }`}
                                aria-hidden="true"
                              />
                            </button>
                          );
                        })}
                      </div>

                      <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400 whitespace-nowrap">
                        {item.userRating ? `Your rating: ${item.userRating}/5` : 'Rate resource'}
                      </span>
                    </div>

                    <a
                      href={sanitizeExternalUrl(item.resourceUrl)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={`w-full inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold transition-all whitespace-nowrap ${accent.cta}`}
                    >
                      <span>Open Free Resource</span>
                      <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                    </a>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <TopRatedResourcesSection featureKey="study-materials" />
    </div>
  );
}
