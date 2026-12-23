import {
  Bookmark,
  BookmarkCheck,
  CalendarPlus,
  ExternalLink,
  MapPin,
  Clock,
  Award,
  Users,
  ShieldCheck,
  AlertTriangle,
} from 'lucide-react';
import type { Opportunity, TrackingStatus } from '../types/opportunity.ts';
import {
  formatDeadlineRelative,
  isConfirmedFreeCertificate,
  sanitizeExternalUrl,
} from '../utils/opportunityLogic.ts';

interface OpportunityCardProps {
  opportunity: Opportunity;
  isBookmarked: boolean;
  trackingStatus?: TrackingStatus;
  matchReasons?: string[];
  onToggleBookmark: (opp: Opportunity) => void;
  onViewDetails: (opp: Opportunity) => void;
  onAddToCalendar: (opp: Opportunity) => void;
  onExternalClick: (opp: Opportunity) => void;
}

export function verificationLabel(opp: Opportunity): {
  text: string;
  className: string;
} {
  if (opp.verificationStatus === 'verified' && !opp.isDemo) {
    return {
      text: 'Verified Official',
      className: 'text-emerald-700 dark:text-emerald-400 font-medium',
    };
  }
  if (opp.verificationStatus === 'pending_review') {
    return {
      text: 'Auto-Discovered',
      className: 'text-amber-700 dark:text-amber-400 font-medium',
    };
  }
  if (opp.isDemo || opp.verificationStatus === 'demo') {
    return {
      text: 'Sample',
      className: 'text-neutral-500 dark:text-neutral-400 font-medium',
    };
  }
  return {
    text: 'Unverified',
    className: 'text-amber-700 dark:text-amber-400 font-medium',
  };
}

export function OpportunityCard({
  opportunity,
  isBookmarked,
  trackingStatus,
  matchReasons,
  onToggleBookmark,
  onViewDetails,
  onAddToCalendar,
  onExternalClick,
}: OpportunityCardProps) {
  const safeHref = sanitizeExternalUrl(opportunity.registrationUrl);
  const ver = verificationLabel(opportunity);
  const freeCertConfirmed = isConfirmedFreeCertificate(opportunity);
  const deadlineLabel = formatDeadlineRelative(opportunity.deadline);
  const isUrgent = opportunity.status === 'closing_soon';
  const isExpired = opportunity.status === 'expired' || opportunity.status === 'closed';

  const lastVerifiedStr = opportunity.lastVerifiedAt
    ? new Date(opportunity.lastVerifiedAt).toLocaleDateString('en-IN', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      })
    : 'Not yet checked';

  return (
    <article className="group flex flex-col justify-between bg-white dark:bg-[#111113] border border-neutral-200/90 dark:border-neutral-800 rounded-2xl transition-all duration-200 hover:border-neutral-400 dark:hover:border-neutral-600 hover:shadow-[0_6px_24px_rgba(10,10,11,0.05)] dark:hover:shadow-[0_8px_28px_rgba(0,0,0,0.4)]">
      <div className="flex flex-col flex-1 justify-between p-5">
        <div>
          {/* Quiet 1-line unboxed metadata kicker */}
          <div className="flex items-center justify-between gap-3 text-[11px] mb-2.5">
            <span className="font-mono uppercase tracking-wider text-neutral-500 dark:text-neutral-400 truncate min-w-0">
              {opportunity.category}
            </span>
            <span className={`shrink-0 whitespace-nowrap ${ver.className}`}>{ver.text}</span>
          </div>

          {/* Title */}
          <h3 className="font-display text-base font-bold text-neutral-950 dark:text-white leading-snug tracking-tight">
            <button
              type="button"
              onClick={() => onViewDetails(opportunity)}
              className="text-left hover:underline underline-offset-4 decoration-neutral-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-900 dark:focus-visible:ring-neutral-200 rounded"
            >
              {opportunity.title}
            </button>
          </h3>

          {/* Provider subtitle */}
          <p className="text-xs font-medium text-neutral-500 dark:text-neutral-400 mt-1 mb-2.5">
            {opportunity.provider}
          </p>

          {/* Description */}
          <p className="text-sm text-neutral-600 dark:text-neutral-300 leading-relaxed line-clamp-2 mb-4">
            {opportunity.description}
          </p>

          {/* Match reason (if personalized) */}
          {matchReasons && matchReasons.length > 0 && (
            <p className="text-xs text-neutral-800 dark:text-neutral-200 font-medium mb-3">
              Match: <span className="text-neutral-500 dark:text-neutral-400">{matchReasons.join(' · ')}</span>
            </p>
          )}

          {/* Structured inline specs (zero pills) */}
          <div className="space-y-2 pt-3 border-t border-neutral-100 dark:border-neutral-800/80 text-xs text-neutral-600 dark:text-neutral-400">
            {opportunity.type === 'certification' && (
              <>
                <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
                  <span className="inline-flex items-center gap-1 whitespace-nowrap">
                    <Award
                      className={`w-3.5 h-3.5 shrink-0 ${
                        freeCertConfirmed ? 'text-emerald-600 dark:text-emerald-400' : 'text-neutral-500'
                      }`}
                      aria-hidden="true"
                    />
                    <span
                      className={
                        freeCertConfirmed
                          ? 'text-emerald-700 dark:text-emerald-400 font-semibold'
                          : 'text-neutral-700 dark:text-neutral-300 font-medium'
                      }
                    >
                      {freeCertConfirmed
                        ? 'Free Certificate Confirmed'
                        : opportunity.certificateType === 'Audit Free / Paid Cert'
                          ? 'Free Learning · Paid Cert'
                          : opportunity.certificateType === 'No Certificate'
                            ? 'Free Learning · No Cert'
                            : opportunity.certificateType}
                    </span>
                  </span>
                  <span className="whitespace-nowrap font-mono tabular-nums text-neutral-500 dark:text-neutral-400">
                    {opportunity.difficulty}
                    {opportunity.duration ? ` · ${opportunity.duration}` : ''}
                  </span>
                </div>
                {opportunity.skills.length > 0 && (
                  <div className="text-neutral-500 dark:text-neutral-400 truncate">
                    Skills:{' '}
                    <span className="text-neutral-800 dark:text-neutral-200">
                      {opportunity.skills.join(', ')}
                    </span>
                  </div>
                )}
              </>
            )}

            {opportunity.type === 'hackathon' && (
              <>
                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 shrink-0 text-neutral-400" aria-hidden="true" />
                    <span>
                      {opportunity.mode} ({opportunity.location || opportunity.region})
                    </span>
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1">
                    <Users className="w-3.5 h-3.5 shrink-0 text-neutral-400" aria-hidden="true" />
                    <span>
                      {opportunity.participationType} ({opportunity.teamSize})
                    </span>
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                  <span>Fee: {opportunity.fee}</span>
                  <span aria-hidden="true">·</span>
                  <span>{opportunity.sourcePlatform}</span>
                  {opportunity.prizePool && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="text-neutral-950 dark:text-white font-semibold font-mono tabular-nums">
                        Prize: {opportunity.prizePool}
                      </span>
                    </>
                  )}
                </div>
              </>
            )}

            {(opportunity.type === 'event' ||
              opportunity.type === 'internship' ||
              opportunity.type === 'interview') && (
              <>
                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 shrink-0 text-neutral-400" aria-hidden="true" />
                    <span>
                      {opportunity.mode} · {opportunity.location || opportunity.region}
                    </span>
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="font-medium text-neutral-900 dark:text-neutral-100">
                    {opportunity.fee}
                  </span>
                  {opportunity.duration && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">{opportunity.duration}</span>
                    </>
                  )}
                </div>
                <div className="truncate text-neutral-500 dark:text-neutral-400">
                  Eligibility:{' '}
                  <span className="text-neutral-800 dark:text-neutral-200">
                    {opportunity.eligibility}
                  </span>
                </div>
              </>
            )}

            {/* Deadline + Verification footer line */}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px]">
              <span
                className={`inline-flex items-center gap-1 font-mono tabular-nums ${
                  isExpired
                    ? 'text-red-600 dark:text-red-400 font-semibold'
                    : isUrgent
                      ? 'text-amber-700 dark:text-amber-400 font-semibold'
                      : 'text-neutral-600 dark:text-neutral-400'
                }`}
              >
                <Clock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>{opportunity.deadline ? `Deadline: ${deadlineLabel}` : deadlineLabel}</span>
              </span>

              <span className="inline-flex items-center gap-1 text-neutral-500 dark:text-neutral-500 font-mono tabular-nums">
                {opportunity.linkStatus === 'broken' ? (
                  <>
                    <AlertTriangle className="w-3.5 h-3.5 text-red-500" aria-hidden="true" />
                    <span className="text-red-600 dark:text-red-400">Link flagged</span>
                  </>
                ) : (
                  <>
                    <ShieldCheck className="w-3.5 h-3.5 text-neutral-400" aria-hidden="true" />
                    <span>Checked {lastVerifiedStr}</span>
                  </>
                )}
              </span>
            </div>
          </div>
        </div>

        {/* Action Footer */}
        <div className="flex items-center justify-between gap-2 mt-4 pt-3.5 border-t border-neutral-100 dark:border-neutral-800/80">
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => onToggleBookmark(opportunity)}
              aria-label={
                isBookmarked
                  ? `Remove bookmark for ${opportunity.title}`
                  : `Bookmark ${opportunity.title}`
              }
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-900 dark:focus-visible:ring-neutral-200 ${
                isBookmarked
                  ? 'bg-neutral-900 text-white dark:bg-neutral-100 dark:text-neutral-950'
                  : 'text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800'
              }`}
            >
              {isBookmarked ? (
                <BookmarkCheck className="w-3.5 h-3.5" aria-hidden="true" />
              ) : (
                <Bookmark className="w-3.5 h-3.5" aria-hidden="true" />
              )}
              <span>
                {isBookmarked ? (trackingStatus === 'applied' ? 'Applied' : 'Saved') : 'Save'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => onAddToCalendar(opportunity)}
              aria-label={`Add ${opportunity.title} deadline to calendar`}
              title="Download .ics calendar reminder"
              className="inline-flex items-center justify-center p-1.5 rounded-lg text-neutral-500 dark:text-neutral-400 hover:text-neutral-950 dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-900 dark:focus-visible:ring-neutral-200"
            >
              <CalendarPlus className="w-4 h-4" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={() => onViewDetails(opportunity)}
              className="px-2.5 py-1.5 rounded-lg text-xs font-medium text-neutral-600 dark:text-neutral-300 hover:text-neutral-950 dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-900 dark:focus-visible:ring-neutral-200"
            >
              Details
            </button>
          </div>

          <a
            href={safeHref}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => onExternalClick(opportunity)}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-neutral-950 hover:bg-neutral-800 text-white dark:bg-white dark:text-neutral-950 dark:hover:bg-neutral-200 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-900 dark:focus-visible:ring-neutral-200"
          >
            <span>{opportunity.type === 'certification' ? 'Enroll' : 'Register'}</span>
            <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
          </a>
        </div>
      </div>
    </article>
  );
}
