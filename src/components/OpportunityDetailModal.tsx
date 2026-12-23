import { useEffect } from 'react';
import {
  Bookmark,
  BookmarkCheck,
  CalendarPlus,
  ExternalLink,
  X,
  ShieldCheck,
  AlertTriangle,
  Globe,
} from 'lucide-react';
import type { Opportunity, TrackingStatus } from '../types/opportunity.ts';
import {
  isConfirmedFreeCertificate,
  sanitizeExternalUrl,
} from '../utils/opportunityLogic.ts';
import { verificationLabel } from './OpportunityCard.tsx';

interface OpportunityDetailModalProps {
  opportunity: Opportunity | null;
  isBookmarked: boolean;
  trackingStatus?: TrackingStatus;
  onClose: () => void;
  onToggleBookmark: (opp: Opportunity) => void;
  onChangeTrackingStatus: (oppId: number, status: TrackingStatus) => void;
  onAddToCalendar: (opp: Opportunity) => void;
  onExternalClick: (opp: Opportunity) => void;
}

function formatDateFull(iso: string | null): string {
  if (!iso) return 'Rolling / Not specified';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return 'Not specified';
  return d.toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function OpportunityDetailModal({
  opportunity,
  isBookmarked,
  trackingStatus = 'saved',
  onClose,
  onToggleBookmark,
  onChangeTrackingStatus,
  onAddToCalendar,
  onExternalClick,
}: OpportunityDetailModalProps) {
  useEffect(() => {
    if (!opportunity) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [opportunity, onClose]);

  if (!opportunity) return null;

  const ver = verificationLabel(opportunity);
  const freeCertConfirmed = isConfirmedFreeCertificate(opportunity);
  const regHref = sanitizeExternalUrl(opportunity.registrationUrl);
  const srcHref = sanitizeExternalUrl(opportunity.sourceUrl);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-end bg-zinc-950/50 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="opportunity-detail-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl h-full bg-white dark:bg-zinc-950 border-l border-zinc-200 dark:border-zinc-800 overflow-y-auto flex flex-col justify-between"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-6 sm:p-8 space-y-6">
          {/* Header */}
          <div className="flex items-start justify-between gap-4">
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400">
                <span className="capitalize font-medium text-zinc-800 dark:text-zinc-200">
                  {opportunity.type}
                </span>
                <span aria-hidden="true">·</span>
                <span>{opportunity.category}</span>
                <span aria-hidden="true">·</span>
                <span className={ver.className}>{ver.text}</span>
              </div>
              <h2
                id="opportunity-detail-title"
                className="font-display text-2xl font-semibold text-zinc-950 dark:text-zinc-50 leading-tight text-balance"
              >
                {opportunity.title}
              </h2>
              <p className="text-sm text-zinc-600 dark:text-zinc-400">
                Organized by <span className="font-medium text-zinc-900 dark:text-zinc-100">{opportunity.provider}</span>{' '}
                via {opportunity.sourcePlatform}
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close opportunity details"
              className="p-2 rounded-lg text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors shrink-0"
            >
              <X className="w-5 h-5" aria-hidden="true" />
            </button>
          </div>

          {/* Demo / Unverified transparency notice */}
          {(opportunity.isDemo || opportunity.verificationStatus === 'pending_review') && (
            <div className="p-3.5 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 text-xs text-zinc-700 dark:text-zinc-300 leading-relaxed">
              {opportunity.isDemo ? (
                <>
                  <strong className="font-semibold text-zinc-900 dark:text-zinc-100">Sample / Demo Listing:</strong>{' '}
                  This starter listing illustrates official CSE opportunity details. Verify current enrollment windows on the provider&apos;s official page before applying.
                </>
              ) : (
                <>
                  <strong className="font-semibold text-amber-700 dark:text-amber-400">Auto-Discovered (Pending Admin Verification):</strong>{' '}
                  Discovered automatically by the weekly sync engine. Confirm details directly on the official organizer website.
                </>
              )}
            </div>
          )}

          {/* Description */}
          <div>
            <h3 className="text-xs font-semibold text-zinc-500 dark:text-zinc-400 mb-2">
              Overview
            </h3>
            <p className="text-sm text-zinc-700 dark:text-zinc-300 leading-relaxed">
              {opportunity.description}
            </p>
          </div>

          {/* Structured Key Specifications Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-4 py-5 border-y border-zinc-200 dark:border-zinc-800 text-sm">
            <div>
              <div className="text-xs text-zinc-500 dark:text-zinc-400 mb-0.5">Learning Cost</div>
              <div className="font-medium text-zinc-900 dark:text-zinc-100">
                {opportunity.isFreeLearning ? 'Free Learning Confirmed' : opportunity.fee}
              </div>
            </div>

            <div>
              <div className="text-xs text-zinc-500 dark:text-zinc-400 mb-0.5">Certificate Policy</div>
              <div
                className={`font-medium ${
                  freeCertConfirmed
                    ? 'text-emerald-700 dark:text-emerald-400'
                    : 'text-zinc-900 dark:text-zinc-100'
                }`}
              >
                {opportunity.certificateType} ({opportunity.certificateAvailable ? 'Certificate Available' : 'No Certificate'})
              </div>
            </div>

            <div>
              <div className="text-xs text-zinc-500 dark:text-zinc-400 mb-0.5">Difficulty Level</div>
              <div className="font-medium text-zinc-900 dark:text-zinc-100">{opportunity.difficulty}</div>
            </div>

            <div>
              <div className="text-xs text-zinc-500 dark:text-zinc-400 mb-0.5">Duration</div>
              <div className="font-mono tabular-nums text-zinc-900 dark:text-zinc-100">
                {opportunity.duration || 'Self-paced'}
              </div>
            </div>

            <div>
              <div className="text-xs text-zinc-500 dark:text-zinc-400 mb-0.5">Mode &amp; Location</div>
              <div className="font-medium text-zinc-900 dark:text-zinc-100">
                {opportunity.mode} · {opportunity.location || opportunity.region}
              </div>
            </div>

            <div>
              <div className="text-xs text-zinc-500 dark:text-zinc-400 mb-0.5">Participation Fee</div>
              <div className="font-medium text-zinc-900 dark:text-zinc-100">{opportunity.fee}</div>
            </div>

            <div>
              <div className="text-xs text-zinc-500 dark:text-zinc-400 mb-0.5">Start Date</div>
              <div className="font-mono tabular-nums text-zinc-900 dark:text-zinc-100">
                {formatDateFull(opportunity.startDate)}
              </div>
            </div>

            <div>
              <div className="text-xs text-zinc-500 dark:text-zinc-400 mb-0.5">Registration Deadline</div>
              <div className="font-mono tabular-nums text-zinc-900 dark:text-zinc-100">
                {formatDateFull(opportunity.deadline)}
              </div>
            </div>

            <div>
              <div className="text-xs text-zinc-500 dark:text-zinc-400 mb-0.5">Timezone</div>
              <div className="text-zinc-900 dark:text-zinc-100">{opportunity.timezone || 'IST (UTC+5:30)'}</div>
            </div>

            <div>
              <div className="text-xs text-zinc-500 dark:text-zinc-400 mb-0.5">Participation &amp; Team Size</div>
              <div className="text-zinc-900 dark:text-zinc-100">
                {opportunity.participationType} ({opportunity.teamSize})
              </div>
            </div>

            <div className="sm:col-span-2">
              <div className="text-xs text-zinc-500 dark:text-zinc-400 mb-0.5">Eligibility</div>
              <div className="text-zinc-900 dark:text-zinc-100">{opportunity.eligibility}</div>
            </div>

            {opportunity.prizePool && (
              <div className="sm:col-span-2">
                <div className="text-xs text-zinc-500 dark:text-zinc-400 mb-0.5">Verified Prize / Stipend Info</div>
                <div className="font-medium text-zinc-950 dark:text-zinc-50">{opportunity.prizePool}</div>
              </div>
            )}
          </div>

          {/* Skills & Themes */}
          {opportunity.skills.length > 0 && (
            <div>
              <div className="text-xs text-zinc-500 dark:text-zinc-400 mb-1.5">Skills Covered</div>
              <p className="text-sm text-zinc-800 dark:text-zinc-200">
                {opportunity.skills.join('  ·  ')}
              </p>
            </div>
          )}

          {opportunity.themes.length > 0 && (
            <div>
              <div className="text-xs text-zinc-500 dark:text-zinc-400 mb-1.5">Problem Statements / Themes</div>
              <p className="text-sm text-zinc-800 dark:text-zinc-200">
                {opportunity.themes.join('  ·  ')}
              </p>
            </div>
          )}

          {/* Source Integrity & Verification Audit */}
          <div className="space-y-2 text-xs text-zinc-500 dark:text-zinc-400 pt-2">
            <div className="flex items-center gap-2">
              {opportunity.linkStatus === 'broken' ? (
                <AlertTriangle className="w-4 h-4 text-red-500 shrink-0" aria-hidden="true" />
              ) : (
                <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" aria-hidden="true" />
              )}
              <span>
                Link Status:{' '}
                <strong className="text-zinc-800 dark:text-zinc-200">
                  {opportunity.linkStatus === 'ok'
                    ? `Reachable (HTTP ${opportunity.linkHttpCode ?? 200})`
                    : opportunity.linkStatus === 'broken'
                      ? `Flagged Unreachable (HTTP ${opportunity.linkHttpCode ?? 'Timeout'})`
                      : 'Pending Next Automated Check'}
                </strong>
                {' · '}Last Verified: <span className="font-mono tabular-nums">{formatDateFull(opportunity.lastVerifiedAt)}</span>
              </span>
            </div>
            <div className="flex items-center gap-2 break-all">
              <Globe className="w-4 h-4 text-zinc-400 shrink-0" aria-hidden="true" />
              <span>
                Official Source:{' '}
                <a
                  href={srcHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-indigo-700 dark:text-indigo-400 underline underline-offset-2"
                >
                  {opportunity.sourceUrl}
                </a>
              </span>
            </div>
          </div>

          {/* Bookmark Status Control if saved */}
          {isBookmarked && (
            <div className="pt-4 border-t border-zinc-200 dark:border-zinc-800">
              <label
                htmlFor="detail-tracking-status"
                className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1.5"
              >
                Your Registration Progress
              </label>
              <select
                id="detail-tracking-status"
                value={trackingStatus}
                onChange={(e) =>
                  onChangeTrackingStatus(opportunity.id, e.target.value as TrackingStatus)
                }
                className="w-full sm:w-64 px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-sm text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-indigo-600"
              >
                <option value="saved">Saved for Later</option>
                <option value="in_progress">In Progress / Preparing</option>
                <option value="applied">Applied / Registered</option>
                <option value="completed">Completed</option>
              </select>
            </div>
          )}
        </div>

        {/* Sticky Footer CTA */}
        <div className="sticky bottom-0 p-4 sm:px-8 bg-white dark:bg-zinc-950 border-t border-zinc-200 dark:border-zinc-800 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onToggleBookmark(opportunity)}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 text-xs font-semibold text-zinc-800 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors whitespace-nowrap"
            >
              {isBookmarked ? (
                <BookmarkCheck className="w-4 h-4 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
              ) : (
                <Bookmark className="w-4 h-4" aria-hidden="true" />
              )}
              <span>{isBookmarked ? 'Saved' : 'Bookmark'}</span>
            </button>

            <button
              type="button"
              onClick={() => onAddToCalendar(opportunity)}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 text-xs font-semibold text-zinc-800 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors whitespace-nowrap"
            >
              <CalendarPlus className="w-4 h-4" aria-hidden="true" />
              <span>Add to Calendar (.ics)</span>
            </button>
          </div>

          <a
            href={regHref}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => onExternalClick(opportunity)}
            className="inline-flex items-center gap-2 px-5 py-2 rounded-lg bg-indigo-700 hover:bg-indigo-800 dark:bg-indigo-600 dark:hover:bg-indigo-500 text-white text-xs font-semibold transition-colors whitespace-nowrap"
          >
            <span>Open Official Registration</span>
            <ExternalLink className="w-4 h-4" aria-hidden="true" />
          </a>
        </div>
      </div>
    </div>
  );
}
