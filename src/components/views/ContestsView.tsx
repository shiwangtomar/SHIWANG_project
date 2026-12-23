import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Bell,
  BellOff,
  BellRing,
  CalendarPlus,
  Clock,
  ExternalLink,
  Loader2,
  RefreshCw,
  Trophy,
} from 'lucide-react';
import {
  fetchCodingContests,
  syncCodingContestsLive,
  toggleCodingContestAlert,
  type ContestsPayload,
} from '../../lib/api.ts';
import type { CodingContestItem } from '../../types/opportunity.ts';
import {
  buildContestAlertIcs,
  formatContestCountdown,
} from '../../utils/careerToolsLogic.ts';
import { sanitizeExternalUrl } from '../../utils/opportunityLogic.ts';
import { FeaturePhotoSlider } from '../FeaturePhotoSlider.tsx';
import { FEATURE_PHOTO_ALBUMS } from '../../utils/featureSlidesData.ts';
import { TopRatedResourcesSection } from '../TopRatedResourcesSection.tsx';

interface ContestsViewProps {
  onShowToast: (msg: string) => void;
  onRefreshNotifications: () => void;
}

const PLATFORMS = ['Codeforces', 'LeetCode', 'CodeChef'] as const;
type PlatformName = (typeof PLATFORMS)[number];

export function ContestsView({ onShowToast, onRefreshNotifications }: ContestsViewProps) {
  const [data, setData] = useState<ContestsPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [platformFilter, setPlatformFilter] = useState<'All' | PlatformName>('All');
  const [togglingKey, setTogglingKey] = useState<string | null>(null);

  const loadContests = useCallback(async () => {
    try {
      const payload = await fetchCodingContests();
      setData(payload);
    } catch (err) {
      onShowToast(err instanceof Error ? err.message : 'Unable to load coding contests.');
    } finally {
      setLoading(false);
    }
  }, [onShowToast]);

  useEffect(() => {
    void loadContests();
  }, [loadContests]);

  const handleSyncNow = async () => {
    setSyncing(true);
    try {
      const payload = await syncCodingContestsLive();
      setData(payload);
      const sources = payload.syncSummary?.liveSources?.join(', ') || 'Official Schedules';
      onShowToast(
        `Synced ${payload.contests.length} contests across Codeforces, LeetCode & CodeChef (${sources}).`
      );
      onRefreshNotifications();
    } catch (err) {
      onShowToast(err instanceof Error ? err.message : 'Failed to sync coding contests.');
    } finally {
      setSyncing(false);
    }
  };

  const handleTogglePlatformAlert = async (platform: PlatformName) => {
    const key = `platform:${platform}`;
    setTogglingKey(key);
    try {
      const res = await toggleCodingContestAlert({
        platform,
        contestExternalId: 'ALL',
        contestName: `All Upcoming ${platform} Contests`,
        remindMinutesBefore: 30,
      });
      setData((prev) =>
        prev
          ? {
              ...prev,
              alerts: res.alerts,
              subscribedPlatforms: res.subscribedPlatforms,
              subscribedContestIds: res.subscribedContestIds,
            }
          : prev
      );
      onShowToast(
        res.enabled
          ? `${platform} contest alerts enabled! Check your bell notifications.`
          : `${platform} automatic alerts turned off.`
      );
      onRefreshNotifications();
    } catch (err) {
      onShowToast(err instanceof Error ? err.message : 'Unable to update alert.');
    } finally {
      setTogglingKey(null);
    }
  };

  const handleToggleSingleAlert = async (contest: CodingContestItem) => {
    const key = `contest:${contest.externalId}`;
    setTogglingKey(key);
    try {
      const res = await toggleCodingContestAlert({
        platform: contest.platform,
        contestExternalId: contest.externalId,
        contestName: contest.name,
        remindMinutesBefore: 30,
      });
      setData((prev) =>
        prev
          ? {
              ...prev,
              alerts: res.alerts,
              subscribedPlatforms: res.subscribedPlatforms,
              subscribedContestIds: res.subscribedContestIds,
            }
          : prev
      );
      onShowToast(
        res.enabled
          ? `Alert saved for ${contest.name} (30 min before start).`
          : `Removed reminder for ${contest.name}.`
      );
      onRefreshNotifications();
    } catch (err) {
      onShowToast(err instanceof Error ? err.message : 'Unable to save contest reminder.');
    } finally {
      setTogglingKey(null);
    }
  };

  const handleDownloadIcs = (contest: CodingContestItem) => {
    const ics = buildContestAlertIcs({
      name: contest.name,
      platform: contest.platform,
      startTime: contest.startTime,
      endTime: contest.endTime,
      url: contest.url,
      remindMinutesBefore: 30,
    });
    const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${contest.externalId}-reminder.ics`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    onShowToast(`Calendar reminder (.ics with 30-min alarm) downloaded for ${contest.name}.`);
  };

  const subscribedPlatforms = useMemo(
    () => new Set(data?.subscribedPlatforms || []),
    [data?.subscribedPlatforms]
  );
  const subscribedContestIds = useMemo(
    () => new Set(data?.subscribedContestIds || []),
    [data?.subscribedContestIds]
  );

  const visibleContests = useMemo(() => {
    const list = data?.contests || [];
    if (platformFilter === 'All') return list;
    return list.filter((c) => c.platform === platformFilter);
  }, [data?.contests, platformFilter]);

  return (
    <div className="space-y-7">
      {/* Architectural Monochrome Hero */}
      <section className="rounded-2xl bg-white dark:bg-[#111113] border border-neutral-200/90 dark:border-neutral-800 p-6 sm:p-8">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-2 text-[11px] font-mono uppercase tracking-[0.15em] text-neutral-500 dark:text-neutral-400">
              <BellRing className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Live Contest Radar · Codeforces, LeetCode &amp; CodeChef</span>
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-neutral-950 dark:text-white">
              Coding Contest Alerts
            </h1>
            <p className="text-sm text-neutral-600 dark:text-neutral-400 leading-relaxed">
              Never miss a rated round. Subscribe to instant platform alerts for Codeforces, LeetCode,
              and CodeChef, toggle per-contest reminders, or export 30-minute calendar alarms (.ics).
            </p>
          </div>

          <button
            type="button"
            disabled={syncing}
            onClick={handleSyncNow}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-neutral-950 hover:bg-neutral-800 text-white dark:bg-white dark:text-neutral-950 dark:hover:bg-neutral-200 disabled:opacity-60 text-xs font-semibold whitespace-nowrap self-start lg:self-end transition-colors"
          >
            {syncing ? (
              <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
            ) : (
              <RefreshCw className="w-4 h-4" aria-hidden="true" />
            )}
            <span>{syncing ? 'Syncing Contests...' : 'Sync Live Contests'}</span>
          </button>
        </div>
      </section>

      {/* Slideable Feature Photo Gallery */}
      <FeaturePhotoSlider
        slides={FEATURE_PHOTO_ALBUMS.contests}
        variant="gallery"
        heading="Competitive Programming & Contest Alerts Slides"
      />

      {/* One-Click Platform Alert Subscription Cards */}
      <section aria-label="Platform-wide contest alerts" className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {PLATFORMS.map((platform) => {
          const isSubscribed = subscribedPlatforms.has(platform);
          const count = (data?.contests || []).filter((c) => c.platform === platform).length;
          const busy = togglingKey === `platform:${platform}`;
          return (
            <div
              key={platform}
              className="bg-white dark:bg-[#111113] border border-neutral-200/90 dark:border-neutral-800 rounded-2xl p-4 flex items-center justify-between gap-3"
            >
              <div>
                <div className="text-[11px] font-mono uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
                  {platform}
                </div>
                <div className="font-display text-base font-bold text-neutral-950 dark:text-white mt-0.5">
                  {count} Upcoming {count === 1 ? 'Contest' : 'Contests'}
                </div>
                <div className="text-[11px] text-neutral-500 dark:text-neutral-400">
                  {isSubscribed ? 'Auto-alerts active (30m before)' : 'Click to receive alerts'}
                </div>
              </div>
              <button
                type="button"
                disabled={busy}
                onClick={() => handleTogglePlatformAlert(platform)}
                aria-pressed={isSubscribed}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border text-xs font-semibold transition-colors whitespace-nowrap ${
                  isSubscribed
                    ? 'bg-neutral-950 text-white border-neutral-950 dark:bg-white dark:text-neutral-950 dark:border-white'
                    : 'bg-neutral-50 dark:bg-neutral-950 border-neutral-200 dark:border-neutral-800 text-neutral-800 dark:text-neutral-200 hover:border-neutral-400'
                }`}
              >
                {busy ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                ) : isSubscribed ? (
                  <BellRing className="w-3.5 h-3.5" aria-hidden="true" />
                ) : (
                  <Bell className="w-3.5 h-3.5" aria-hidden="true" />
                )}
                <span>{isSubscribed ? 'Alerts On' : 'Enable Alerts'}</span>
              </button>
            </div>
          );
        })}
      </section>

      {/* Platform Filter Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {(['All', ...PLATFORMS] as const).map((plat) => (
            <button
              key={plat}
              type="button"
              onClick={() => setPlatformFilter(plat)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                platformFilter === plat
                  ? 'bg-neutral-950 text-white dark:bg-white dark:text-neutral-950'
                  : 'bg-white dark:bg-[#111113] border border-neutral-200 dark:border-neutral-800 text-neutral-700 dark:text-neutral-300 hover:border-neutral-400'
              }`}
            >
              {plat}
            </button>
          ))}
        </div>
        <span className="font-mono tabular-nums text-xs text-neutral-500 dark:text-neutral-400">
          {visibleContests.length} contests listed
        </span>
      </div>

      {/* Upcoming Contests List */}
      {loading ? (
        <div className="p-10 text-center text-sm text-neutral-500">Loading live contests...</div>
      ) : visibleContests.length === 0 ? (
        <div className="bg-white dark:bg-[#111113] border border-neutral-200 dark:border-neutral-800 rounded-2xl p-10 text-center space-y-3">
          <Trophy className="w-8 h-8 text-neutral-400 mx-auto" aria-hidden="true" />
          <p className="text-sm text-neutral-600 dark:text-neutral-300">
            No upcoming contests found for {platformFilter}. Click &ldquo;Sync Live Contests&rdquo; to refresh.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {visibleContests.map((contest) => {
            const isAlertOn =
              subscribedPlatforms.has(contest.platform) ||
              subscribedContestIds.has(contest.externalId);
            const isSingleSaved = subscribedContestIds.has(contest.externalId);
            const busy = togglingKey === `contest:${contest.externalId}`;
            const startLabel = new Date(contest.startTime).toLocaleString('en-IN', {
              weekday: 'short',
              day: 'numeric',
              month: 'short',
              hour: '2-digit',
              minute: '2-digit',
            });

            return (
              <article
                key={contest.externalId}
                className="bg-white dark:bg-[#111113] border border-neutral-200/90 dark:border-neutral-800 rounded-2xl p-5 hover:border-neutral-400 dark:hover:border-neutral-600 transition-colors flex flex-col justify-between gap-4"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    <span className="font-mono uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
                      {contest.platform}
                    </span>
                    <span className="font-mono tabular-nums font-semibold text-neutral-900 dark:text-neutral-100">
                      {formatContestCountdown(contest.startTime, contest.endTime).label}
                    </span>
                  </div>

                  <h2 className="font-display text-base font-bold text-neutral-950 dark:text-white leading-snug">
                    {contest.name}
                  </h2>

                  <div className="flex flex-wrap items-center gap-3 text-xs text-neutral-500 dark:text-neutral-400">
                    <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                      <Clock className="w-3.5 h-3.5 text-neutral-400" aria-hidden="true" />
                      {startLabel} IST
                    </span>
                    <span className="text-neutral-300 dark:text-neutral-700">·</span>
                    <span className="font-mono tabular-nums">{contest.durationMinutes} mins</span>
                  </div>
                </div>

                <div className="pt-3 border-t border-neutral-100 dark:border-neutral-800 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleToggleSingleAlert(contest)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold transition-colors whitespace-nowrap ${
                        isSingleSaved
                          ? 'bg-neutral-950 border-neutral-950 text-white dark:bg-white dark:border-white dark:text-neutral-950'
                          : isAlertOn
                            ? 'bg-neutral-100 border-neutral-300 text-neutral-900 dark:bg-neutral-900 dark:border-neutral-700 dark:text-neutral-100'
                            : 'bg-white dark:bg-neutral-950 border-neutral-200 dark:border-neutral-800 text-neutral-700 dark:text-neutral-300 hover:border-neutral-400'
                      }`}
                    >
                      {busy ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                      ) : isSingleSaved ? (
                        <BellOff className="w-3.5 h-3.5" aria-hidden="true" />
                      ) : (
                        <Bell className="w-3.5 h-3.5" aria-hidden="true" />
                      )}
                      <span>
                        {isSingleSaved
                          ? 'Reminder Saved'
                          : isAlertOn
                            ? 'Platform Alert On'
                            : 'Alert Me'}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDownloadIcs(contest)}
                      aria-label={`Download calendar reminder for ${contest.name}`}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-neutral-200 dark:border-neutral-800 text-xs font-medium text-neutral-600 dark:text-neutral-300 hover:border-neutral-400 whitespace-nowrap"
                    >
                      <CalendarPlus className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>.ics</span>
                    </button>
                  </div>

                  <a
                    href={sanitizeExternalUrl(contest.url)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-semibold text-neutral-950 dark:text-white hover:underline underline-offset-4 whitespace-nowrap"
                  >
                    <span>Open Contest</span>
                    <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                  </a>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <TopRatedResourcesSection featureKey="contests" onShowToast={onShowToast} />
    </div>
  );
}
