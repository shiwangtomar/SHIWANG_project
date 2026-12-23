import { useCallback, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  Award,
  Bell,
  BellRing,
  Bookmark,
  BookOpen,
  Briefcase,
  Calendar,
  Coins,
  Cpu,
  FileSearch,
  GraduationCap,
  Home,
  KeyRound,
  Keyboard,
  Laptop,
  Loader2,
  LogOut,
  Map as MapIcon,
  Menu,
  Moon,
  Search,
  Shield,
  Sparkles,
  Sun,
  Trophy,
  User as UserIcon,
  Users,
  Video,
  X,
  Zap,
} from 'lucide-react';
import { auth, logOut, signInWithGoogle } from './lib/firebase.ts';
import {
  fetchBookmarks,
  fetchFreelanceGigs,
  fetchNotifications,
  fetchOpportunities,
  fetchProfile,
  fetchStudyMaterials,
  markNotificationRead,
  rateStudyMaterial,
  recordOpportunityClick,
  removeBookmark,
  saveProfile,
  updateBookmarkStatus,
  upsertBookmark,
  type DiscoveryStatusPayload,
} from './lib/api.ts';
import type {
  BookmarkRecord,
  FreelanceGig,
  NotificationItem,
  Opportunity,
  StudentProfile,
  StudyMaterial,
  TrackingStatus,
} from './types/opportunity.ts';
import {
  buildIcsCalendarEvent,
  filterOpportunities,
} from './utils/opportunityLogic.ts';
import { isBasicProfileComplete } from './utils/communityLogic.ts';
import { AuthGate } from './components/AuthGate.tsx';
import { DashboardView } from './components/views/DashboardView.tsx';
import { CatalogView } from './components/views/CatalogView.tsx';
import { StudyMaterialsView } from './components/views/StudyMaterialsView.tsx';
import { TeamsView } from './components/views/TeamsView.tsx';
import { FreelanceView } from './components/views/FreelanceView.tsx';
import { BookmarksView } from './components/views/BookmarksView.tsx';
import { ProfileView } from './components/views/ProfileView.tsx';
import { AdminView } from './components/views/AdminView.tsx';
import { RoadmapsView } from './components/views/RoadmapsView.tsx';
import { QuizzesView } from './components/views/QuizzesView.tsx';
import { TypingGameView } from './components/views/TypingGameView.tsx';
import { ResumeAnalyzerView } from './components/views/ResumeAnalyzerView.tsx';
import { InterviewPrepView } from './components/views/InterviewPrepView.tsx';
import { ContestsView } from './components/views/ContestsView.tsx';
import { StudyMeetView } from './components/views/StudyMeetView.tsx';
import { StudentPerksView } from './components/views/StudentPerksView.tsx';
import { AiStudioView } from './components/views/AiStudioView.tsx';
import { AiAssistantDrawer, type SiriUiActionType } from './components/AiAssistantDrawer.tsx';
import { OpportunityDetailModal } from './components/OpportunityDetailModal.tsx';
import { NotificationsDrawer } from './components/NotificationsDrawer.tsx';
import { SignupBonusModal } from './components/SignupBonusModal.tsx';
import {
  normalizeTokenDisplayBalance,
  shouldShowSignupBonusModal,
  SIGNUP_BONUS_UTSARANG_TOKENS,
} from './utils/aiStudioLogic.ts';

type NavTab =
  | 'home'
  | 'ai-studio'
  | 'student-perks'
  | 'certifications'
  | 'study-materials'
  | 'roadmaps'
  | 'quizzes'
  | 'typing'
  | 'resume'
  | 'interview-prep'
  | 'contests'
  | 'interviews'
  | 'meet'
  | 'hackathons'
  | 'teams'
  | 'freelance'
  | 'events'
  | 'internships'
  | 'bookmarks'
  | 'profile'
  | 'admin';

const VALID_NAV_TABS = new Set<NavTab>([
  'home',
  'ai-studio',
  'student-perks',
  'certifications',
  'study-materials',
  'roadmaps',
  'quizzes',
  'typing',
  'resume',
  'interview-prep',
  'contests',
  'interviews',
  'meet',
  'hackathons',
  'teams',
  'freelance',
  'events',
  'internships',
  'bookmarks',
  'profile',
  'admin',
]);

const GUEST_PROFILE_KEY = 'utsarang_guest_profile_v1';
const GUEST_BOOKMARKS_KEY = 'utsarang_guest_bookmarks_v1';

const DEFAULT_PROFILE: StudentProfile = {
  role: 'student',
  btechYear: 2,
  semester: 4,
  branch: 'CSE (AI & ML)',
  skillLevel: 'Beginner',
  interests: ['AI & Machine Learning', 'Python', 'DSA & Competitive Programming'],
  preferredTypes: ['certification', 'hackathon', 'event', 'internship'],
  onboardingCompleted: false,
  notifyNewCerts: true,
  notifyHackathons: true,
  notifyEvents: true,
  notifyDeadlines: true,
  notifyWeeklyDigest: true,
  notifySavedUpdates: true,
  emailNotifications: true,
  browserPushEnabled: false,
  utsarangTokens: SIGNUP_BONUS_UTSARANG_TOKENS,
};

function loadGuestProfile(): StudentProfile {
  try {
    const raw = localStorage.getItem(GUEST_PROFILE_KEY);
    if (!raw) return DEFAULT_PROFILE;
    return { ...DEFAULT_PROFILE, ...(JSON.parse(raw) as Partial<StudentProfile>) };
  } catch {
    return DEFAULT_PROFILE;
  }
}

function loadGuestBookmarks(): BookmarkRecord[] {
  try {
    const raw = localStorage.getItem(GUEST_BOOKMARKS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as BookmarkRecord[]) : [];
  } catch {
    return [];
  }
}

const NAV_GROUPS: Array<{
  title: string;
  items: Array<{
    id: NavTab;
    label: string;
    icon: typeof Home;
  }>;
}> = [
  {
    title: 'Overview',
    items: [
      { id: 'home', label: 'Home', icon: Home },
      { id: 'ai-studio', label: 'AI Studio & Chatbot', icon: Cpu },
      { id: 'student-perks', label: 'AI & Server Perks', icon: KeyRound },
    ],
  },
  {
    title: 'Opportunities',
    items: [
      { id: 'certifications', label: 'Certifications', icon: Award },
      { id: 'hackathons', label: 'Hackathons', icon: Trophy },
      { id: 'interviews', label: 'Online Interviews', icon: Briefcase },
      { id: 'internships', label: 'Internships', icon: Briefcase },
      { id: 'events', label: 'Events & Workshops', icon: Calendar },
      { id: 'freelance', label: 'Freelance Work', icon: Laptop },
    ],
  },
  {
    title: 'Career & Practice',
    items: [
      { id: 'resume', label: 'Resume Analyzer', icon: FileSearch },
      { id: 'interview-prep', label: 'Interview Prep', icon: GraduationCap },
      { id: 'contests', label: 'Coding Contests', icon: BellRing },
      { id: 'study-materials', label: 'Study Materials', icon: BookOpen },
      { id: 'roadmaps', label: 'Skill Roadmaps', icon: MapIcon },
      { id: 'quizzes', label: 'Practice Quizzes', icon: Zap },
      { id: 'typing', label: 'Typing Arena', icon: Keyboard },
    ],
  },
  {
    title: 'Collaboration & Account',
    items: [
      { id: 'meet', label: 'Study Meet (1-Hr)', icon: Video },
      { id: 'teams', label: 'Hackathon Teams', icon: Users },
      { id: 'bookmarks', label: 'My Bookmarks', icon: Bookmark },
      { id: 'profile', label: 'My Profile', icon: UserIcon },
    ],
  },
];

const NAV_ITEMS = NAV_GROUPS.flatMap((g) => g.items);

export default function App() {
  const [initialMeetCode, setInitialMeetCode] = useState<string | null>(() => {
    if (typeof window === 'undefined') return null;
    const code = new URLSearchParams(window.location.search).get('meet');
    return code ? code.trim() : null;
  });
  const [activeTab, setActiveTab] = useState<NavTab>(() => {
    if (typeof window === 'undefined') return 'home';
    return new URLSearchParams(window.location.search).get('meet') ? 'meet' : 'home';
  });
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [isDark, setIsDark] = useState<boolean>(() =>
    typeof document !== 'undefined'
      ? document.documentElement.classList.contains('dark')
      : false
  );

  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [sessionAuthenticated, setSessionAuthenticated] = useState(false);
  const [authReady, setAuthReady] = useState(false);
  const [profile, setProfile] = useState<StudentProfile>(loadGuestProfile);

  const [opportunities, setOpportunities] = useState<Opportunity[]>([]);
  const [studyMaterials, setStudyMaterials] = useState<StudyMaterial[]>([]);
  const [freelanceGigs, setFreelanceGigs] = useState<FreelanceGig[]>([]);
  const [discoveryStatus, setDiscoveryStatus] = useState<DiscoveryStatusPayload | null>(null);
  const [loadingCatalog, setLoadingCatalog] = useState(true);
  const [catalogError, setCatalogError] = useState<string | null>(null);

  const [bookmarks, setBookmarks] = useState<BookmarkRecord[]>(loadGuestBookmarks);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [notifOpen, setNotifOpen] = useState(false);

  const [selectedOpportunity, setSelectedOpportunity] = useState<Opportunity | null>(null);
  const [signupBonusModal, setSignupBonusModal] = useState<{
    amount: number;
    recipientName: string;
  } | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const isAuthenticated = Boolean(firebaseUser) || sessionAuthenticated;

  const showToast = useCallback((message: string) => {
    setToast(message);
    window.setTimeout(() => {
      setToast((current) => (current === message ? null : current));
    }, 3200);
  }, []);

  const loadCatalog = useCallback(async () => {
    setLoadingCatalog(true);
    setCatalogError(null);
    try {
      const [oppData, studyData, freelanceData] = await Promise.all([
        fetchOpportunities(),
        fetchStudyMaterials(),
        fetchFreelanceGigs(),
      ]);
      setOpportunities(oppData.opportunities);
      setDiscoveryStatus(oppData.discoveryStatus);
      setStudyMaterials(studyData.materials);
      setFreelanceGigs(freelanceData.gigs);
    } catch (err) {
      setCatalogError(
        err instanceof Error ? err.message : 'Unable to load opportunities right now.'
      );
    } finally {
      setLoadingCatalog(false);
    }
  }, []);

  const loadNotifications = useCallback(async () => {
    try {
      const { notifications: rows } = await fetchNotifications();
      setNotifications(rows);
    } catch {
      // Non-blocking
    }
  }, []);

  const syncSignedInWorkspace = useCallback(
    async (providedProfile?: StudentProfile, skipBonusCheck = false) => {
      try {
        const [profileRes, bookmarksRes, notifRes] = await Promise.all([
          providedProfile ? Promise.resolve({ profile: providedProfile }) : fetchProfile(),
          fetchBookmarks(),
          fetchNotifications().catch(() => ({ notifications: [] as NotificationItem[] })),
        ]);
        setProfile(profileRes.profile);
        setBookmarks(bookmarksRes.bookmarks);
        if (notifRes.notifications.length > 0) {
          setNotifications(notifRes.notifications);
        }

        if (!skipBonusCheck) {
          const seenKey = `utsarang_signup_bonus_seen_${profileRes.profile.email || profileRes.profile.id || 'student'}`;
          let alreadySeen = false;
          try {
            alreadySeen = localStorage.getItem(seenKey) === '1';
          } catch {
            alreadySeen = false;
          }
          if (
            shouldShowSignupBonusModal({
              notifications: notifRes.notifications,
              alreadySeen,
            })
          ) {
            try {
              localStorage.setItem(seenKey, '1');
            } catch {
              // Non-blocking
            }
            setSignupBonusModal({
              amount: normalizeTokenDisplayBalance(profileRes.profile.utsarangTokens),
              recipientName: profileRes.profile.displayName || 'Student',
            });
          }
        }
      } catch (err) {
        console.error('Failed to sync signed-in user data:', err);
      }
      loadCatalog();
      loadNotifications();
    },
    [loadCatalog, loadNotifications]
  );

  // Listen to Firebase Auth state & restore HttpOnly email-session cookie on page reload
  useEffect(() => {
    let cancelled = false;
    const unsub = onAuthStateChanged(auth, async (user) => {
      if (cancelled) return;
      setFirebaseUser(user);
      if (user) {
        setAuthReady(true);
        await syncSignedInWorkspace();
        return;
      }
      try {
        const res = await fetch('/api/auth/session', { credentials: 'same-origin' });
        if (!cancelled && res.ok) {
          const data = (await res.json()) as {
            authenticated?: boolean;
            profile?: StudentProfile | null;
          };
          if (data.authenticated && data.profile) {
            setSessionAuthenticated(true);
            setProfile(data.profile);
            setAuthReady(true);
            await syncSignedInWorkspace(data.profile);
            return;
          }
        }
      } catch {
        // Non-blocking
      }
      if (!cancelled) {
        setAuthReady(true);
      }
    });
    return () => {
      cancelled = true;
      unsub();
    };
  }, [syncSignedInWorkspace]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, [activeTab]);

  const toggleTheme = () => {
    setIsDark((prev) => {
      const next = !prev;
      if (next) {
        document.documentElement.classList.add('dark');
        localStorage.setItem('utsarang_theme', 'dark');
      } else {
        document.documentElement.classList.remove('dark');
        localStorage.setItem('utsarang_theme', 'light');
      }
      return next;
    });
  };

  const handleSignIn = async () => {
    await signInWithGoogle();
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    showToast('Signed in with Google.');
  };

  const handleEmailAuthSuccess = (
    nextProfile: StudentProfile,
    isNewAccount: boolean,
    signupBonusAwarded?: number
  ) => {
    setSessionAuthenticated(true);
    setProfile(nextProfile);
    setActiveTab(initialMeetCode ? 'meet' : 'home');
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    void syncSignedInWorkspace(nextProfile, true);

    if (isNewAccount) {
      const awarded = signupBonusAwarded || normalizeTokenDisplayBalance(nextProfile.utsarangTokens);
      const seenKey = `utsarang_signup_bonus_seen_${nextProfile.email || nextProfile.id || 'student'}`;
      try {
        localStorage.setItem(seenKey, '1');
      } catch {
        // Non-blocking
      }
      setSignupBonusModal({
        amount: awarded,
        recipientName: nextProfile.displayName || 'Student',
      });
      showToast(
        `Signup complete! You received a ${awarded.toLocaleString('en-US')} UTSARANG Tokens welcome bonus.`
      );
    } else {
      showToast(`Welcome back, ${nextProfile.displayName || 'Student'}.`);
    }
  };

  const handleSignOut = async () => {
    await logOut();
    setSessionAuthenticated(false);
    setFirebaseUser(null);
    setBookmarks([]);
    setProfile(DEFAULT_PROFILE);
    setActiveTab('home');
    setSearchQuery('');
    showToast('Signed out.');
  };

  const handleRateMaterial = async (materialId: number, stars: number) => {
    try {
      const { material } = await rateStudyMaterial(materialId, stars);
      setStudyMaterials((prev) =>
        prev.map((m) => (m.id === materialId ? material : m))
      );
      showToast(`Rated "${material.title}" ${stars}/5 stars.`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not save your rating.');
    }
  };

  const bookmarksMap = useMemo(() => {
    const map = new Map<number, BookmarkRecord>();
    for (const b of bookmarks) {
      map.set(b.opportunityId, b);
    }
    return map;
  }, [bookmarks]);

  const handleToggleBookmark = async (opp: Opportunity) => {
    const exists = bookmarksMap.has(opp.id);
    if (isAuthenticated) {
      try {
        if (exists) {
          await removeBookmark(opp.id);
          setBookmarks((prev) => prev.filter((b) => b.opportunityId !== opp.id));
          showToast(`Removed "${opp.title}" from bookmarks.`);
        } else {
          const { bookmark } = await upsertBookmark(opp.id, 'saved', '');
          setBookmarks((prev) => [{ ...bookmark, opportunity: opp }, ...prev]);
          showToast(`Saved "${opp.title}" to your bookmarks.`);
        }
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Could not update bookmark.');
      }
    } else {
      let next: BookmarkRecord[];
      if (exists) {
        next = bookmarks.filter((b) => b.opportunityId !== opp.id);
        showToast(`Removed "${opp.title}" from local bookmarks.`);
      } else {
        const now = new Date().toISOString();
        next = [
          {
            id: Date.now(),
            opportunityId: opp.id,
            trackingStatus: 'saved',
            notes: '',
            createdAt: now,
            updatedAt: now,
            opportunity: opp,
          },
          ...bookmarks,
        ];
        showToast(`Saved "${opp.title}" locally.`);
      }
      setBookmarks(next);
      try {
        localStorage.setItem(GUEST_BOOKMARKS_KEY, JSON.stringify(next));
      } catch {
        // ignore storage quota
      }
    }
  };

  const handleUpdateBookmarkStatus = async (
    oppId: number,
    trackingStatus: TrackingStatus,
    notes?: string
  ) => {
    if (isAuthenticated) {
      try {
        await updateBookmarkStatus(oppId, trackingStatus, notes);
        setBookmarks((prev) =>
          prev.map((b) =>
            b.opportunityId === oppId
              ? {
                  ...b,
                  trackingStatus,
                  notes: notes !== undefined ? notes : b.notes,
                  updatedAt: new Date().toISOString(),
                }
              : b
          )
        );
        showToast(`Status updated to ${trackingStatus.replace('_', ' ')}.`);
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Failed to update status.');
      }
    } else {
      const next = bookmarks.map((b) =>
        b.opportunityId === oppId
          ? {
              ...b,
              trackingStatus,
              notes: notes !== undefined ? notes : b.notes,
              updatedAt: new Date().toISOString(),
            }
          : b
      );
      setBookmarks(next);
      try {
        localStorage.setItem(GUEST_BOOKMARKS_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      showToast(`Status updated to ${trackingStatus.replace('_', ' ')}.`);
    }
  };

  const handleRemoveBookmark = async (oppId: number) => {
    const opp = opportunities.find((o) => o.id === oppId);
    if (opp) {
      await handleToggleBookmark(opp);
    } else {
      setBookmarks((prev) => prev.filter((b) => b.opportunityId !== oppId));
    }
  };

  const handleSaveProfile = async (nextProfile: StudentProfile) => {
    if (isAuthenticated) {
      const { profile: updated } = await saveProfile(nextProfile);
      setProfile(updated);
    } else {
      setProfile(nextProfile);
      try {
        localStorage.setItem(GUEST_PROFILE_KEY, JSON.stringify(nextProfile));
      } catch {
        // ignore
      }
    }
  };

  const handleAddToCalendar = (opp: Opportunity) => {
    const ics = buildIcsCalendarEvent(opp);
    const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `utsarang-${opp.id}-deadline.ics`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast(`Calendar reminder (.ics) downloaded for "${opp.title}".`);
  };

  const handleMarkNotificationRead = async (id: number) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, isRead: true } : n))
    );
    await markNotificationRead(id);
  };

  const dashboardFilteredOpportunities = useMemo(() => {
    if (!searchQuery.trim()) return opportunities;
    return filterOpportunities(opportunities, { search: searchQuery, includeExpired: false });
  }, [opportunities, searchQuery]);

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  const activeTitle =
    NAV_ITEMS.find((i) => i.id === activeTab)?.label ||
    (activeTab === 'admin' ? 'Admin Panel' : 'Home');

  const navigate = (tab: NavTab) => {
    setActiveTab(tab);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleAssistantNavigate = useCallback((tab: string) => {
    if (VALID_NAV_TABS.has(tab as NavTab)) {
      setActiveTab(tab as NavTab);
      setMobileMenuOpen(false);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  const handleTokensUpdated = useCallback((nextBalance: number) => {
    setProfile((prev) =>
      prev.utsarangTokens === nextBalance ? prev : { ...prev, utsarangTokens: nextBalance }
    );
  }, []);

  const handleAssistantUiAction = useCallback(
    (action: SiriUiActionType, query?: string | null) => {
      if (action === 'set_dark') {
        document.documentElement.classList.add('dark');
        localStorage.setItem('utsarang_theme', 'dark');
        setIsDark(true);
      } else if (action === 'set_light') {
        document.documentElement.classList.remove('dark');
        localStorage.setItem('utsarang_theme', 'light');
        setIsDark(false);
      } else if (action === 'toggle_theme') {
        setIsDark((prev) => {
          const next = !prev;
          if (next) {
            document.documentElement.classList.add('dark');
            localStorage.setItem('utsarang_theme', 'dark');
          } else {
            document.documentElement.classList.remove('dark');
            localStorage.setItem('utsarang_theme', 'light');
          }
          return next;
        });
      } else if (action === 'search' && query) {
        setSearchQuery(query);
        setActiveTab('home');
        setMobileMenuOpen(false);
      }
    },
    []
  );

  // Gate the entire application behind Sign Up / Sign In first
  if (!authReady) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-3 bg-[#f8f8f7] dark:bg-[#0a0a0b] text-neutral-950 dark:text-neutral-50">
        <Loader2 className="w-5 h-5 animate-spin text-neutral-900 dark:text-neutral-200" aria-hidden="true" />
        <p className="text-xs font-mono uppercase tracking-widest text-neutral-500 dark:text-neutral-400">
          Loading UTSARANG…
        </p>
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <AuthGate
        isDark={isDark}
        onToggleTheme={toggleTheme}
        onGoogleSignIn={handleSignIn}
        onEmailAuthSuccess={handleEmailAuthSuccess}
      />
    );
  }

  return (
    <div className="min-h-screen flex utsarang-canvas text-neutral-950 dark:text-neutral-50">
      {/* Desktop Sidebar — Quiet Architectural Monochrome */}
      <aside
        aria-label="Primary navigation"
        className="hidden lg:flex lg:flex-col lg:w-[256px] lg:fixed lg:inset-y-0 border-r border-neutral-200/90 dark:border-neutral-800/90 bg-white dark:bg-[#0e0e10]"
      >
        {/* Brand Block */}
        <div className="h-16 px-6 flex items-center border-b border-neutral-200/80 dark:border-neutral-800/80">
          <button
            type="button"
            onClick={() => navigate('home')}
            className="text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-900 dark:focus-visible:ring-neutral-200 rounded"
          >
            <div className="flex items-baseline gap-2">
              <span className="font-display text-[17px] font-bold tracking-tight text-neutral-950 dark:text-white whitespace-nowrap">
                UTSARANG
              </span>
              <span className="font-devanagari text-xs font-medium text-neutral-500 dark:text-neutral-400 whitespace-nowrap">
                उत्सरंग
              </span>
            </div>
          </button>
        </div>

        {/* Grouped Navigation Links */}
        <nav className="flex-1 px-3 py-4 space-y-5 overflow-y-auto">
          {NAV_GROUPS.map((group) => (
            <div key={group.title} className="space-y-0.5">
              <div className="px-3 pb-1 text-[10px] font-mono uppercase tracking-[0.14em] text-neutral-400 dark:text-neutral-500">
                {group.title}
              </div>
              {group.items.map((item) => {
                const Icon = item.icon;
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => navigate(item.id)}
                    aria-current={isActive ? 'page' : undefined}
                    className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-[13px] transition-colors whitespace-nowrap ${
                      isActive
                        ? 'bg-neutral-950 text-white dark:bg-white dark:text-neutral-950 font-semibold'
                        : 'text-neutral-600 dark:text-neutral-400 font-medium hover:bg-neutral-100 dark:hover:bg-neutral-800/70 hover:text-neutral-950 dark:hover:text-neutral-100'
                    }`}
                  >
                    <span className="flex items-center gap-2.5">
                      <Icon
                        className={`w-4 h-4 shrink-0 ${
                          isActive
                            ? 'text-white dark:text-neutral-950'
                            : 'text-neutral-400 dark:text-neutral-500'
                        }`}
                        aria-hidden="true"
                      />
                      <span>{item.label}</span>
                    </span>
                    {item.id === 'bookmarks' && bookmarks.length > 0 && (
                      <span
                        className={`font-mono tabular-nums text-[11px] font-semibold ${
                          isActive
                            ? 'text-neutral-300 dark:text-neutral-700'
                            : 'text-neutral-500 dark:text-neutral-400'
                        }`}
                      >
                        {bookmarks.length}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          ))}

          <div className="pt-3 border-t border-neutral-200/80 dark:border-neutral-800/80">
            <button
              type="button"
              onClick={() => navigate('admin')}
              aria-current={activeTab === 'admin' ? 'page' : undefined}
              className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-[13px] transition-colors whitespace-nowrap ${
                activeTab === 'admin'
                  ? 'bg-neutral-950 text-white dark:bg-white dark:text-neutral-950 font-semibold'
                  : 'text-neutral-600 dark:text-neutral-400 font-medium hover:bg-neutral-100 dark:hover:bg-neutral-800/70 hover:text-neutral-950 dark:hover:text-neutral-100'
              }`}
            >
              <Shield
                className={`w-4 h-4 shrink-0 ${
                  activeTab === 'admin'
                    ? 'text-white dark:text-neutral-950'
                    : 'text-neutral-400 dark:text-neutral-500'
                }`}
                aria-hidden="true"
              />
              <span>Admin Panel</span>
            </button>
          </div>
        </nav>

        {/* Quiet Editorial Brand Footer */}
        <div className="m-3 p-3.5 rounded-xl bg-neutral-50 dark:bg-neutral-900/70 border border-neutral-200/80 dark:border-neutral-800 text-xs space-y-1">
          <div className="font-medium text-neutral-900 dark:text-neutral-100">
            Har Mauke Ka Apna Rang.
          </div>
          <div className="font-mono tabular-nums text-[11px] text-neutral-500 dark:text-neutral-400">
            Weekly sync · Mon 08:00 IST
          </div>
        </div>
      </aside>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden flex bg-black/55 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-label="Mobile navigation"
          onClick={() => setMobileMenuOpen(false)}
        >
          <div
            className="w-72 max-w-[85vw] h-full bg-white dark:bg-[#0e0e10] border-r border-neutral-200 dark:border-neutral-800 flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="h-14 px-5 flex items-center justify-between border-b border-neutral-200 dark:border-neutral-800">
              <div className="flex items-baseline gap-2">
                <span className="font-display text-base font-bold text-neutral-950 dark:text-white">
                  UTSARANG
                </span>
                <span className="font-devanagari text-xs text-neutral-500 dark:text-neutral-400">
                  उत्सरंग
                </span>
              </div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close navigation menu"
                className="p-2 rounded-lg text-neutral-500 hover:bg-neutral-100 dark:hover:bg-neutral-800"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>
            <nav className="flex-1 p-3 space-y-4 overflow-y-auto">
              {NAV_GROUPS.map((group) => (
                <div key={group.title} className="space-y-0.5">
                  <div className="px-3 pb-1 text-[10px] font-mono uppercase tracking-[0.14em] text-neutral-400 dark:text-neutral-500">
                    {group.title}
                  </div>
                  {group.items.map((item) => {
                    const Icon = item.icon;
                    const isActive = activeTab === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => navigate(item.id)}
                        className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-sm ${
                          isActive
                            ? 'bg-neutral-950 text-white dark:bg-white dark:text-neutral-950 font-semibold'
                            : 'text-neutral-700 dark:text-neutral-300 font-medium'
                        }`}
                      >
                        <span className="flex items-center gap-3">
                          <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                          <span>{item.label}</span>
                        </span>
                        {item.id === 'bookmarks' && bookmarks.length > 0 && (
                          <span className="font-mono tabular-nums text-xs font-semibold">
                            {bookmarks.length}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              ))}
              <div className="pt-3 border-t border-neutral-200 dark:border-neutral-800">
                <button
                  type="button"
                  onClick={() => navigate('admin')}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm ${
                    activeTab === 'admin'
                      ? 'bg-neutral-950 text-white dark:bg-white dark:text-neutral-950 font-semibold'
                      : 'text-neutral-700 dark:text-neutral-300 font-medium'
                  }`}
                >
                  <Shield className="w-4 h-4" aria-hidden="true" />
                  <span>Admin Panel</span>
                </button>
              </div>
            </nav>
          </div>
        </div>
      )}

      {/* Main Content Shell */}
      <div className="flex-1 lg:pl-[256px] flex flex-col min-w-0">
        {/* Top Workspace Header */}
        <header className="sticky top-0 z-30 h-14 sm:h-16 px-3 sm:px-8 bg-[#f8f8f7]/90 dark:bg-[#0a0a0b]/90 backdrop-blur-md border-b border-neutral-200/80 dark:border-neutral-800/80 flex items-center justify-between gap-2 sm:gap-4">
          {/* Left: Mobile Menu + Breadcrumb */}
          <div className="flex items-center gap-1.5 sm:gap-3 min-w-0 shrink-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-1.5 -ml-1 rounded-lg text-neutral-600 dark:text-neutral-300 hover:bg-neutral-200/60 dark:hover:bg-neutral-800"
            >
              <Menu className="w-5 h-5" aria-hidden="true" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="lg:hidden font-display text-sm sm:text-base font-bold tracking-tight text-neutral-950 dark:text-white whitespace-nowrap">
                UTSARANG
              </span>
              <span className="hidden lg:inline text-neutral-400 dark:text-neutral-500 whitespace-nowrap font-mono text-xs uppercase tracking-wider">
                Workspace
              </span>
              <span className="hidden sm:inline text-neutral-300 dark:text-neutral-700" aria-hidden="true">
                /
              </span>
              <span className="hidden sm:inline font-semibold text-neutral-950 dark:text-neutral-100 truncate">
                {activeTitle}
              </span>
            </div>
          </div>

          {/* Center: Global Search */}
          <div className="hidden md:flex flex-1 max-w-md relative">
            <Search
              className="w-4 h-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <label htmlFor="global-search-input" className="sr-only">
              Search opportunities, skills, or platforms
            </label>
            <input
              id="global-search-input"
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search certifications, hackathons, OSTEP, Devfolio..."
              className="w-full pl-10 pr-8 py-1.5 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#111113] text-sm text-neutral-900 dark:text-neutral-100 placeholder:text-neutral-400 focus:outline-none focus:ring-2 focus:ring-neutral-900 dark:focus:ring-neutral-200"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-neutral-800 dark:hover:text-neutral-200"
              >
                <X className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            )}
          </div>

          {/* Right: 1,000,000 Tokens (AI Studio), Notifications, Theme Switch, Auth */}
          <div className="flex items-center gap-0.5 sm:gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => navigate('ai-studio')}
              title={`${normalizeTokenDisplayBalance(profile.utsarangTokens).toLocaleString('en-US')} Tokens · Open UTSARANG AI Studio & Gemini Chatbot`}
              aria-label={`${normalizeTokenDisplayBalance(profile.utsarangTokens).toLocaleString('en-US')} Tokens — Open UTSARANG AI Studio`}
              className="inline-flex items-center gap-1 sm:gap-1.5 px-2 sm:px-2.5 py-1 sm:py-1.5 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#111113] text-[11px] sm:text-xs font-semibold text-neutral-900 dark:text-neutral-100 hover:border-neutral-400 dark:hover:border-neutral-600 transition-colors whitespace-nowrap"
            >
              <Coins className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-amber-500 shrink-0" aria-hidden="true" />
              <span className="font-mono tabular-nums font-bold">
                {normalizeTokenDisplayBalance(profile.utsarangTokens).toLocaleString('en-US')}
              </span>
              <span className="text-neutral-500 dark:text-neutral-400 font-medium">Tokens</span>
            </button>

            <button
              type="button"
              onClick={() => setNotifOpen(true)}
              aria-label={`Open opportunity alerts (${unreadCount} unread)`}
              className="relative p-1.5 sm:p-2 rounded-lg text-neutral-600 dark:text-neutral-300 hover:bg-neutral-200/70 dark:hover:bg-neutral-800 transition-colors"
            >
              <Bell className="w-4 h-4" aria-hidden="true" />
              {unreadCount > 0 && (
                <span className="absolute top-0.5 right-0.5 text-[10px] font-mono font-bold text-neutral-950 dark:text-white">
                  {unreadCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
              className="p-1.5 sm:p-2 rounded-lg text-neutral-600 dark:text-neutral-300 hover:bg-neutral-200/70 dark:hover:bg-neutral-800 transition-colors"
            >
              {isDark ? (
                <Sun className="w-4 h-4" aria-hidden="true" />
              ) : (
                <Moon className="w-4 h-4" aria-hidden="true" />
              )}
            </button>

            <div className="flex items-center gap-1.5 sm:gap-2 pl-1.5 sm:pl-2 ml-0.5 sm:ml-1 border-l border-neutral-200 dark:border-neutral-800">
              <button
                type="button"
                onClick={() => navigate('profile')}
                className="hidden sm:inline-block text-xs font-medium text-neutral-700 dark:text-neutral-300 hover:text-neutral-950 dark:hover:text-white max-w-[150px] truncate"
              >
                {profile.displayName || firebaseUser?.email || profile.email || 'Student'}
              </button>
              <button
                type="button"
                onClick={handleSignOut}
                aria-label="Sign out"
                className="inline-flex items-center gap-1.5 px-2 sm:px-3 py-1 sm:py-1.5 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#111113] text-xs font-medium text-neutral-700 dark:text-neutral-300 hover:border-neutral-400 dark:hover:border-neutral-600 whitespace-nowrap transition-colors"
              >
                <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">Sign Out</span>
              </button>
            </div>
          </div>
        </header>

        {/* Mobile Search Bar */}
        <div className="md:hidden px-4 pt-4">
          <div className="relative">
            <Search
              className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <label htmlFor="mobile-search-input" className="sr-only">
              Search opportunities
            </label>
            <input
              id="mobile-search-input"
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search Python, GenAI, Devfolio, GDG..."
              className="w-full pl-9 pr-4 py-2 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#111113] text-sm text-neutral-900 dark:text-neutral-100"
            />
          </div>
        </div>

        {/* Main Viewport */}
        <main className="flex-1 w-full max-w-[1280px] mx-auto px-4 sm:px-8 py-7 sm:py-9">
          {!isBasicProfileComplete(profile) && activeTab !== 'profile' && (
            <div className="mb-6 p-4 rounded-xl bg-white dark:bg-[#111113] border border-neutral-200 dark:border-neutral-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
              <div className="text-neutral-600 dark:text-neutral-300">
                <strong className="text-neutral-950 dark:text-white">
                  Complete your Student Profile:
                </strong>{' '}
                Add your phone number, college name, roll number, and city so admins can verify
                your registration and teammates can connect with you.
              </div>
              <button
                type="button"
                onClick={() => navigate('profile')}
                className="px-3.5 py-2 rounded-lg bg-neutral-950 hover:bg-neutral-800 text-white dark:bg-white dark:text-neutral-950 dark:hover:bg-neutral-200 font-semibold whitespace-nowrap self-start sm:self-auto transition-colors"
              >
                Fill Basic Details
              </button>
            </div>
          )}

          {catalogError && (
            <div className="mb-6 p-4 rounded-xl bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 flex items-center justify-between gap-4 text-sm text-red-700 dark:text-red-300">
              <span>{catalogError}</span>
              <button
                type="button"
                onClick={loadCatalog}
                className="px-3 py-1 rounded-lg bg-red-600 text-white text-xs font-semibold whitespace-nowrap"
              >
                Retry
              </button>
            </div>
          )}

          {loadingCatalog && opportunities.length === 0 ? (
            <div className="space-y-6" aria-busy="true" aria-label="Loading opportunities">
              <div className="h-56 rounded-2xl bg-neutral-200/70 dark:bg-neutral-900 animate-pulse" />
              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                {[1, 2, 3, 4, 5, 6].map((n) => (
                  <div
                    key={n}
                    className="h-52 rounded-xl bg-neutral-200/60 dark:bg-neutral-900 animate-pulse"
                  />
                ))}
              </div>
            </div>
          ) : activeTab === 'home' ? (
            <DashboardView
              opportunities={dashboardFilteredOpportunities}
              studyMaterials={studyMaterials}
              freelanceGigs={freelanceGigs}
              discoveryStatus={discoveryStatus}
              profile={profile}
              bookmarksMap={bookmarksMap}
              searchQuery={searchQuery}
              onNavigate={navigate}
              onToggleBookmark={handleToggleBookmark}
              onViewDetails={setSelectedOpportunity}
              onAddToCalendar={handleAddToCalendar}
              onExternalClick={(opp) => recordOpportunityClick(opp.id)}
            />
          ) : activeTab === 'ai-studio' ? (
            <AiStudioView
              tokenBalance={normalizeTokenDisplayBalance(profile.utsarangTokens)}
              onTokensUpdated={handleTokensUpdated}
              onShowToast={showToast}
            />
          ) : activeTab === 'student-perks' ? (
            <StudentPerksView onShowToast={showToast} />
          ) : activeTab === 'certifications' ? (
            <CatalogView
              sectionType="certification"
              opportunities={opportunities}
              bookmarksMap={bookmarksMap}
              searchQuery={searchQuery}
              onToggleBookmark={handleToggleBookmark}
              onViewDetails={setSelectedOpportunity}
              onAddToCalendar={handleAddToCalendar}
              onExternalClick={(opp) => recordOpportunityClick(opp.id)}
            />
          ) : activeTab === 'study-materials' ? (
            <StudyMaterialsView
              materials={studyMaterials}
              searchQuery={searchQuery}
              onRateMaterial={handleRateMaterial}
            />
          ) : activeTab === 'roadmaps' ? (
            <RoadmapsView
              opportunities={opportunities}
              studyMaterials={studyMaterials}
              onViewOpportunity={setSelectedOpportunity}
              onShowToast={showToast}
            />
          ) : activeTab === 'quizzes' ? (
            <QuizzesView currentUserId={profile.id} onShowToast={showToast} />
          ) : activeTab === 'typing' ? (
            <TypingGameView
              currentUserId={profile.id}
              studentName={profile.displayName || 'CSE Student'}
              onShowToast={showToast}
            />
          ) : activeTab === 'resume' ? (
            <ResumeAnalyzerView onShowToast={showToast} />
          ) : activeTab === 'interview-prep' ? (
            <InterviewPrepView onShowToast={showToast} />
          ) : activeTab === 'contests' ? (
            <ContestsView
              onShowToast={showToast}
              onRefreshNotifications={loadNotifications}
            />
          ) : activeTab === 'interviews' ? (
            <CatalogView
              sectionType="interview"
              opportunities={opportunities}
              bookmarksMap={bookmarksMap}
              searchQuery={searchQuery}
              onToggleBookmark={handleToggleBookmark}
              onViewDetails={setSelectedOpportunity}
              onAddToCalendar={handleAddToCalendar}
              onExternalClick={(opp) => recordOpportunityClick(opp.id)}
            />
          ) : activeTab === 'meet' ? (
            <StudyMeetView
              profile={profile}
              initialRoomCode={initialMeetCode}
              onClearInitialRoomCode={() => setInitialMeetCode(null)}
              onShowToast={showToast}
            />
          ) : activeTab === 'hackathons' ? (
            <CatalogView
              sectionType="hackathon"
              opportunities={opportunities}
              bookmarksMap={bookmarksMap}
              searchQuery={searchQuery}
              onToggleBookmark={handleToggleBookmark}
              onViewDetails={setSelectedOpportunity}
              onAddToCalendar={handleAddToCalendar}
              onExternalClick={(opp) => recordOpportunityClick(opp.id)}
            />
          ) : activeTab === 'teams' ? (
            <TeamsView
              opportunities={opportunities}
              profile={profile}
              searchQuery={searchQuery}
              onShowToast={showToast}
            />
          ) : activeTab === 'freelance' ? (
            <FreelanceView gigs={freelanceGigs} searchQuery={searchQuery} />
          ) : activeTab === 'events' ? (
            <CatalogView
              sectionType="event"
              opportunities={opportunities}
              bookmarksMap={bookmarksMap}
              searchQuery={searchQuery}
              onToggleBookmark={handleToggleBookmark}
              onViewDetails={setSelectedOpportunity}
              onAddToCalendar={handleAddToCalendar}
              onExternalClick={(opp) => recordOpportunityClick(opp.id)}
            />
          ) : activeTab === 'internships' ? (
            <CatalogView
              sectionType="internship"
              opportunities={opportunities}
              bookmarksMap={bookmarksMap}
              searchQuery={searchQuery}
              onToggleBookmark={handleToggleBookmark}
              onViewDetails={setSelectedOpportunity}
              onAddToCalendar={handleAddToCalendar}
              onExternalClick={(opp) => recordOpportunityClick(opp.id)}
            />
          ) : activeTab === 'bookmarks' ? (
            <BookmarksView
              bookmarks={bookmarks}
              opportunities={opportunities}
              isSignedIn={isAuthenticated}
              onSignIn={handleSignIn}
              onUpdateStatus={handleUpdateBookmarkStatus}
              onRemoveBookmark={handleRemoveBookmark}
              onViewDetails={setSelectedOpportunity}
              onAddToCalendar={handleAddToCalendar}
              onExplore={() => navigate('certifications')}
            />
          ) : activeTab === 'profile' ? (
            <ProfileView
              profile={profile}
              isSignedIn={isAuthenticated}
              onSaveProfile={handleSaveProfile}
              onSignIn={handleSignIn}
            />
          ) : (
            <AdminView
              isSignedIn={isAuthenticated}
              isAdmin={profile.role === 'admin'}
              userEmail={firebaseUser?.email || profile.email}
              onSignIn={handleSignIn}
              onCatalogMutated={loadCatalog}
            />
          )}
        </main>

        {/* Quiet Editorial Footer */}
        <footer className="mt-14 border-t border-neutral-200/80 dark:border-neutral-800 px-4 sm:px-8 py-6 text-xs text-neutral-500 dark:text-neutral-400">
          <div className="max-w-[1280px] mx-auto flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 sm:pr-44">
            <div>
              <strong className="font-display text-neutral-900 dark:text-neutral-200">
                UTSARANG (उत्सरंग)
              </strong>{' '}
              · Har Mauke Ka Apna Rang. Built for CSE B.Tech Students.
            </div>
            <div>
              Always verify final enrollment terms on official provider websites.
            </div>
          </div>
        </footer>
      </div>

      {/* Opportunity Detail Slide-Over */}
      <OpportunityDetailModal
        opportunity={selectedOpportunity}
        isBookmarked={selectedOpportunity ? bookmarksMap.has(selectedOpportunity.id) : false}
        trackingStatus={
          selectedOpportunity
            ? bookmarksMap.get(selectedOpportunity.id)?.trackingStatus
            : undefined
        }
        onClose={() => setSelectedOpportunity(null)}
        onToggleBookmark={handleToggleBookmark}
        onChangeTrackingStatus={(id, status) => handleUpdateBookmarkStatus(id, status)}
        onAddToCalendar={handleAddToCalendar}
        onExternalClick={(opp) => recordOpportunityClick(opp.id)}
      />

      {/* Notifications Drawer */}
      <NotificationsDrawer
        isOpen={notifOpen}
        notifications={notifications}
        onClose={() => setNotifOpen(false)}
        onMarkRead={handleMarkNotificationRead}
        onOpenPreferences={() => navigate('profile')}
      />

      {/* Siri & Gemini AI Assistant Drawer */}
      <AiAssistantDrawer
        onNavigateTab={handleAssistantNavigate}
        onUiAction={handleAssistantUiAction}
        onShowToast={showToast}
      />

      {/* 1,000,000 Tokens Signup Bonus Celebration Modal */}
      <SignupBonusModal
        isOpen={Boolean(signupBonusModal)}
        recipientName={signupBonusModal?.recipientName || profile.displayName || 'Student'}
        bonusTokens={signupBonusModal?.amount ?? SIGNUP_BONUS_UTSARANG_TOKENS}
        onClose={() => setSignupBonusModal(null)}
        onOpenAiStudio={() => {
          setSignupBonusModal(null);
          navigate('ai-studio');
        }}
      />

      {/* Transient Feedback Toast */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-20 right-5 z-50 max-w-sm px-4 py-3 rounded-xl bg-neutral-950 dark:bg-white text-white dark:text-neutral-950 text-xs font-medium shadow-xl border border-neutral-800 dark:border-neutral-200"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
