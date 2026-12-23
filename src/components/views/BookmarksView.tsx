import { useState } from 'react';
import {
  Bookmark,
  CalendarPlus,
  ExternalLink,
  Trash2,
  Clock,
  CheckCircle2,
} from 'lucide-react';
import type {
  BookmarkRecord,
  Opportunity,
  TrackingStatus,
} from '../../types/opportunity.ts';
import {
  formatDeadlineRelative,
  sanitizeExternalUrl,
} from '../../utils/opportunityLogic.ts';
import { TopRatedResourcesSection } from '../TopRatedResourcesSection.tsx';

interface BookmarksViewProps {
  bookmarks: BookmarkRecord[];
  opportunities: Opportunity[];
  isSignedIn: boolean;
  onSignIn: () => void;
  onUpdateStatus: (oppId: number, status: TrackingStatus, notes?: string) => void;
  onRemoveBookmark: (oppId: number) => void;
  onViewDetails: (opp: Opportunity) => void;
  onAddToCalendar: (opp: Opportunity) => void;
  onExplore: () => void;
}

const STATUS_TABS: Array<{ key: 'all' | TrackingStatus; label: string }> = [
  { key: 'all', label: 'All Saved' },
  { key: 'saved', label: 'Saved' },
  { key: 'in_progress', label: 'In Progress' },
  { key: 'applied', label: 'Applied' },
  { key: 'completed', label: 'Completed' },
];

export function BookmarksView({
  bookmarks,
  opportunities,
  isSignedIn,
  onSignIn,
  onUpdateStatus,
  onRemoveBookmark,
  onViewDetails,
  onAddToCalendar,
  onExplore,
}: BookmarksViewProps) {
  const [statusFilter, setStatusFilter] = useState<'all' | TrackingStatus>('all');
  const [editingNoteId, setEditingNoteId] = useState<number | null>(null);
  const [noteDraft, setNoteDraft] = useState('');

  const oppById = new Map(opportunities.map((o) => [o.id, o]));
  const enriched = bookmarks
    .map((b) => ({
      ...b,
      opportunity: b.opportunity || oppById.get(b.opportunityId),
    }))
    .filter((b): b is BookmarkRecord & { opportunity: Opportunity } => Boolean(b.opportunity));

  const visible =
    statusFilter === 'all'
      ? enriched
      : enriched.filter((b) => b.trackingStatus === statusFilter);

  const counts = {
    all: enriched.length,
    saved: enriched.filter((b) => b.trackingStatus === 'saved').length,
    in_progress: enriched.filter((b) => b.trackingStatus === 'in_progress').length,
    applied: enriched.filter((b) => b.trackingStatus === 'applied').length,
    completed: enriched.filter((b) => b.trackingStatus === 'completed').length,
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-zinc-950 dark:text-zinc-50 tracking-tight">
            My Bookmarks &amp; Opportunity Tracker
          </h1>
          <p className="text-sm text-zinc-600 dark:text-zinc-400 mt-1">
            Track saved certifications, hackathon registrations, application statuses, and calendar reminders.
          </p>
        </div>

        {!isSignedIn && (
          <button
            type="button"
            onClick={onSignIn}
            className="px-4 py-2 rounded-lg bg-indigo-700 hover:bg-indigo-800 text-white text-xs font-semibold transition-colors whitespace-nowrap self-start sm:self-auto"
          >
            Sign in with Google to Sync
          </button>
        )}
      </div>

      {!isSignedIn && (
        <div className="px-4 py-3 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-xs text-zinc-600 dark:text-zinc-400">
          Bookmarks are currently saved locally in this browser. Sign in with your Google account to sync your opportunity history across devices in PostgreSQL.
        </div>
      )}

      {/* Segmented Status Filter */}
      <div className="flex flex-wrap items-center gap-1.5 p-1 bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl w-fit">
        {STATUS_TABS.map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setStatusFilter(tab.key)}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
              statusFilter === tab.key
                ? 'bg-white dark:bg-zinc-800 text-zinc-950 dark:text-zinc-50 shadow-xs'
                : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100'
            }`}
          >
            {tab.label}{' '}
            <span className="font-mono tabular-nums opacity-75">({counts[tab.key]})</span>
          </button>
        ))}
      </div>

      {visible.length === 0 ? (
        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-12 text-center space-y-3">
          <Bookmark className="w-8 h-8 text-zinc-400 mx-auto" aria-hidden="true" />
          <h2 className="font-display text-lg font-semibold text-zinc-900 dark:text-zinc-100">
            {enriched.length === 0
              ? 'No saved opportunities yet'
              : `No opportunities marked "${statusFilter.replace('_', ' ')}"`}
          </h2>
          <p className="text-sm text-zinc-500 dark:text-zinc-400 max-w-md mx-auto">
            Bookmark free certifications, upcoming hackathons, or workshops to monitor registration deadlines and export reminders to your calendar.
          </p>
          <button
            type="button"
            onClick={onExplore}
            className="mt-2 px-4 py-2 rounded-lg bg-indigo-700 hover:bg-indigo-800 text-white text-xs font-semibold transition-colors"
          >
            Explore Opportunities
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {visible.map((record) => {
            const opp = record.opportunity;
            const isEditing = editingNoteId === opp.id;
            return (
              <div
                key={opp.id}
                className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
              >
                <div className="space-y-1.5 min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400">
                    <span className="capitalize font-medium text-indigo-700 dark:text-indigo-400">
                      {opp.type}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{opp.provider}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums inline-flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                      {formatDeadlineRelative(opp.deadline)}
                    </span>
                  </div>

                  <h3 className="font-display text-base font-semibold text-zinc-950 dark:text-zinc-50">
                    <button
                      type="button"
                      onClick={() => onViewDetails(opp)}
                      className="hover:text-indigo-700 dark:hover:text-indigo-400 text-left"
                    >
                      {opp.title}
                    </button>
                  </h3>

                  {isEditing ? (
                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 pt-1">
                      <input
                        type="text"
                        value={noteDraft}
                        onChange={(e) => setNoteDraft(e.target.value)}
                        placeholder="Add team name, submission link, or reminder note..."
                        className="flex-1 px-3 py-1.5 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-xs text-zinc-900 dark:text-zinc-100"
                      />
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            onUpdateStatus(opp.id, record.trackingStatus, noteDraft);
                            setEditingNoteId(null);
                          }}
                          className="px-3 py-1.5 rounded-lg bg-indigo-700 text-white text-xs font-medium"
                        >
                          Save Note
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingNoteId(null)}
                          className="px-2.5 py-1.5 rounded-lg text-xs text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400">
                      <span>{record.notes ? `Note: ${record.notes}` : 'No personal note yet'}</span>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingNoteId(opp.id);
                          setNoteDraft(record.notes || '');
                        }}
                        className="text-indigo-700 dark:text-indigo-400 font-medium hover:underline"
                      >
                        {record.notes ? 'Edit note' : 'Add note'}
                      </button>
                    </div>
                  )}
                </div>

                {/* Tracking controls */}
                <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                  <label htmlFor={`track-${opp.id}`} className="sr-only">
                    Registration status for {opp.title}
                  </label>
                  <select
                    id={`track-${opp.id}`}
                    value={record.trackingStatus}
                    onChange={(e) =>
                      onUpdateStatus(opp.id, e.target.value as TrackingStatus, record.notes)
                    }
                    className="px-3 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-xs font-medium text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-indigo-600"
                  >
                    <option value="saved">Saved</option>
                    <option value="in_progress">In Progress</option>
                    <option value="applied">Applied</option>
                    <option value="completed">Completed</option>
                  </select>

                  <button
                    type="button"
                    onClick={() => onAddToCalendar(opp)}
                    aria-label={`Add ${opp.title} to calendar`}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 text-xs font-medium text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 whitespace-nowrap"
                  >
                    <CalendarPlus className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Calendar (.ics)</span>
                  </button>

                  <a
                    href={sanitizeExternalUrl(opp.registrationUrl)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-indigo-700 hover:bg-indigo-800 text-white text-xs font-semibold whitespace-nowrap"
                  >
                    <span>Open</span>
                    <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                  </a>

                  <button
                    type="button"
                    onClick={() => onRemoveBookmark(opp.id)}
                    aria-label={`Remove ${opp.title} from bookmarks`}
                    className="p-1.5 rounded-lg text-zinc-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors"
                  >
                    <Trash2 className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            );
          })}

          {/* Personal History Summary */}
          <div className="pt-4 border-t border-zinc-200 dark:border-zinc-800 flex flex-wrap items-center gap-4 text-xs text-zinc-500 dark:text-zinc-400">
            <span className="inline-flex items-center gap-1.5 font-medium text-zinc-800 dark:text-zinc-200">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
              Personal Opportunity History:
            </span>
            <span className="font-mono tabular-nums">{counts.applied} Applied</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">{counts.completed} Completed</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">{counts.in_progress} In Progress</span>
          </div>
        </div>
      )}

      <TopRatedResourcesSection featureKey="bookmarks" />
    </div>
  );
}
