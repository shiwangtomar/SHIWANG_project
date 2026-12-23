import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  CheckCircle2,
  ExternalLink,
  Loader2,
  Lock,
  LogOut,
  MessageSquare,
  Plus,
  RefreshCw,
  Send,
  Unlock,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import type {
  HackathonTeam,
  Opportunity,
  StudentProfile,
  TeamChatMessage,
} from '../../types/opportunity.ts';
import { canJoinTeam, HACKATHON_ROLES } from '../../utils/communityLogic.ts';
import { sanitizeExternalUrl } from '../../utils/opportunityLogic.ts';
import {
  createTeam,
  fetchTeamMessages,
  fetchTeams,
  joinTeam,
  leaveTeam,
  sendTeamMessage,
  updateTeamStatus,
} from '../../lib/api.ts';
import { FeaturePhotoSlider } from '../FeaturePhotoSlider.tsx';
import { FEATURE_PHOTO_ALBUMS } from '../../utils/featureSlidesData.ts';
import { TopRatedResourcesSection } from '../TopRatedResourcesSection.tsx';

interface TeamsViewProps {
  opportunities: Opportunity[];
  profile: StudentProfile;
  searchQuery: string;
  onShowToast: (message: string) => void;
}

export function TeamsView({
  opportunities,
  profile,
  searchQuery,
  onShowToast,
}: TeamsViewProps) {
  const [teams, setTeams] = useState<HackathonTeam[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [filterTab, setFilterTab] = useState<'all' | 'recruiting' | 'mine'>('all');
  const [localSearch, setLocalSearch] = useState('');

  // Create Team Modal state
  const [createOpen, setCreateOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);
  const [teamName, setTeamName] = useState('');
  const [selectedHackathonOption, setSelectedHackathonOption] = useState('custom');
  const [customHackathonName, setCustomHackathonName] = useState('');
  const [description, setDescription] = useState('');
  const [maxMembers, setMaxMembers] = useState(4);
  const [leaderRole, setLeaderRole] = useState<string>(HACKATHON_ROLES[0]);
  const [neededRoles, setNeededRoles] = useState<string[]>([
    'Frontend / UI Engineer',
    'Backend / Cloud Engineer',
  ]);
  const [techStackInput, setTechStackInput] = useState('React, TypeScript, Node.js, PostgreSQL');

  // Join Team Modal state
  const [joiningTeam, setJoiningTeam] = useState<HackathonTeam | null>(null);
  const [joinRole, setJoinRole] = useState<string>(HACKATHON_ROLES[0]);
  const [joinIntro, setJoinIntro] = useState('');
  const [joinSubmitting, setJoinSubmitting] = useState(false);

  // Active Team Chat Drawer/Modal state
  const [activeTeamId, setActiveTeamId] = useState<number | null>(null);
  const [messages, setMessages] = useState<TeamChatMessage[]>([]);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);
  const [messageInput, setMessageInput] = useState('');
  const [sendingMessage, setSendingMessage] = useState(false);

  const upcomingHackathons = useMemo(
    () =>
      opportunities.filter(
        (o) => o.type === 'hackathon' && o.status !== 'expired' && o.status !== 'closed'
      ),
    [opportunities]
  );

  const loadTeams = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const { teams: rows } = await fetchTeams();
      setTeams(rows);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load hackathon teams.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadTeams();
  }, [loadTeams]);

  const activeTeam = useMemo(
    () => teams.find((t) => t.id === activeTeamId) || null,
    [teams, activeTeamId]
  );

  const loadMessagesForTeam = useCallback(async (teamId: number, silent = false) => {
    if (!silent) setLoadingMessages(true);
    setChatError(null);
    try {
      const { messages: rows } = await fetchTeamMessages(teamId);
      setMessages(rows);
    } catch (err) {
      setChatError(err instanceof Error ? err.message : 'Unable to load team messages.');
    } finally {
      if (!silent) setLoadingMessages(false);
    }
  }, []);

  // Load & poll team chat every 5s while team workspace is open
  useEffect(() => {
    if (!activeTeamId || !activeTeam?.isMember) return;
    void loadMessagesForTeam(activeTeamId, false);
    const interval = window.setInterval(() => {
      void loadMessagesForTeam(activeTeamId, true);
    }, 5000);
    return () => window.clearInterval(interval);
  }, [activeTeamId, activeTeam?.isMember, loadMessagesForTeam]);

  const combinedSearch = (localSearch || searchQuery).trim().toLowerCase();

  const filteredTeams = useMemo(() => {
    return teams.filter((team) => {
      if (filterTab === 'recruiting' && team.status !== 'recruiting') return false;
      if (filterTab === 'mine' && !team.isMember) return false;
      if (combinedSearch) {
        const hay = [
          team.name,
          team.hackathonName,
          team.description,
          ...team.neededRoles,
          ...team.techStack,
          ...team.members.map((m) => `${m.displayName} ${m.college || ''} ${m.memberRole}`),
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(combinedSearch)) return false;
      }
      return true;
    });
  }, [teams, filterTab, combinedSearch]);

  const openRecruitingCount = teams.filter((t) => t.status === 'recruiting').length;
  const myTeamsCount = teams.filter((t) => t.isMember).length;

  const toggleNeededRole = (role: string) => {
    setNeededRoles((prev) =>
      prev.includes(role) ? prev.filter((r) => r !== role) : [...prev, role]
    );
  };

  const handleCreateSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setCreateError(null);

    let targetHackathonName = customHackathonName.trim();
    let opportunityId: number | null = null;
    if (selectedHackathonOption !== 'custom') {
      const found = upcomingHackathons.find((h) => String(h.id) === selectedHackathonOption);
      if (found) {
        targetHackathonName = found.title;
        opportunityId = found.id;
      }
    }

    if (teamName.trim().length < 2) {
      setCreateError('Please enter a team name (at least 2 characters).');
      return;
    }
    if (targetHackathonName.length < 2) {
      setCreateError('Please select a hackathon or type your hackathon name.');
      return;
    }
    if (description.trim().length < 10) {
      setCreateError('Please add a brief project pitch or idea (at least 10 characters).');
      return;
    }

    setCreating(true);
    try {
      const techStack = techStackInput
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      const { team } = await createTeam({
        name: teamName.trim(),
        hackathonName: targetHackathonName,
        opportunityId,
        description: description.trim(),
        neededRoles,
        techStack,
        maxMembers,
        memberRole: leaderRole,
      });
      setTeams((prev) => [team, ...prev]);
      setCreateOpen(false);
      setTeamName('');
      setCustomHackathonName('');
      setDescription('');
      setActiveTeamId(team.id);
      onShowToast(`Team "${team.name}" created! Team chat is open.`);
    } catch (err) {
      setCreateError(err instanceof Error ? err.message : 'Unable to create team.');
    } finally {
      setCreating(false);
    }
  };

  const handleConfirmJoin = async (e: FormEvent) => {
    e.preventDefault();
    if (!joiningTeam) return;
    setJoinSubmitting(true);
    try {
      const { team } = await joinTeam(joiningTeam.id, joinRole, joinIntro.trim());
      setTeams((prev) => prev.map((t) => (t.id === team.id ? team : t)));
      setJoiningTeam(null);
      setJoinIntro('');
      setActiveTeamId(team.id);
      onShowToast(`You joined "${team.name}" as ${joinRole}.`);
    } catch (err) {
      onShowToast(err instanceof Error ? err.message : 'Unable to join team.');
    } finally {
      setJoinSubmitting(false);
    }
  };

  const handleLeaveTeam = async (team: HackathonTeam) => {
    try {
      const res = await leaveTeam(team.id);
      if (res.deleted) {
        setTeams((prev) => prev.filter((t) => t.id !== team.id));
        if (activeTeamId === team.id) setActiveTeamId(null);
        onShowToast(`Left and dissolved "${team.name}".`);
      } else if (res.team) {
        setTeams((prev) => prev.map((t) => (t.id === team.id ? res.team! : t)));
        if (activeTeamId === team.id) setActiveTeamId(null);
        onShowToast(`You left "${team.name}".`);
      }
    } catch (err) {
      onShowToast(err instanceof Error ? err.message : 'Unable to leave team.');
    }
  };

  const handleToggleRecruitment = async (team: HackathonTeam) => {
    const nextStatus = team.status === 'recruiting' ? 'closed' : 'recruiting';
    try {
      const { team: updated } = await updateTeamStatus(team.id, nextStatus);
      setTeams((prev) => prev.map((t) => (t.id === team.id ? updated : t)));
      onShowToast(
        nextStatus === 'recruiting'
          ? `Reopened recruitment for "${team.name}".`
          : `Closed recruitment for "${team.name}".`
      );
    } catch (err) {
      onShowToast(err instanceof Error ? err.message : 'Unable to update team status.');
    }
  };

  const handleSendMessage = async (e: FormEvent) => {
    e.preventDefault();
    if (!activeTeam || !messageInput.trim()) return;
    setSendingMessage(true);
    setChatError(null);
    try {
      const { message } = await sendTeamMessage(activeTeam.id, messageInput.trim());
      setMessages((prev) => [...prev, message]);
      setTeams((prev) =>
        prev.map((t) =>
          t.id === activeTeam.id ? { ...t, messageCount: t.messageCount + 1 } : t
        )
      );
      setMessageInput('');
    } catch (err) {
      setChatError(err instanceof Error ? err.message : 'Unable to send message.');
    } finally {
      setSendingMessage(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Architectural Monochrome Hero */}
      <section className="rounded-2xl bg-white dark:bg-[#111113] border border-neutral-200/90 dark:border-neutral-800 p-6 sm:p-8">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5">
          <div className="space-y-2 max-w-2xl">
            <p className="text-[11px] font-mono uppercase tracking-[0.14em] text-neutral-500 dark:text-neutral-400">
              Hackathon Collaboration Hub · Form Teams &amp; Interact Live
            </p>
            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-neutral-950 dark:text-white">
              Hackathon Teams &amp; Teammate Rooms
            </h1>
            <p className="text-sm text-neutral-600 dark:text-neutral-400 leading-relaxed">
              Form a squad for Smart India Hackathon, Devfolio, Unstop, or MLH, recruit CSE
              builders by role, and coordinate directly inside your private team chat room.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-4 shrink-0">
            <div className="flex items-center gap-5 text-xs font-mono tabular-nums bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl px-4 py-2.5">
              <div>
                <div className="text-neutral-500 dark:text-neutral-400">Recruiting</div>
                <div className="text-lg font-bold text-neutral-950 dark:text-white">{openRecruitingCount}</div>
              </div>
              <div className="h-7 w-px bg-neutral-200 dark:bg-neutral-800" aria-hidden="true" />
              <div>
                <div className="text-neutral-500 dark:text-neutral-400">My Teams</div>
                <div className="text-lg font-bold text-neutral-950 dark:text-white">{myTeamsCount}</div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                setCreateError(null);
                setCreateOpen(true);
              }}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-neutral-950 hover:bg-neutral-800 dark:bg-white dark:text-neutral-950 dark:hover:bg-neutral-200 text-white text-sm font-semibold transition-colors whitespace-nowrap"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>Create Team</span>
            </button>
          </div>
        </div>
      </section>

      {/* Slideable Feature Photo Gallery */}
      <FeaturePhotoSlider
        slides={FEATURE_PHOTO_ALBUMS.teams}
        variant="gallery"
        heading="Hackathon Squads & Team Chat Slides"
      />

      {/* Filter & Search Bar */}
      <section className="bg-white dark:bg-[#111113] border border-neutral-200/90 dark:border-neutral-800 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {(
            [
              { id: 'all', label: `All Teams (${teams.length})` },
              { id: 'recruiting', label: `Recruiting Open (${openRecruitingCount})` },
              { id: 'mine', label: `My Teams (${myTeamsCount})` },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilterTab(tab.id)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                filterTab === tab.id
                  ? 'bg-neutral-950 text-white dark:bg-white dark:text-neutral-950'
                  : 'bg-neutral-100 dark:bg-neutral-900 text-neutral-700 dark:text-neutral-300 hover:bg-neutral-200/70 dark:hover:bg-neutral-800'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <label htmlFor="teams-search-input" className="sr-only">
            Filter hackathon teams
          </label>
          <input
            id="teams-search-input"
            type="search"
            value={localSearch}
            onChange={(e) => setLocalSearch(e.target.value)}
            placeholder="Filter by hackathon, skill, or role..."
            className="flex-1 sm:w-64 px-3 py-1.5 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-950 text-xs text-neutral-900 dark:text-neutral-100 focus:outline-none focus:ring-2 focus:ring-neutral-900 dark:focus:ring-neutral-200"
          />
          <button
            type="button"
            onClick={() => void loadTeams()}
            aria-label="Refresh hackathon teams"
            className="p-2 rounded-lg border border-neutral-200 dark:border-neutral-800 text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800"
          >
            <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>
      </section>

      {error && (
        <div
          role="alert"
          className="p-4 rounded-xl bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 text-sm text-red-700 dark:text-red-300"
        >
          {error}
        </div>
      )}

      {/* Teams Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5" aria-busy="true">
          {[1, 2, 3, 4].map((n) => (
            <div
              key={n}
              className="h-64 rounded-2xl bg-slate-200/60 dark:bg-slate-900 animate-pulse"
            />
          ))}
        </div>
      ) : filteredTeams.length === 0 ? (
        <div className="p-10 text-center bg-white dark:bg-[#111113] border border-neutral-200/90 dark:border-neutral-800 rounded-2xl space-y-3">
          <Users className="w-8 h-8 mx-auto text-neutral-400" aria-hidden="true" />
          <p className="text-sm font-medium text-neutral-700 dark:text-neutral-300">
            No hackathon teams match your current filter.
          </p>
          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-neutral-950 hover:bg-neutral-800 dark:bg-white dark:text-neutral-950 text-white text-xs font-semibold"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Start a New Team</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {filteredTeams.map((team) => {
            const joinEligibility = canJoinTeam(team, profile.id);
            const spotsLeft = Math.max(0, team.maxMembers - team.members.length);

            return (
              <article
                key={team.id}
                className="flex flex-col justify-between overflow-hidden bg-white dark:bg-[#111113] border border-neutral-200/90 dark:border-neutral-800 rounded-2xl hover:border-neutral-400 dark:hover:border-neutral-600 hover:shadow-md transition-all"
              >
                <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                  <div className="space-y-3">
                    {/* Top Kicker Row (Zero-Pill) */}
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-mono text-[11px] uppercase tracking-wider text-neutral-500 dark:text-neutral-400 truncate">
                        {team.hackathonName}
                      </span>
                      <span
                        className={`font-mono tabular-nums font-semibold shrink-0 ${
                          team.status === 'recruiting'
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : 'text-slate-500 dark:text-slate-400'
                        }`}
                      >
                        {team.members.length}/{team.maxMembers} members ·{' '}
                        {team.status === 'recruiting'
                          ? `${spotsLeft} open`
                          : team.status === 'full'
                            ? 'Full'
                            : 'Closed'}
                      </span>
                    </div>

                    {/* Team Name & Idea */}
                    <div>
                      <h2 className="font-display text-lg font-bold text-slate-950 dark:text-white flex items-center gap-2">
                        <span>{team.name}</span>
                        {team.isMember && (
                          <span className="text-xs font-semibold text-indigo-700 dark:text-indigo-400">
                            · Joined
                          </span>
                        )}
                      </h2>
                      <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed mt-1">
                        {team.description}
                      </p>
                    </div>

                    {/* Needed Roles & Tech Stack */}
                    <div className="space-y-1.5 text-xs">
                      {team.neededRoles.length > 0 && (
                        <div>
                          <span className="font-semibold text-slate-800 dark:text-slate-200">
                            Looking for:{' '}
                          </span>
                          <span className="text-teal-700 dark:text-teal-300">
                            {team.neededRoles.join(' · ')}
                          </span>
                        </div>
                      )}
                      {team.techStack.length > 0 && (
                        <div>
                          <span className="font-semibold text-slate-800 dark:text-slate-200">
                            Stack:{' '}
                          </span>
                          <span className="font-mono text-slate-600 dark:text-slate-400">
                            {team.techStack.join(', ')}
                          </span>
                        </div>
                      )}
                    </div>

                    {/* Member Roster */}
                    <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-1.5">
                      <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                        Current Teammates
                      </div>
                      <ul className="space-y-1">
                        {team.members.map((member) => (
                          <li
                            key={member.id}
                            className="flex items-center justify-between gap-2 text-xs text-slate-700 dark:text-slate-300"
                          >
                            <span className="truncate">
                              <strong className="font-semibold text-slate-900 dark:text-slate-100">
                                {member.displayName}
                              </strong>
                              {member.isLeader && (
                                <span className="text-amber-700 dark:text-amber-400 font-semibold">
                                  {' '}
                                  (Lead)
                                </span>
                              )}
                              {member.college && (
                                <span className="text-slate-500 dark:text-slate-400">
                                  {' '}
                                  · {member.college}
                                </span>
                              )}
                            </span>
                            <span className="text-teal-700 dark:text-teal-400 font-medium shrink-0">
                              {member.memberRole}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  {/* Card Footer Actions */}
                  <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                      <MessageSquare className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" aria-hidden="true" />
                      {team.messageCount} {team.messageCount === 1 ? 'message' : 'messages'}
                    </span>

                    <div className="flex flex-wrap items-center gap-2">
                      {team.isMember ? (
                        <>
                          <button
                            type="button"
                            onClick={() => setActiveTeamId(team.id)}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-neutral-950 hover:bg-neutral-800 dark:bg-white dark:text-neutral-950 dark:hover:bg-neutral-200 text-white text-xs font-semibold whitespace-nowrap"
                          >
                            <MessageSquare className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Open Team Chat</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleLeaveTeam(team)}
                            className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-neutral-200 dark:border-neutral-800 text-xs font-semibold text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 whitespace-nowrap"
                          >
                            <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Leave</span>
                          </button>
                        </>
                      ) : joinEligibility.allowed ? (
                        <button
                          type="button"
                          onClick={() => {
                            setJoiningTeam(team);
                            setJoinRole(team.neededRoles[0] || HACKATHON_ROLES[0]);
                            setJoinIntro('');
                          }}
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-neutral-950 hover:bg-neutral-800 dark:bg-white dark:text-neutral-950 dark:hover:bg-neutral-200 text-white text-xs font-semibold whitespace-nowrap"
                        >
                          <UserPlus className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Join Team &amp; Chat</span>
                        </button>
                      ) : (
                        <span className="text-xs font-medium text-neutral-500 dark:text-neutral-400">
                          {joinEligibility.reason}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* CREATE TEAM MODAL */}
      {createOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-label="Create Hackathon Team"
          onClick={() => setCreateOpen(false)}
        >
          <div
            className="w-full max-w-xl max-h-[90vh] overflow-y-auto bg-white dark:bg-[#111113] border border-neutral-200 dark:border-neutral-800 rounded-2xl shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-6 space-y-5">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h2 className="font-display text-xl font-bold text-neutral-950 dark:text-white">
                    Form a Hackathon Team
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Recruit CSE teammates and unlock a dedicated team chat room.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setCreateOpen(false)}
                  aria-label="Close modal"
                  className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <X className="w-5 h-5" aria-hidden="true" />
                </button>
              </div>

              {createError && (
                <div
                  role="alert"
                  className="px-3.5 py-2.5 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-xs font-medium text-red-700 dark:text-red-300"
                >
                  {createError}
                </div>
              )}

              <form onSubmit={handleCreateSubmit} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="team-name-input"
                      className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                    >
                      Team Name
                    </label>
                    <input
                      id="team-name-input"
                      type="text"
                      required
                      value={teamName}
                      onChange={(e) => setTeamName(e.target.value)}
                      placeholder="e.g. ByteForge Squad"
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm text-slate-950 dark:text-slate-50"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="team-max-size"
                      className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                    >
                      Max Team Size
                    </label>
                    <select
                      id="team-max-size"
                      value={maxMembers}
                      onChange={(e) => setMaxMembers(Number(e.target.value))}
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm text-slate-950 dark:text-slate-50"
                    >
                      {[2, 3, 4, 5, 6].map((n) => (
                        <option key={n} value={n}>
                          {n} members
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="team-hackathon-select"
                    className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                  >
                    Target Hackathon
                  </label>
                  <select
                    id="team-hackathon-select"
                    value={selectedHackathonOption}
                    onChange={(e) => setSelectedHackathonOption(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm text-slate-950 dark:text-slate-50"
                  >
                    <option value="custom">Custom / Other Hackathon</option>
                    {upcomingHackathons.map((h) => (
                      <option key={h.id} value={String(h.id)}>
                        {h.title} ({h.sourcePlatform})
                      </option>
                    ))}
                  </select>
                </div>

                {selectedHackathonOption === 'custom' && (
                  <div>
                    <label
                      htmlFor="team-custom-hackathon"
                      className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                    >
                      Hackathon Name
                    </label>
                    <input
                      id="team-custom-hackathon"
                      type="text"
                      required
                      value={customHackathonName}
                      onChange={(e) => setCustomHackathonName(e.target.value)}
                      placeholder="e.g. Smart India Hackathon 2026 / HackMIT"
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm text-slate-950 dark:text-slate-50"
                    />
                  </div>
                )}

                <div>
                  <label
                    htmlFor="team-leader-role"
                    className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                  >
                    Your Role in the Team
                  </label>
                  <select
                    id="team-leader-role"
                    value={leaderRole}
                    onChange={(e) => setLeaderRole(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm text-slate-950 dark:text-slate-50"
                  >
                    {HACKATHON_ROLES.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <span className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                    Roles You Are Recruiting For
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {HACKATHON_ROLES.map((role) => {
                      const active = neededRoles.includes(role);
                      return (
                        <button
                          key={role}
                          type="button"
                          onClick={() => toggleNeededRole(role)}
                          className={`px-2.5 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                            active
                              ? 'bg-teal-700 text-white border-teal-700'
                              : 'bg-white dark:bg-slate-950 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-teal-400'
                          }`}
                        >
                          {role}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="team-tech-stack"
                    className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                  >
                    Tech Stack (comma-separated)
                  </label>
                  <input
                    id="team-tech-stack"
                    type="text"
                    value={techStackInput}
                    onChange={(e) => setTechStackInput(e.target.value)}
                    placeholder="React, Python, FastAPI, PostgreSQL"
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm text-slate-950 dark:text-slate-50"
                  />
                </div>

                <div>
                  <label
                    htmlFor="team-description-input"
                    className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                  >
                    Project Idea / Pitch
                  </label>
                  <textarea
                    id="team-description-input"
                    rows={3}
                    required
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Describe what you plan to build, problem statement, and expectations..."
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm text-slate-950 dark:text-slate-50"
                  />
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setCreateOpen(false)}
                    className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-300"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={creating}
                    className="inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-neutral-950 hover:bg-neutral-800 dark:bg-white dark:text-neutral-950 text-white text-xs font-semibold disabled:opacity-60"
                  >
                    {creating && <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />}
                    <span>Create Team &amp; Open Chat</span>
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* JOIN TEAM ROLE PICKER MODAL */}
      {joiningTeam && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-label={`Join ${joiningTeam.name}`}
          onClick={() => setJoiningTeam(null)}
        >
          <div
            className="w-full max-w-md bg-white dark:bg-[#111113] border border-neutral-200 dark:border-neutral-800 rounded-2xl shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <form onSubmit={handleConfirmJoin} className="p-6 space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="font-display text-lg font-bold text-neutral-950 dark:text-white">
                    Join {joiningTeam.name}
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    {joiningTeam.hackathonName}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setJoiningTeam(null)}
                  aria-label="Close join dialog"
                  className="p-1 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 rounded"
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>

              <div>
                <label
                  htmlFor="join-role-select"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                >
                  Select Your Role
                </label>
                <select
                  id="join-role-select"
                  value={joinRole}
                  onChange={(e) => setJoinRole(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm text-slate-950 dark:text-slate-50"
                >
                  {HACKATHON_ROLES.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="join-intro-input"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                >
                  Quick Intro to Teammates (Optional)
                </label>
                <textarea
                  id="join-intro-input"
                  rows={2}
                  value={joinIntro}
                  onChange={(e) => setJoinIntro(e.target.value)}
                  placeholder="Share your skills, GitHub experience, or availability..."
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm text-slate-950 dark:text-slate-50"
                />
              </div>

              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setJoiningTeam(null)}
                  className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={joinSubmitting}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs font-bold disabled:opacity-60"
                >
                  {joinSubmitting && <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />}
                  <span>Confirm &amp; Enter Chat</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* TEAM WORKSPACE & LIVE CHAT MODAL */}
      {activeTeam && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-slate-950/65 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-label={`${activeTeam.name} team workspace and chat`}
          onClick={() => setActiveTeamId(null)}
        >
          <div
            className="w-full max-w-4xl h-[85vh] flex flex-col bg-white dark:bg-[#111113] border border-neutral-200 dark:border-neutral-800 rounded-2xl shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Workspace Header */}
            <div className="px-5 py-4 border-b border-neutral-200 dark:border-neutral-800 flex items-start justify-between gap-4 shrink-0">
              <div className="min-w-0">
                <div className="text-[11px] font-mono uppercase tracking-wider text-neutral-500 dark:text-neutral-400 truncate">
                  {activeTeam.hackathonName}
                </div>
                <h2 className="font-display text-lg sm:text-xl font-bold text-neutral-950 dark:text-white truncate">
                  {activeTeam.name} · Team Chat Room
                </h2>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {activeTeam.isLeader && (
                  <button
                    type="button"
                    onClick={() => void handleToggleRecruitment(activeTeam)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    {activeTeam.status === 'recruiting' ? (
                      <>
                        <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                        <span className="hidden sm:inline">Close Recruitment</span>
                      </>
                    ) : (
                      <>
                        <Unlock className="w-3.5 h-3.5" aria-hidden="true" />
                        <span className="hidden sm:inline">Reopen Recruitment</span>
                      </>
                    )}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => void loadMessagesForTeam(activeTeam.id, false)}
                  aria-label="Refresh team messages"
                  className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <RefreshCw className="w-4 h-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTeamId(null)}
                  aria-label="Close team chat"
                  className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <X className="w-5 h-5" aria-hidden="true" />
                </button>
              </div>
            </div>

            {/* Split Roster + Live Messages */}
            <div className="flex-1 min-h-0 grid grid-cols-1 md:grid-cols-12">
              {/* Teammates Roster Sidebar */}
              <aside className="md:col-span-4 border-b md:border-b-0 md:border-r border-slate-200 dark:border-slate-800 p-4 overflow-y-auto bg-slate-50/70 dark:bg-slate-950/40 space-y-4">
                <div>
                  <div className="text-xs font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400 mb-1.5">
                    Project Pitch
                  </div>
                  <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                    {activeTeam.description}
                  </p>
                </div>

                <div>
                  <div className="text-xs font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400 mb-2">
                    Teammates ({activeTeam.members.length}/{activeTeam.maxMembers})
                  </div>
                  <div className="space-y-2.5">
                    {activeTeam.members.map((m) => (
                      <div
                        key={m.id}
                        className="p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 space-y-1 text-xs"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold text-slate-900 dark:text-slate-100 truncate">
                            {m.displayName}
                          </span>
                          {m.isLeader && (
                            <span className="text-[11px] font-semibold text-amber-700 dark:text-amber-400 shrink-0">
                              Lead
                            </span>
                          )}
                        </div>
                        <div className="text-teal-700 dark:text-teal-400 font-medium">
                          {m.memberRole}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400">
                          {[
                            m.college,
                            m.branch,
                            m.btechYear ? `Year ${m.btechYear}` : null,
                          ]
                            .filter(Boolean)
                            .join(' · ')}
                        </div>
                        {(m.githubUrl || m.linkedinUrl) && (
                          <div className="flex items-center gap-3 pt-1 text-[11px]">
                            {m.githubUrl && (
                              <a
                                href={sanitizeExternalUrl(m.githubUrl)}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-0.5 text-indigo-700 dark:text-indigo-400 hover:underline"
                              >
                                <span>GitHub</span>
                                <ExternalLink className="w-3 h-3" aria-hidden="true" />
                              </a>
                            )}
                            {m.linkedinUrl && (
                              <a
                                href={sanitizeExternalUrl(m.linkedinUrl)}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-0.5 text-indigo-700 dark:text-indigo-400 hover:underline"
                              >
                                <span>LinkedIn</span>
                                <ExternalLink className="w-3 h-3" aria-hidden="true" />
                              </a>
                            )}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              </aside>

              {/* Message Feed & Composer */}
              <div className="md:col-span-8 flex flex-col min-h-0">
                <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-3">
                  {chatError && (
                    <div
                      role="alert"
                      className="p-3 rounded-lg bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 text-xs text-red-700 dark:text-red-300"
                    >
                      {chatError}
                    </div>
                  )}

                  {loadingMessages ? (
                    <div className="flex items-center justify-center py-12 text-xs text-slate-500 gap-2">
                      <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                      <span>Loading team discussion…</span>
                    </div>
                  ) : messages.length === 0 ? (
                    <div className="text-center py-12 text-xs text-slate-500 dark:text-slate-400">
                      No messages yet. Say hello to start planning your hackathon build!
                    </div>
                  ) : (
                    messages.map((msg) => {
                      const isMine = msg.userId === profile.id;
                      return (
                        <div
                          key={msg.id}
                          className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}
                        >
                          <div className="flex items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400 mb-1 px-1">
                            <span className="font-semibold text-slate-800 dark:text-slate-200">
                              {isMine ? 'You' : msg.senderName}
                            </span>
                            <span>· {msg.senderRole}</span>
                            <span className="font-mono tabular-nums">
                              {new Date(msg.createdAt).toLocaleTimeString('en-IN', {
                                hour: '2-digit',
                                minute: '2-digit',
                              })}
                            </span>
                          </div>
                          <div
                            className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
                              isMine
                                ? 'bg-neutral-950 text-white dark:bg-white dark:text-neutral-950'
                                : 'bg-neutral-100 dark:bg-neutral-800 text-neutral-900 dark:text-neutral-100'
                            }`}
                          >
                            {msg.content}
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>

                {/* Message Composer */}
                <form
                  onSubmit={handleSendMessage}
                  className="p-3.5 sm:p-4 border-t border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#111113] flex items-center gap-2 shrink-0"
                >
                  <label htmlFor="team-chat-input" className="sr-only">
                    Message your hackathon teammates
                  </label>
                  <input
                    id="team-chat-input"
                    type="text"
                    value={messageInput}
                    onChange={(e) => setMessageInput(e.target.value)}
                    placeholder="Share GitHub repo, assign tasks, or coordinate meeting times..."
                    maxLength={1000}
                    className="flex-1 px-3.5 py-2.5 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-950 text-sm text-neutral-950 dark:text-neutral-50 focus:outline-none focus:ring-2 focus:ring-neutral-900 dark:focus:ring-neutral-200"
                  />
                  <button
                    type="submit"
                    disabled={sendingMessage || !messageInput.trim()}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-neutral-950 hover:bg-neutral-800 dark:bg-white dark:text-neutral-950 text-white text-xs font-semibold disabled:opacity-50 whitespace-nowrap"
                  >
                    {sendingMessage ? (
                      <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                    ) : (
                      <Send className="w-4 h-4" aria-hidden="true" />
                    )}
                    <span>Send</span>
                  </button>
                </form>
              </div>
            </div>
          </div>
        </div>
      )}

      <TopRatedResourcesSection featureKey="teams" />
    </div>
  );
}
