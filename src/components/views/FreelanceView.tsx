import { useMemo, useState } from 'react';
import {
  Briefcase,
  CheckCircle2,
  Clock,
  ExternalLink,
  Laptop,
  Mail,
  MapPin,
  RotateCcw,
  X,
} from 'lucide-react';
import type { FreelanceFilters, FreelanceGig } from '../../types/opportunity.ts';
import { filterFreelanceGigs, FREELANCE_CATEGORIES } from '../../utils/communityLogic.ts';
import { formatDeadlineRelative, sanitizeExternalUrl } from '../../utils/opportunityLogic.ts';
import { FeaturePhotoSlider } from '../FeaturePhotoSlider.tsx';
import { FEATURE_PHOTO_ALBUMS } from '../../utils/featureSlidesData.ts';
import { TopRatedResourcesSection } from '../TopRatedResourcesSection.tsx';

interface FreelanceViewProps {
  gigs: FreelanceGig[];
  searchQuery: string;
}

export function FreelanceView({ gigs, searchQuery }: FreelanceViewProps) {
  const [filters, setFilters] = useState<FreelanceFilters>({
    category: 'all',
    paymentType: 'all',
    experienceLevel: 'all',
    workMode: 'all',
    includeClosed: false,
  });
  const [selectedGig, setSelectedGig] = useState<FreelanceGig | null>(null);

  const filteredGigs = useMemo(
    () => filterFreelanceGigs(gigs, { ...filters, search: searchQuery }),
    [gigs, filters, searchQuery]
  );

  const resetFilters = () =>
    setFilters({
      category: 'all',
      paymentType: 'all',
      experienceLevel: 'all',
      workMode: 'all',
      includeClosed: false,
    });

  const remoteCount = gigs.filter((g) => g.workMode === 'Remote' && g.status !== 'closed').length;
  const beginnerFriendlyCount = gigs.filter(
    (g) => g.experienceLevel === 'Beginner' && g.status !== 'closed'
  ).length;

  return (
    <div className="space-y-6">
      {/* Architectural Monochrome Hero */}
      <section className="rounded-2xl bg-white dark:bg-[#111113] border border-neutral-200/90 dark:border-neutral-800 p-6 sm:p-8">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5">
          <div className="space-y-2 max-w-2xl">
            <p className="text-[11px] font-mono uppercase tracking-[0.14em] text-neutral-500 dark:text-neutral-400">
              Paid Student Projects · Flexible Campus Schedules
            </p>
            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-neutral-950 dark:text-white">
              Available Freelance Work for CSE Students
            </h1>
            <p className="text-sm text-neutral-600 dark:text-neutral-400 leading-relaxed">
              Explore scoped remote and hybrid freelance projects with transparent budgets, weekly
              time commitments, exact deliverables, required tech stack, and direct application links.
            </p>
          </div>

          <div className="flex items-center gap-5 text-xs font-mono tabular-nums bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl px-4 py-2.5 shrink-0">
            <div>
              <div className="text-neutral-500 dark:text-neutral-400">Open Gigs</div>
              <div className="text-lg font-bold text-neutral-950 dark:text-white">{gigs.length}</div>
            </div>
            <div className="h-7 w-px bg-neutral-200 dark:bg-neutral-800" aria-hidden="true" />
            <div>
              <div className="text-neutral-500 dark:text-neutral-400">Remote</div>
              <div className="text-lg font-bold text-neutral-950 dark:text-white">{remoteCount}</div>
            </div>
            <div className="h-7 w-px bg-neutral-200 dark:bg-neutral-800" aria-hidden="true" />
            <div>
              <div className="text-neutral-500 dark:text-neutral-400">Beginner Ready</div>
              <div className="text-lg font-bold text-neutral-950 dark:text-white">{beginnerFriendlyCount}</div>
            </div>
          </div>
        </div>
      </section>

      {/* Slideable Feature Photo Gallery */}
      <FeaturePhotoSlider
        slides={FEATURE_PHOTO_ALBUMS.freelance}
        variant="gallery"
        heading="Student Freelance Engineering Projects Slides"
      />

      {/* Filter Bar */}
      <section className="bg-white dark:bg-[#111113] border border-neutral-200/90 dark:border-neutral-800 rounded-2xl p-4 space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div>
            <label
              htmlFor="freelance-category"
              className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1"
            >
              Project Category
            </label>
            <select
              id="freelance-category"
              value={filters.category}
              onChange={(e) => setFilters((f) => ({ ...f, category: e.target.value }))}
              className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs text-slate-900 dark:text-slate-100"
            >
              <option value="all">All Categories</option>
              {FREELANCE_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="freelance-payment"
              className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1"
            >
              Payment Structure
            </label>
            <select
              id="freelance-payment"
              value={filters.paymentType}
              onChange={(e) => setFilters((f) => ({ ...f, paymentType: e.target.value }))}
              className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs text-slate-900 dark:text-slate-100"
            >
              <option value="all">All Payment Types</option>
              <option value="Fixed Price">Fixed Price</option>
              <option value="Milestone-Based">Milestone-Based</option>
              <option value="Hourly">Hourly</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="freelance-level"
              className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1"
            >
              Experience Level
            </label>
            <select
              id="freelance-level"
              value={filters.experienceLevel}
              onChange={(e) => setFilters((f) => ({ ...f, experienceLevel: e.target.value }))}
              className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs text-slate-900 dark:text-slate-100"
            >
              <option value="all">All Levels</option>
              <option value="Beginner">Beginner</option>
              <option value="Intermediate">Intermediate</option>
              <option value="Advanced">Advanced</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="freelance-mode"
              className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1"
            >
              Work Mode
            </label>
            <select
              id="freelance-mode"
              value={filters.workMode}
              onChange={(e) => setFilters((f) => ({ ...f, workMode: e.target.value }))}
              className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs text-slate-900 dark:text-slate-100"
            >
              <option value="all">Remote &amp; Hybrid</option>
              <option value="Remote">Remote Only</option>
              <option value="Hybrid">Hybrid</option>
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-slate-800 text-xs">
          <span className="font-mono tabular-nums text-slate-600 dark:text-slate-400">
            Showing <strong className="text-slate-950 dark:text-white">{filteredGigs.length}</strong>{' '}
            of {gigs.length} freelance projects · Starter listings marked Sample / Demo
          </span>
          <button
            type="button"
            onClick={resetFilters}
            className="inline-flex items-center gap-1 font-semibold text-orange-700 dark:text-orange-400 hover:underline"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Reset Filters</span>
          </button>
        </div>
      </section>

      {/* Freelance Cards Grid */}
      {filteredGigs.length === 0 ? (
        <div className="p-10 text-center bg-white/95 dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 rounded-2xl space-y-2">
          <Laptop className="w-8 h-8 mx-auto text-orange-600 dark:text-orange-400" aria-hidden="true" />
          <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
            No freelance projects match your current filters.
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="text-xs font-semibold text-orange-700 dark:text-orange-400 hover:underline"
          >
            Clear all filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {filteredGigs.map((gig) => (
            <article
              key={gig.id}
              className="flex flex-col justify-between overflow-hidden bg-white dark:bg-[#111113] border border-neutral-200/90 dark:border-neutral-800 rounded-2xl hover:shadow-md hover:border-neutral-400 dark:hover:border-neutral-600 transition-all"
            >
              <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                <div className="space-y-3">
                  {/* Kicker & Status */}
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-mono text-[11px] uppercase tracking-wider text-neutral-500 dark:text-neutral-400 truncate">
                      {gig.category} · {gig.experienceLevel}
                    </span>
                    <span className="font-mono tabular-nums text-[11px] font-semibold shrink-0">
                      {gig.status === 'closing_soon' ? (
                        <span className="text-rose-700 dark:text-rose-400">Closing Soon</span>
                      ) : (
                        <span className="text-emerald-700 dark:text-emerald-400">Open</span>
                      )}
                      {gig.isDemo && (
                        <span className="text-neutral-400 dark:text-neutral-500"> · Sample / Demo</span>
                      )}
                    </span>
                  </div>

                  {/* Title & Client */}
                  <div>
                    <h2 className="font-display text-lg font-bold text-neutral-950 dark:text-white leading-snug">
                      {gig.title}
                    </h2>
                    <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
                      {gig.clientName} · {gig.clientType}
                    </p>
                  </div>

                  {/* Compensation & Schedule Strip */}
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 p-3 rounded-xl bg-neutral-50 dark:bg-neutral-900/60 border border-neutral-200/80 dark:border-neutral-800 text-xs">
                    <div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">
                        Budget ({gig.paymentType})
                      </div>
                      <div className="font-mono tabular-nums font-bold text-emerald-700 dark:text-emerald-400 mt-0.5">
                        {gig.budget}
                      </div>
                    </div>
                    <div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">
                        Duration
                      </div>
                      <div className="font-semibold text-slate-900 dark:text-slate-100 mt-0.5">
                        {gig.duration}
                      </div>
                    </div>
                    <div className="col-span-2 sm:col-span-1">
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">
                        Weekly Effort
                      </div>
                      <div className="font-semibold text-slate-900 dark:text-slate-100 mt-0.5">
                        {gig.weeklyHours}
                      </div>
                    </div>
                  </div>

                  {/* Description */}
                  <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                    {gig.description}
                  </p>

                  {/* Concrete Deliverables Preview */}
                  {gig.deliverables.length > 0 && (
                    <div className="space-y-1">
                      <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                        Key Deliverables
                      </div>
                      <ul className="space-y-1 text-xs text-slate-700 dark:text-slate-300">
                        {gig.deliverables.slice(0, 3).map((d, idx) => (
                          <li key={idx} className="flex items-start gap-1.5">
                            <CheckCircle2
                              className="w-3.5 h-3.5 text-orange-600 dark:text-orange-400 shrink-0 mt-0.5"
                              aria-hidden="true"
                            />
                            <span>{d}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {/* Required Tech Stack & Location */}
                  <div className="space-y-1 text-xs text-slate-600 dark:text-slate-400 pt-1">
                    <div>
                      <strong className="text-slate-800 dark:text-slate-200">Skills: </strong>
                      <span className="font-mono">{gig.skills.join(' · ')}</span>
                    </div>
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
                        {gig.location} ({gig.workMode})
                      </span>
                      <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                        <Clock className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
                        Apply: {formatDeadlineRelative(gig.deadline)}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Footer Actions */}
                <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => setSelectedGig(gig)}
                    className="text-xs font-semibold text-neutral-700 dark:text-neutral-300 hover:text-neutral-950 dark:hover:text-white underline-offset-4 hover:underline"
                  >
                    Full Project Brief ({gig.deliverables.length} deliverables)
                  </button>

                  <a
                    href={sanitizeExternalUrl(gig.applyUrl)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-neutral-950 hover:bg-neutral-800 dark:bg-white dark:text-neutral-950 dark:hover:bg-neutral-200 text-white text-xs font-semibold whitespace-nowrap"
                  >
                    <span>Apply / Pitch</span>
                    <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                  </a>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* FULL FREELANCE DETAILS MODAL */}
      {selectedGig && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-label={`Full details for ${selectedGig.title}`}
          onClick={() => setSelectedGig(null)}
        >
          <div
            className="w-full max-w-2xl max-h-[88vh] overflow-y-auto bg-white dark:bg-[#111113] border border-neutral-200 dark:border-neutral-800 rounded-2xl shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-6 space-y-5">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <div className="text-[11px] font-mono uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
                    {selectedGig.category} · {selectedGig.clientType}
                    {selectedGig.isDemo ? ' · Sample / Demo Listing' : ' · Verified Listing'}
                  </div>
                  <h2 className="font-display text-xl font-bold text-slate-950 dark:text-white mt-1">
                    {selectedGig.title}
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Client: <strong className="text-slate-800 dark:text-slate-200">{selectedGig.clientName}</strong>
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedGig(null)}
                  aria-label="Close project brief"
                  className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <X className="w-5 h-5" aria-hidden="true" />
                </button>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs">
                <div>
                  <div className="text-slate-500">Budget</div>
                  <div className="font-mono font-bold text-emerald-700 dark:text-emerald-400 mt-0.5">
                    {selectedGig.budget}
                  </div>
                </div>
                <div>
                  <div className="text-slate-500">Payment Type</div>
                  <div className="font-semibold text-slate-900 dark:text-slate-100 mt-0.5">
                    {selectedGig.paymentType}
                  </div>
                </div>
                <div>
                  <div className="text-slate-500">Duration</div>
                  <div className="font-semibold text-slate-900 dark:text-slate-100 mt-0.5">
                    {selectedGig.duration}
                  </div>
                </div>
                <div>
                  <div className="text-slate-500">Weekly Effort</div>
                  <div className="font-semibold text-slate-900 dark:text-slate-100 mt-0.5">
                    {selectedGig.weeklyHours}
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <h3 className="text-xs font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                  Scope &amp; Description
                </h3>
                <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                  {selectedGig.description}
                </p>
              </div>

              <div className="space-y-2">
                <h3 className="text-xs font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                  All Expected Deliverables
                </h3>
                <ul className="space-y-1.5 text-sm text-slate-700 dark:text-slate-300">
                  {selectedGig.deliverables.map((item, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <CheckCircle2
                        className="w-4 h-4 text-orange-600 dark:text-orange-400 shrink-0 mt-0.5"
                        aria-hidden="true"
                      />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs pt-2 border-t border-slate-100 dark:border-slate-800">
                <div>
                  <span className="font-semibold text-slate-800 dark:text-slate-200">
                    Required Stack:{' '}
                  </span>
                  <span className="font-mono text-slate-600 dark:text-slate-400">
                    {selectedGig.skills.join(', ')}
                  </span>
                </div>
                <div>
                  <span className="font-semibold text-slate-800 dark:text-slate-200">
                    Mode &amp; Location:{' '}
                  </span>
                  <span className="text-slate-600 dark:text-slate-400">
                    {selectedGig.workMode} · {selectedGig.location}
                  </span>
                </div>
                <div>
                  <span className="font-semibold text-slate-800 dark:text-slate-200">
                    Experience Level:{' '}
                  </span>
                  <span className="text-slate-600 dark:text-slate-400">
                    {selectedGig.experienceLevel}
                  </span>
                </div>
                <div>
                  <span className="font-semibold text-slate-800 dark:text-slate-200">
                    Application Cutoff:{' '}
                  </span>
                  <span className="font-mono text-slate-600 dark:text-slate-400">
                    {formatDeadlineRelative(selectedGig.deadline)}
                  </span>
                </div>
                {selectedGig.contactEmail && (
                  <div className="sm:col-span-2 inline-flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
                    <Mail className="w-3.5 h-3.5 text-orange-600" aria-hidden="true" />
                    <span>Project Contact: {selectedGig.contactEmail}</span>
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-200 dark:border-slate-800">
                <span className="inline-flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                  <Briefcase className="w-3.5 h-3.5" aria-hidden="true" />
                  Always confirm milestones &amp; payment terms directly with the client.
                </span>
                <a
                  href={sanitizeExternalUrl(selectedGig.applyUrl)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-neutral-950 hover:bg-neutral-800 dark:bg-white dark:text-neutral-950 text-white text-xs font-semibold"
                >
                  <span>Open Application Link</span>
                  <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                </a>
              </div>
            </div>
          </div>
        </div>
      )}

      <TopRatedResourcesSection featureKey="freelance" />
    </div>
  );
}
