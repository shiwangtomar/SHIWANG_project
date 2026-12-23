import { useCallback, useEffect, useState, type FormEvent } from 'react';
import {
  CheckCircle,
  Download,
  Eye,
  ExternalLink,
  Link2,
  Plus,
  RefreshCw,
  Save,
  ShieldAlert,
  Trash2,
  X,
} from 'lucide-react';
import {
  createAdminCategory,
  createAdminOpportunity,
  deleteAdminCategory,
  deleteAdminOpportunity,
  fetchAdminOverview,
  fetchAdminStudents,
  triggerAdminDiscovery,
  updateAdminOpportunity,
  updateAdminStudent,
  verifyAdminLink,
  type AdminOverviewPayload,
} from '../../lib/api.ts';
import type {
  AdminStudentRecord,
  AdminStudentsSummary,
  CertificateType,
  DifficultyLevel,
  EventMode,
  OpportunityType,
  RegionScope,
} from '../../types/opportunity.ts';
import {
  CERTIFICATION_CATEGORIES,
  CSE_BRANCHES,
  sanitizeExternalUrl,
} from '../../utils/opportunityLogic.ts';
import { studentsToCsv } from '../../utils/communityLogic.ts';

interface AdminViewProps {
  isSignedIn: boolean;
  isAdmin: boolean;
  userEmail?: string;
  onSignIn: () => void;
  onCatalogMutated: () => void;
}

type AdminTab =
  | 'all'
  | 'students'
  | 'pending'
  | 'verified'
  | 'demo'
  | 'broken'
  | 'expired'
  | 'duplicates'
  | 'jobs'
  | 'categories';

export function AdminView({
  isSignedIn,
  isAdmin,
  userEmail,
  onSignIn,
  onCatalogMutated,
}: AdminViewProps) {
  const [data, setData] = useState<AdminOverviewPayload | null>(null);
  const [students, setStudents] = useState<AdminStudentRecord[]>([]);
  const [studentsSummary, setStudentsSummary] = useState<AdminStudentsSummary | null>(null);
  const [studentSearch, setStudentSearch] = useState('');
  const [studentBranchFilter, setStudentBranchFilter] = useState('all');
  const [studentYearFilter, setStudentYearFilter] = useState('all');
  const [studentCompletenessFilter, setStudentCompletenessFilter] = useState<
    'all' | 'complete' | 'incomplete'
  >('all');
  const [studentAuthFilter, setStudentAuthFilter] = useState<'all' | 'email' | 'google'>('all');
  const [selectedStudent, setSelectedStudent] = useState<AdminStudentRecord | null>(null);
  const [editStudentDraft, setEditStudentDraft] = useState<{
    displayName: string;
    phone: string;
    college: string;
    rollNumber: string;
    city: string;
    branch: string;
    btechYear: number;
    semester: number;
    graduationYear: number;
  } | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<AdminTab>('all');
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);

  // Add Opportunity Form State
  const [formType, setFormType] = useState<OpportunityType>('certification');
  const [formTitle, setFormTitle] = useState('');
  const [formProvider, setFormProvider] = useState('');
  const [formCategory, setFormCategory] = useState<string>(CERTIFICATION_CATEGORIES[0]);
  const [formDescription, setFormDescription] = useState('');
  const [formSkills, setFormSkills] = useState('Python, Machine Learning');
  const [formDifficulty, setFormDifficulty] = useState<DifficultyLevel>('Beginner');
  const [formDuration, setFormDuration] = useState('12 hours');
  const [formFreeLearning, setFormFreeLearning] = useState(true);
  const [formCertType, setFormCertType] = useState<CertificateType>('Free Certificate');
  const [formMode, setFormMode] = useState<EventMode>('Online');
  const [formLocation, setFormLocation] = useState('Online');
  const [formRegion, setFormRegion] = useState<RegionScope>('Global');
  const [formDeadline, setFormDeadline] = useState('');
  const [formPrizePool, setFormPrizePool] = useState('');
  const [formFee, setFormFee] = useState('Free');
  const [formRegUrl, setFormRegUrl] = useState('');
  const [formSrcUrl, setFormSrcUrl] = useState('');

  // Add Category State
  const [newCatName, setNewCatName] = useState('');
  const [newCatType, setNewCatType] = useState<OpportunityType>('certification');
  const [newCatDesc, setNewCatDesc] = useState('');

  const loadOverview = useCallback(async () => {
    if (!isSignedIn || !isAdmin) return;
    setLoading(true);
    setError(null);
    try {
      const [payload, studentsPayload] = await Promise.all([
        fetchAdminOverview(),
        fetchAdminStudents(),
      ]);
      setData(payload);
      setStudents(studentsPayload.students);
      setStudentsSummary(studentsPayload.summary || null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load admin data.');
    } finally {
      setLoading(false);
    }
  }, [isSignedIn, isAdmin]);

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  if (!isSignedIn) {
    return (
      <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-10 max-w-xl mx-auto text-center space-y-4">
        <ShieldAlert className="w-8 h-8 text-indigo-600 dark:text-indigo-400 mx-auto" aria-hidden="true" />
        <h1 className="font-display text-2xl font-bold text-zinc-950 dark:text-zinc-50">
          Admin Console Authentication
        </h1>
        <p className="text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
          Sign in with your authorized administrator Google account to manage opportunities, approve automated weekly discoveries, verify registration links, and monitor engagement analytics.
        </p>
        <button
          type="button"
          onClick={onSignIn}
          className="px-5 py-2.5 rounded-lg bg-indigo-700 hover:bg-indigo-800 text-white text-sm font-semibold transition-colors"
        >
          Sign in with Google
        </button>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-10 max-w-xl mx-auto text-center space-y-3">
        <ShieldAlert className="w-8 h-8 text-amber-600 mx-auto" aria-hidden="true" />
        <h1 className="font-display text-xl font-bold text-zinc-950 dark:text-zinc-50">
          Administrator Access Required
        </h1>
        <p className="text-sm text-zinc-600 dark:text-zinc-400">
          Signed in as <span className="font-mono">{userEmail}</span>. This account has standard student permissions. Contact the UTSARANG platform administrator for curator access.
        </p>
      </div>
    );
  }

  const handleRunDiscovery = async (mode: 'manual_admin' | 'link_check') => {
    setBusyAction(mode);
    setStatusMessage(null);
    setError(null);
    try {
      const { job } = await triggerAdminDiscovery(mode);
      setStatusMessage(
        mode === 'link_check'
          ? `Link & deadline audit completed: ${job.updatedCount} updated, ${job.expiredCount} expired, ${job.brokenLinksFound} links flagged.`
          : `Discovery sync completed (${job.status}): ${job.discoveredCount} new listings added for review, ${job.duplicatesSkipped} duplicates skipped, ${job.updatedCount} updated.`
      );
      await loadOverview();
      onCatalogMutated();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Discovery run failed.');
    } finally {
      setBusyAction(null);
    }
  };

  const handleApproveVerify = async (id: number) => {
    setBusyAction(`approve-${id}`);
    try {
      await updateAdminOpportunity(id, { verificationStatus: 'verified' });
      setStatusMessage('Listing approved and marked as Verified Official.');
      await loadOverview();
      onCatalogMutated();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Approval failed.');
    } finally {
      setBusyAction(null);
    }
  };

  const handleVerifyLink = async (id: number) => {
    setBusyAction(`link-${id}`);
    try {
      const { verification } = await verifyAdminLink(id);
      setStatusMessage(
        `Link verification finished: ${verification.status.toUpperCase()} (HTTP ${verification.httpCode ?? 'N/A'}).`
      );
      await loadOverview();
      onCatalogMutated();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Link check failed.');
    } finally {
      setBusyAction(null);
    }
  };

  const handleDeleteOpp = async (id: number) => {
    setBusyAction(`del-${id}`);
    try {
      await deleteAdminOpportunity(id);
      setStatusMessage('Opportunity removed.');
      await loadOverview();
      onCatalogMutated();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Delete failed.');
    } finally {
      setBusyAction(null);
    }
  };

  const handleCreateOpp = async (e: FormEvent) => {
    e.preventDefault();
    setBusyAction('create');
    setError(null);
    try {
      await createAdminOpportunity({
        type: formType,
        title: formTitle,
        provider: formProvider,
        category: formCategory,
        description: formDescription,
        skills: formSkills,
        difficulty: formDifficulty,
        duration: formDuration,
        isFreeLearning: formFreeLearning,
        certificateType: formCertType,
        certificateAvailable: formCertType !== 'No Certificate' && formCertType !== 'Not Applicable',
        mode: formMode,
        location: formLocation,
        region: formRegion,
        deadline: formDeadline || null,
        prizePool: formPrizePool || null,
        fee: formFee,
        sourcePlatform: formProvider,
        registrationUrl: formRegUrl,
        sourceUrl: formSrcUrl || formRegUrl,
        verificationStatus: 'verified',
      });
      setShowAddModal(false);
      setFormTitle('');
      setFormProvider('');
      setFormDescription('');
      setFormRegUrl('');
      setFormSrcUrl('');
      setStatusMessage('New verified opportunity added to PostgreSQL catalog.');
      await loadOverview();
      onCatalogMutated();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not create opportunity.');
    } finally {
      setBusyAction(null);
    }
  };

  const handleCreateCategory = async (e: FormEvent) => {
    e.preventDefault();
    if (!newCatName.trim()) return;
    setBusyAction('cat-create');
    try {
      await createAdminCategory({
        name: newCatName.trim(),
        opportunityType: newCatType,
        description: newCatDesc.trim(),
      });
      setNewCatName('');
      setNewCatDesc('');
      setStatusMessage('Category created.');
      await loadOverview();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not create category.');
    } finally {
      setBusyAction(null);
    }
  };

  const openStudentDetail = (student: AdminStudentRecord) => {
    setSelectedStudent(student);
    setEditStudentDraft({
      displayName: student.displayName || '',
      phone: student.phone || '',
      college: student.college || '',
      rollNumber: student.rollNumber || '',
      city: student.city || '',
      branch: student.branch || 'CSE (Core)',
      btechYear: student.btechYear ?? 2,
      semester: student.semester ?? 4,
      graduationYear: student.graduationYear ?? new Date().getFullYear() + 2,
    });
  };

  const handleSaveStudentEdit = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedStudent || !editStudentDraft) return;
    setBusyAction('save-student');
    setError(null);
    try {
      await updateAdminStudent(selectedStudent.id, editStudentDraft);
      setStatusMessage(`Updated signup details for ${editStudentDraft.displayName || selectedStudent.email}.`);
      setSelectedStudent(null);
      setEditStudentDraft(null);
      await loadOverview();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update student record.');
    } finally {
      setBusyAction(null);
    }
  };

  const filteredStudents = students.filter((s) => {
    if (studentBranchFilter !== 'all' && (s.branch || '') !== studentBranchFilter) return false;
    if (studentYearFilter !== 'all' && String(s.btechYear ?? '') !== studentYearFilter) return false;
    if (studentCompletenessFilter === 'complete' && !s.profileComplete) return false;
    if (studentCompletenessFilter === 'incomplete' && s.profileComplete) return false;
    if (studentAuthFilter !== 'all' && (s.authProvider || 'email') !== studentAuthFilter) return false;

    const q = studentSearch.trim().toLowerCase();
    if (!q) return true;
    return [
      s.displayName,
      s.email,
      s.phone,
      s.college,
      s.rollNumber,
      s.city,
      s.branch,
      String(s.graduationYear ?? ''),
      ...(s.interests || []),
    ]
      .filter(Boolean)
      .join(' ')
      .toLowerCase()
      .includes(q);
  });

  const filteredOpps = (data?.opportunities || []).filter((o) => {
    if (activeTab === 'pending') return o.verificationStatus === 'pending_review';
    if (activeTab === 'verified') return o.verificationStatus === 'verified' && !o.isDemo;
    if (activeTab === 'demo') return o.isDemo || o.verificationStatus === 'demo';
    if (activeTab === 'broken') return o.linkStatus === 'broken';
    if (activeTab === 'expired') return o.status === 'expired' || o.status === 'closed';
    return true;
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-zinc-950 dark:text-zinc-50 tracking-tight">
            Admin Control Panel
          </h1>
          <p className="text-sm text-zinc-600 dark:text-zinc-400 mt-1">
            Approve automated discoveries, verify official registration links, manage categories, and monitor weekly sync jobs.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            disabled={busyAction !== null}
            onClick={() => handleRunDiscovery('link_check')}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 text-xs font-semibold text-zinc-800 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 whitespace-nowrap disabled:opacity-50"
          >
            <Link2 className="w-4 h-4" aria-hidden="true" />
            <span>{busyAction === 'link_check' ? 'Auditing Links...' : 'Audit Links & Deadlines'}</span>
          </button>

          <button
            type="button"
            disabled={busyAction !== null}
            onClick={() => handleRunDiscovery('manual_admin')}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-zinc-900 hover:bg-zinc-800 dark:bg-zinc-100 dark:hover:bg-zinc-200 text-white dark:text-zinc-950 text-xs font-semibold whitespace-nowrap disabled:opacity-50"
          >
            <RefreshCw
              className={`w-4 h-4 ${busyAction === 'manual_admin' ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
            <span>{busyAction === 'manual_admin' ? 'Running Live Sync...' : 'Run Live Discovery Now'}</span>
          </button>

          <button
            type="button"
            onClick={() => setShowAddModal(true)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-indigo-700 hover:bg-indigo-800 text-white text-xs font-semibold whitespace-nowrap"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>Add Opportunity</span>
          </button>
        </div>
      </div>

      {statusMessage && (
        <div className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900 text-xs font-medium text-emerald-800 dark:text-emerald-300">
          {statusMessage}
        </div>
      )}

      {error && (
        <div className="p-3.5 rounded-xl bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 text-xs font-medium text-red-700 dark:text-red-300">
          {error}
        </div>
      )}

      {/* Analytics Summary Strip */}
      {data && (
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl divide-y sm:divide-y-0 sm:divide-x divide-zinc-200 dark:divide-zinc-800">
          {[
            ['Total', data.analytics.totalOpportunities],
            ['Verified', data.analytics.verifiedCount],
            ['Pending', data.analytics.pendingReviewCount],
            ['Demo', data.analytics.demoCount],
            ['Broken Links', data.analytics.brokenLinksCount],
            ['Expired', data.analytics.expiredCount],
            ['Students', data.analytics.totalUsers],
            ['Clicks / Saves', `${data.analytics.totalClicks}/${data.analytics.totalBookmarks}`],
          ].map(([label, val]) => (
            <div key={String(label)} className="p-4">
              <div className="text-[11px] text-zinc-500 dark:text-zinc-400">{label}</div>
              <div className="font-mono tabular-nums text-lg font-semibold text-zinc-950 dark:text-zinc-50 mt-0.5">
                {val}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Sub-navigation Tabs */}
      <div className="flex flex-wrap items-center gap-1.5 border-b border-zinc-200 dark:border-zinc-800 pb-2">
        {(
          [
            ['all', 'All Listings'],
            ['students', `Students Directory (${students.length})`],
            ['pending', `Pending Approval (${data?.analytics.pendingReviewCount ?? 0})`],
            ['verified', 'Verified'],
            ['demo', 'Demo'],
            ['broken', `Broken Links (${data?.analytics.brokenLinksCount ?? 0})`],
            ['expired', `Expired (${data?.analytics.expiredCount ?? 0})`],
            ['duplicates', `Duplicates (${data?.analytics.duplicateGroupsCount ?? 0})`],
            ['jobs', 'Weekly Jobs'],
            ['categories', 'Categories'],
          ] as Array<[AdminTab, string]>
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setActiveTab(key)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
              activeTab === key
                ? 'bg-indigo-700 text-white dark:bg-indigo-600'
                : 'text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {loading && !data ? (
        <div className="p-10 text-center text-sm text-zinc-500">Loading admin console...</div>
      ) : activeTab === 'students' ? (
        <div className="space-y-4">
          {/* Signup Analytics Breakdown */}
          {studentsSummary && (
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="rounded-xl bg-white dark:bg-zinc-900 border border-indigo-200/80 dark:border-indigo-900/60 p-4">
                <div className="text-[11px] font-semibold text-indigo-700 dark:text-indigo-400">
                  Total Registered Students
                </div>
                <div className="font-mono tabular-nums text-2xl font-bold text-zinc-950 dark:text-white mt-1">
                  {studentsSummary.totalStudents}
                </div>
                <div className="text-[11px] text-zinc-500 mt-0.5">
                  +{studentsSummary.joinedLast7Days} joined in last 7 days
                </div>
              </div>
              <div className="rounded-xl bg-white dark:bg-zinc-900 border border-emerald-200/80 dark:border-emerald-900/60 p-4">
                <div className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
                  Complete Basic Details
                </div>
                <div className="font-mono tabular-nums text-2xl font-bold text-zinc-950 dark:text-white mt-1">
                  {studentsSummary.completeProfiles}
                </div>
                <div className="text-[11px] text-zinc-500 mt-0.5">
                  {studentsSummary.incompleteProfiles} pending full details
                </div>
              </div>
              <div className="rounded-xl bg-white dark:bg-zinc-900 border border-sky-200/80 dark:border-sky-900/60 p-4">
                <div className="text-[11px] font-semibold text-sky-700 dark:text-sky-400">
                  Signup Method Split
                </div>
                <div className="font-mono tabular-nums text-2xl font-bold text-zinc-950 dark:text-white mt-1">
                  {studentsSummary.emailSignups} / {studentsSummary.googleSignups}
                </div>
                <div className="text-[11px] text-zinc-500 mt-0.5">Email vs. Google accounts</div>
              </div>
              <div className="rounded-xl bg-white dark:bg-zinc-900 border border-amber-200/80 dark:border-amber-900/60 p-4">
                <div className="text-[11px] font-semibold text-amber-700 dark:text-amber-400">
                  Active Students (7d)
                </div>
                <div className="font-mono tabular-nums text-2xl font-bold text-zinc-950 dark:text-white mt-1">
                  {studentsSummary.activeLast7Days}
                </div>
                <div className="text-[11px] text-zinc-500 mt-0.5">Recent login tracked</div>
              </div>
            </div>
          )}

          {/* Filter & Export Bar */}
          <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-4 space-y-3">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              <div className="flex-1 max-w-md">
                <label htmlFor="admin-student-search" className="sr-only">
                  Search registered students
                </label>
                <input
                  id="admin-student-search"
                  type="search"
                  value={studentSearch}
                  onChange={(e) => setStudentSearch(e.target.value)}
                  placeholder="Search name, email, college, roll no., phone, city, or interest..."
                  className="w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-xs text-zinc-900 dark:text-zinc-100"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <select
                  aria-label="Filter by branch"
                  value={studentBranchFilter}
                  onChange={(e) => setStudentBranchFilter(e.target.value)}
                  className="px-2.5 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-xs"
                >
                  <option value="all">All Branches</option>
                  {CSE_BRANCHES.map((b) => (
                    <option key={b} value={b}>
                      {b}
                    </option>
                  ))}
                </select>

                <select
                  aria-label="Filter by B.Tech year"
                  value={studentYearFilter}
                  onChange={(e) => setStudentYearFilter(e.target.value)}
                  className="px-2.5 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-xs"
                >
                  <option value="all">All Years</option>
                  <option value="1">1st Year</option>
                  <option value="2">2nd Year</option>
                  <option value="3">3rd Year</option>
                  <option value="4">4th Year</option>
                </select>

                <select
                  aria-label="Filter by profile completeness"
                  value={studentCompletenessFilter}
                  onChange={(e) =>
                    setStudentCompletenessFilter(e.target.value as 'all' | 'complete' | 'incomplete')
                  }
                  className="px-2.5 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-xs"
                >
                  <option value="all">All Profiles</option>
                  <option value="complete">Complete Details</option>
                  <option value="incomplete">Incomplete Details</option>
                </select>

                <select
                  aria-label="Filter by signup method"
                  value={studentAuthFilter}
                  onChange={(e) =>
                    setStudentAuthFilter(e.target.value as 'all' | 'email' | 'google')
                  }
                  className="px-2.5 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-xs"
                >
                  <option value="all">All Auth Methods</option>
                  <option value="email">Email Signup</option>
                  <option value="google">Google Signup</option>
                </select>

                <button
                  type="button"
                  onClick={() => {
                    const csv = studentsToCsv(filteredStudents);
                    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
                    const url = URL.createObjectURL(blob);
                    const a = document.createElement('a');
                    a.href = url;
                    a.download = `utsarang-students-${new Date().toISOString().slice(0, 10)}.csv`;
                    document.body.appendChild(a);
                    a.click();
                    document.body.removeChild(a);
                    URL.revokeObjectURL(url);
                    setStatusMessage(
                      `Exported ${filteredStudents.length} full student signup records to CSV.`
                    );
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-indigo-700 hover:bg-indigo-800 text-white text-xs font-semibold whitespace-nowrap"
                >
                  <Download className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Export Full CSV ({filteredStudents.length})</span>
                </button>
              </div>
            </div>
          </div>

          <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-zinc-200 dark:border-zinc-800 text-zinc-500 dark:text-zinc-400">
                  <th className="py-3 px-4 font-semibold">Student &amp; Auth</th>
                  <th className="py-3 px-4 font-semibold">Phone</th>
                  <th className="py-3 px-4 font-semibold">College &amp; Roll No.</th>
                  <th className="py-3 px-4 font-semibold">City</th>
                  <th className="py-3 px-4 font-semibold">Academic Track</th>
                  <th className="py-3 px-4 font-semibold">Status &amp; Activity</th>
                  <th className="py-3 px-4 font-semibold">Joined / Last Login</th>
                  <th className="py-3 px-4 font-semibold text-right">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
                {filteredStudents.map((student) => (
                  <tr
                    key={student.id}
                    className="hover:bg-zinc-50 dark:hover:bg-zinc-800/40 transition-colors"
                  >
                    <td className="py-3 px-4">
                      <div className="font-semibold text-zinc-950 dark:text-zinc-50">
                        {student.displayName || 'Unnamed Student'}{' '}
                        {student.role === 'admin' && (
                          <span className="text-[10px] font-bold uppercase text-indigo-700 dark:text-indigo-400">
                            · Admin
                          </span>
                        )}
                      </div>
                      <div className="font-mono text-[11px] text-zinc-500 dark:text-zinc-400">
                        {student.email}
                      </div>
                      <div className="text-[10px] font-medium text-zinc-500 mt-0.5">
                        Via {student.authProvider === 'google' ? 'Google Auth' : 'Email Sign-Up'}
                      </div>
                    </td>
                    <td className="py-3 px-4 font-mono tabular-nums whitespace-nowrap text-zinc-700 dark:text-zinc-300">
                      {student.phone || '—'}
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-medium text-zinc-900 dark:text-zinc-100">
                        {student.college || 'Not provided'}
                      </div>
                      <div className="font-mono text-[11px] text-zinc-500 dark:text-zinc-400">
                        Roll: {student.rollNumber || '—'}
                      </div>
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap text-zinc-700 dark:text-zinc-300">
                      {student.city || '—'}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap text-zinc-700 dark:text-zinc-300">
                      <div>
                        Year {student.btechYear ?? '—'} · Sem {student.semester ?? '—'} · Class of{' '}
                        {student.graduationYear ?? '—'}
                      </div>
                      <div className="text-[11px] text-zinc-500 dark:text-zinc-400">
                        {student.branch || 'CSE'} · {student.skillLevel || 'Beginner'}
                      </div>
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <div
                        className={`text-[11px] font-semibold ${
                          student.profileComplete
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : 'text-amber-700 dark:text-amber-400'
                        }`}
                      >
                        {student.profileComplete ? 'Complete Details' : 'Incomplete Details'}
                      </div>
                      <div className="font-mono tabular-nums text-[11px] text-zinc-500 dark:text-zinc-400 mt-0.5">
                        {student.bookmarksCount ?? 0} saves · {student.teamsCount ?? 0} teams ·{' '}
                        {student.quizzesTaken ?? 0} quizzes ({student.quizXp ?? 0} XP)
                      </div>
                    </td>
                    <td className="py-3 px-4 font-mono tabular-nums whitespace-nowrap text-zinc-500 dark:text-zinc-400">
                      <div>Joined: {new Date(student.createdAt).toLocaleDateString('en-IN')}</div>
                      <div className="text-[10px]">
                        Login:{' '}
                        {student.lastLoginAt
                          ? new Date(student.lastLoginAt).toLocaleDateString('en-IN')
                          : '—'}
                      </div>
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => openStudentDetail(student)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-indigo-200 dark:border-indigo-800 text-indigo-700 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 font-semibold"
                      >
                        <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Inspect / Edit</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : activeTab === 'jobs' ? (
        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-zinc-200 dark:border-zinc-800 text-zinc-500 dark:text-zinc-400">
                <th className="py-3 px-4 font-medium">Started</th>
                <th className="py-3 px-4 font-medium">Trigger</th>
                <th className="py-3 px-4 font-medium">Status</th>
                <th className="py-3 px-4 font-medium text-right">Discovered</th>
                <th className="py-3 px-4 font-medium text-right">Updated</th>
                <th className="py-3 px-4 font-medium text-right">Dupes Skipped</th>
                <th className="py-3 px-4 font-medium text-right">Broken</th>
                <th className="py-3 px-4 font-medium">Notes / Sources</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
              {(data?.jobs || []).map((job) => (
                <tr key={job.id}>
                  <td className="py-3 px-4 font-mono tabular-nums whitespace-nowrap text-zinc-700 dark:text-zinc-300">
                    {new Date(job.startedAt).toLocaleString('en-IN')}
                  </td>
                  <td className="py-3 px-4 whitespace-nowrap">{job.triggerType}</td>
                  <td className="py-3 px-4 whitespace-nowrap font-medium">{job.status}</td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums">{job.discoveredCount}</td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums">{job.updatedCount}</td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums">{job.duplicatesSkipped}</td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums">{job.brokenLinksFound}</td>
                  <td className="py-3 px-4 text-zinc-500 dark:text-zinc-400 max-w-md truncate">
                    {job.errorSummary || job.sourcesChecked.join(', ')}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : activeTab === 'categories' ? (
        <div className="space-y-6">
          <form
            onSubmit={handleCreateCategory}
            className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-4 grid grid-cols-1 sm:grid-cols-4 gap-3 items-end"
          >
            <div>
              <label htmlFor="cat-name" className="block text-xs text-zinc-500 mb-1">
                Category Name
              </label>
              <input
                id="cat-name"
                type="text"
                required
                value={newCatName}
                onChange={(e) => setNewCatName(e.target.value)}
                placeholder="e.g. Embedded Systems"
                className="w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-sm"
              />
            </div>
            <div>
              <label htmlFor="cat-type" className="block text-xs text-zinc-500 mb-1">
                Section
              </label>
              <select
                id="cat-type"
                value={newCatType}
                onChange={(e) => setNewCatType(e.target.value as OpportunityType)}
                className="w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-sm"
              >
                <option value="certification">Certification</option>
                <option value="hackathon">Hackathon</option>
                <option value="event">Event</option>
                <option value="internship">Internship</option>
              </select>
            </div>
            <div>
              <label htmlFor="cat-desc" className="block text-xs text-zinc-500 mb-1">
                Short Description
              </label>
              <input
                id="cat-desc"
                type="text"
                value={newCatDesc}
                onChange={(e) => setNewCatDesc(e.target.value)}
                placeholder="Optional description"
                className="w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-sm"
              />
            </div>
            <button
              type="submit"
              disabled={busyAction === 'cat-create'}
              className="px-4 py-2 rounded-lg bg-indigo-700 hover:bg-indigo-800 text-white text-xs font-semibold h-10"
            >
              Add Category
            </button>
          </form>

          <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl divide-y divide-zinc-100 dark:divide-zinc-800">
            {(data?.categories || []).map((cat) => (
              <div key={cat.id} className="flex items-center justify-between px-4 py-3 text-sm">
                <div>
                  <span className="font-medium text-zinc-900 dark:text-zinc-100">{cat.name}</span>
                  <span className="text-xs text-zinc-500 ml-2 capitalize">· {cat.opportunityType}</span>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    await deleteAdminCategory(cat.id);
                    await loadOverview();
                  }}
                  aria-label={`Delete category ${cat.name}`}
                  className="p-1.5 text-zinc-400 hover:text-red-600"
                >
                  <Trash2 className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            ))}
          </div>
        </div>
      ) : activeTab === 'duplicates' ? (
        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-6">
          {(data?.duplicateGroups.length || 0) === 0 ? (
            <p className="text-sm text-zinc-500">
              No duplicate entries detected. Deduplication hashing runs automatically on all imports.
            </p>
          ) : (
            <div className="space-y-4">
              {data?.duplicateGroups.map((group, idx) => (
                <div key={idx} className="p-4 rounded-lg border border-zinc-200 dark:border-zinc-800 space-y-2">
                  <div className="text-xs font-semibold text-amber-700 dark:text-amber-400">
                    Duplicate Group #{idx + 1}
                  </div>
                  {group.map((item) => (
                    <div key={item.id} className="flex items-center justify-between text-xs">
                      <span>
                        #{item.id} · {item.title} ({item.provider})
                      </span>
                      <button
                        type="button"
                        onClick={() => handleDeleteOpp(item.id)}
                        className="text-red-600 hover:underline"
                      >
                        Delete duplicate
                      </button>
                    </div>
                  ))}
                </div>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-zinc-200 dark:border-zinc-800 text-zinc-500 dark:text-zinc-400">
                <th className="py-3 px-4 font-medium">Listing</th>
                <th className="py-3 px-4 font-medium">Type</th>
                <th className="py-3 px-4 font-medium">Verification</th>
                <th className="py-3 px-4 font-medium">Link</th>
                <th className="py-3 px-4 font-medium">Status</th>
                <th className="py-3 px-4 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
              {filteredOpps.map((opp) => (
                <tr key={opp.id} className="hover:bg-zinc-50 dark:hover:bg-zinc-800/40">
                  <td className="py-3 px-4 max-w-xs">
                    <div className="font-medium text-zinc-900 dark:text-zinc-100 truncate">
                      {opp.title}
                    </div>
                    <div className="text-zinc-500 truncate">{opp.provider}</div>
                  </td>
                  <td className="py-3 px-4 capitalize whitespace-nowrap">{opp.type}</td>
                  <td className="py-3 px-4 whitespace-nowrap font-medium">
                    {opp.verificationStatus === 'verified' && !opp.isDemo
                      ? 'Verified Official'
                      : opp.verificationStatus === 'pending_review'
                        ? 'Pending Review'
                        : 'Sample / Demo'}
                  </td>
                  <td className="py-3 px-4 whitespace-nowrap font-mono tabular-nums">
                    {opp.linkStatus} {opp.linkHttpCode ? `(${opp.linkHttpCode})` : ''}
                  </td>
                  <td className="py-3 px-4 whitespace-nowrap capitalize">{opp.status}</td>
                  <td className="py-3 px-4 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-2">
                      {(opp.verificationStatus !== 'verified' || opp.isDemo) && (
                        <button
                          type="button"
                          onClick={() => handleApproveVerify(opp.id)}
                          disabled={busyAction === `approve-${opp.id}`}
                          className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400 font-medium hover:underline"
                        >
                          <CheckCircle className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Verify</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => handleVerifyLink(opp.id)}
                        disabled={busyAction === `link-${opp.id}`}
                        className="text-indigo-700 dark:text-indigo-400 font-medium hover:underline"
                      >
                        Check URL
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteOpp(opp.id)}
                        disabled={busyAction === `del-${opp.id}`}
                        className="text-red-600 dark:text-red-400 hover:underline"
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Add Opportunity Modal */}
      {showAddModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zinc-950/50 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-label="Add new opportunity"
        >
          <form
            onSubmit={handleCreateOpp}
            className="w-full max-w-2xl max-h-[90vh] overflow-y-auto bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-6 space-y-4"
          >
            <div className="flex items-center justify-between pb-3 border-b border-zinc-200 dark:border-zinc-800">
              <h2 className="font-display text-lg font-semibold text-zinc-950 dark:text-zinc-50">
                Add Verified Opportunity
              </h2>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                aria-label="Close add modal"
                className="p-1.5 rounded-lg text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs text-zinc-500 mb-1">Type</label>
                <select
                  value={formType}
                  onChange={(e) => setFormType(e.target.value as OpportunityType)}
                  className="w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 text-sm"
                >
                  <option value="certification">Free Certification</option>
                  <option value="hackathon">Hackathon</option>
                  <option value="event">Technical Event / Workshop</option>
                  <option value="internship">Internship / Program</option>
                </select>
              </div>
              <div>
                <label className="block text-xs text-zinc-500 mb-1">Category</label>
                <input
                  type="text"
                  required
                  value={formCategory}
                  onChange={(e) => setFormCategory(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs text-zinc-500 mb-1">Title *</label>
                <input
                  type="text"
                  required
                  value={formTitle}
                  onChange={(e) => setFormTitle(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs text-zinc-500 mb-1">Provider / Organizer *</label>
                <input
                  type="text"
                  required
                  value={formProvider}
                  onChange={(e) => setFormProvider(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs text-zinc-500 mb-1">Difficulty</label>
                <select
                  value={formDifficulty}
                  onChange={(e) => setFormDifficulty(e.target.value as DifficultyLevel)}
                  className="w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 text-sm"
                >
                  <option value="Beginner">Beginner</option>
                  <option value="Intermediate">Intermediate</option>
                  <option value="Advanced">Advanced</option>
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs text-zinc-500 mb-1">Description *</label>
                <textarea
                  required
                  rows={3}
                  value={formDescription}
                  onChange={(e) => setFormDescription(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs text-zinc-500 mb-1">Official Registration URL *</label>
                <input
                  type="url"
                  required
                  value={formRegUrl}
                  onChange={(e) => setFormRegUrl(e.target.value)}
                  placeholder="https://..."
                  className="w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs text-zinc-500 mb-1">Source URL</label>
                <input
                  type="url"
                  value={formSrcUrl}
                  onChange={(e) => setFormSrcUrl(e.target.value)}
                  placeholder="Defaults to registration URL"
                  className="w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs text-zinc-500 mb-1">Certificate Policy</label>
                <select
                  value={formCertType}
                  onChange={(e) => setFormCertType(e.target.value as CertificateType)}
                  className="w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 text-sm"
                >
                  <option value="Free Certificate">Free Certificate (Provider Confirmed)</option>
                  <option value="Audit Free / Paid Cert">Audit Free / Paid Cert</option>
                  <option value="Paid Certificate">Paid Certificate</option>
                  <option value="No Certificate">No Certificate</option>
                  <option value="Not Applicable">Not Applicable</option>
                </select>
              </div>
              <div>
                <label className="block text-xs text-zinc-500 mb-1">Deadline (optional)</label>
                <input
                  type="date"
                  value={formDeadline}
                  onChange={(e) => setFormDeadline(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs text-zinc-500 mb-1">Mode</label>
                <select
                  value={formMode}
                  onChange={(e) => setFormMode(e.target.value as EventMode)}
                  className="w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 text-sm"
                >
                  <option value="Online">Online</option>
                  <option value="Offline">Offline</option>
                  <option value="Hybrid">Hybrid</option>
                </select>
              </div>
              <div>
                <label className="block text-xs text-zinc-500 mb-1">Region</label>
                <select
                  value={formRegion}
                  onChange={(e) => setFormRegion(e.target.value as RegionScope)}
                  className="w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 text-sm"
                >
                  <option value="India">India</option>
                  <option value="International">International</option>
                  <option value="Global">Global</option>
                </select>
              </div>
              <div>
                <label className="block text-xs text-zinc-500 mb-1">Duration</label>
                <input
                  type="text"
                  value={formDuration}
                  onChange={(e) => setFormDuration(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs text-zinc-500 mb-1">Location / Venue</label>
                <input
                  type="text"
                  value={formLocation}
                  onChange={(e) => setFormLocation(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs text-zinc-500 mb-1">Fee</label>
                <input
                  type="text"
                  value={formFee}
                  onChange={(e) => setFormFee(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs text-zinc-500 mb-1">Verified Prize Pool (optional)</label>
                <input
                  type="text"
                  value={formPrizePool}
                  onChange={(e) => setFormPrizePool(e.target.value)}
                  placeholder="Only if officially confirmed"
                  className="w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs text-zinc-500 mb-1">Skills (comma separated)</label>
                <input
                  type="text"
                  value={formSkills}
                  onChange={(e) => setFormSkills(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 text-sm"
                />
              </div>
              <label className="sm:col-span-2 flex items-center gap-2 text-xs text-zinc-700 dark:text-zinc-300">
                <input
                  type="checkbox"
                  checked={formFreeLearning}
                  onChange={(e) => setFormFreeLearning(e.target.checked)}
                />
                <span>Learning content is confirmed free</span>
              </label>
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-zinc-200 dark:border-zinc-800">
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="px-4 py-2 rounded-lg text-xs font-medium text-zinc-600 hover:bg-zinc-100 dark:hover:bg-zinc-800"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={busyAction === 'create'}
                className="px-5 py-2 rounded-lg bg-indigo-700 hover:bg-indigo-800 text-white text-xs font-semibold"
              >
                {busyAction === 'create' ? 'Publishing...' : 'Publish Verified Listing'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Full Student Signup Details & Edit Modal */}
      {selectedStudent && editStudentDraft && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zinc-950/55 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-label="Student full signup details"
        >
          <form
            onSubmit={handleSaveStudentEdit}
            className="w-full max-w-2xl max-h-[90vh] overflow-y-auto bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-6 space-y-5"
          >
            <div className="flex items-start justify-between pb-3 border-b border-zinc-200 dark:border-zinc-800">
              <div>
                <h2 className="font-display text-lg font-bold text-zinc-950 dark:text-zinc-50">
                  {selectedStudent.displayName || 'Unnamed Student'}
                </h2>
                <p className="font-mono text-xs text-zinc-500">
                  {selectedStudent.email} ·{' '}
                  {selectedStudent.authProvider === 'google' ? 'Google Auth' : 'Email Sign-Up'} · ID
                  #{selectedStudent.id}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setSelectedStudent(null);
                  setEditStudentDraft(null);
                }}
                aria-label="Close student details modal"
                className="p-1.5 rounded-lg text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            {/* Engagement Summary */}
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-center bg-zinc-50 dark:bg-zinc-900 rounded-xl p-3 border border-zinc-200 dark:border-zinc-800 text-xs">
              <div>
                <div className="text-zinc-500">Bookmarks</div>
                <div className="font-mono font-bold">{selectedStudent.bookmarksCount ?? 0}</div>
              </div>
              <div>
                <div className="text-zinc-500">Teams</div>
                <div className="font-mono font-bold">{selectedStudent.teamsCount ?? 0}</div>
              </div>
              <div>
                <div className="text-zinc-500">Quizzes</div>
                <div className="font-mono font-bold">{selectedStudent.quizzesTaken ?? 0}</div>
              </div>
              <div>
                <div className="text-zinc-500">Quiz XP</div>
                <div className="font-mono font-bold text-indigo-700 dark:text-indigo-400">
                  {selectedStudent.quizXp ?? 0}
                </div>
              </div>
              <div>
                <div className="text-zinc-500">Roadmap Steps</div>
                <div className="font-mono font-bold">{selectedStudent.roadmapStepsDone ?? 0}</div>
              </div>
            </div>

            {/* Editable Basic Signup Fields */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-xs">
              <div>
                <label className="block text-zinc-500 mb-1">Full Name</label>
                <input
                  type="text"
                  value={editStudentDraft.displayName}
                  onChange={(e) =>
                    setEditStudentDraft({ ...editStudentDraft, displayName: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 text-sm"
                />
              </div>
              <div>
                <label className="block text-zinc-500 mb-1">Phone Number</label>
                <input
                  type="text"
                  value={editStudentDraft.phone}
                  onChange={(e) =>
                    setEditStudentDraft({ ...editStudentDraft, phone: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 text-sm"
                />
              </div>
              <div>
                <label className="block text-zinc-500 mb-1">College / University</label>
                <input
                  type="text"
                  value={editStudentDraft.college}
                  onChange={(e) =>
                    setEditStudentDraft({ ...editStudentDraft, college: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 text-sm"
                />
              </div>
              <div>
                <label className="block text-zinc-500 mb-1">Roll / Enrollment Number</label>
                <input
                  type="text"
                  value={editStudentDraft.rollNumber}
                  onChange={(e) =>
                    setEditStudentDraft({ ...editStudentDraft, rollNumber: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 text-sm"
                />
              </div>
              <div>
                <label className="block text-zinc-500 mb-1">City / State</label>
                <input
                  type="text"
                  value={editStudentDraft.city}
                  onChange={(e) =>
                    setEditStudentDraft({ ...editStudentDraft, city: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 text-sm"
                />
              </div>
              <div>
                <label className="block text-zinc-500 mb-1">Branch</label>
                <select
                  value={editStudentDraft.branch}
                  onChange={(e) =>
                    setEditStudentDraft({ ...editStudentDraft, branch: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 text-sm"
                >
                  {CSE_BRANCHES.map((b) => (
                    <option key={b} value={b}>
                      {b}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-3 gap-2 sm:col-span-2">
                <div>
                  <label className="block text-zinc-500 mb-1">B.Tech Year</label>
                  <input
                    type="number"
                    min={1}
                    max={4}
                    value={editStudentDraft.btechYear}
                    onChange={(e) =>
                      setEditStudentDraft({
                        ...editStudentDraft,
                        btechYear: Number(e.target.value),
                      })
                    }
                    className="w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-zinc-500 mb-1">Semester</label>
                  <input
                    type="number"
                    min={1}
                    max={8}
                    value={editStudentDraft.semester}
                    onChange={(e) =>
                      setEditStudentDraft({
                        ...editStudentDraft,
                        semester: Number(e.target.value),
                      })
                    }
                    className="w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-zinc-500 mb-1">Graduation Year</label>
                  <input
                    type="number"
                    min={2024}
                    max={2034}
                    value={editStudentDraft.graduationYear}
                    onChange={(e) =>
                      setEditStudentDraft({
                        ...editStudentDraft,
                        graduationYear: Number(e.target.value),
                      })
                    }
                    className="w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 text-sm"
                  />
                </div>
              </div>
            </div>

            {/* Additional Signup Metadata Readout */}
            <div className="space-y-2 pt-3 border-t border-zinc-200 dark:border-zinc-800 text-xs text-zinc-600 dark:text-zinc-300">
              <div>
                <strong>Interests:</strong>{' '}
                {(selectedStudent.interests || []).length > 0
                  ? selectedStudent.interests.join(', ')
                  : 'None selected'}
              </div>
              <div>
                <strong>Preferred Opportunities:</strong>{' '}
                {(selectedStudent.preferredTypes || []).length > 0
                  ? selectedStudent.preferredTypes!.join(', ')
                  : 'All'}
              </div>
              {selectedStudent.bio && (
                <div>
                  <strong>Bio:</strong> {selectedStudent.bio}
                </div>
              )}
              <div className="flex flex-wrap items-center gap-4 pt-1">
                {selectedStudent.githubUrl && (
                  <a
                    href={sanitizeExternalUrl(selectedStudent.githubUrl)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-indigo-700 dark:text-indigo-400 hover:underline font-medium"
                  >
                    <span>GitHub Profile</span>
                    <ExternalLink className="w-3 h-3" aria-hidden="true" />
                  </a>
                )}
                {selectedStudent.linkedinUrl && (
                  <a
                    href={sanitizeExternalUrl(selectedStudent.linkedinUrl)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-indigo-700 dark:text-indigo-400 hover:underline font-medium"
                  >
                    <span>LinkedIn Profile</span>
                    <ExternalLink className="w-3 h-3" aria-hidden="true" />
                  </a>
                )}
              </div>
              <div className="font-mono text-[11px] text-zinc-500 pt-1">
                Registered: {new Date(selectedStudent.createdAt).toLocaleString('en-IN')} · Last
                Login:{' '}
                {selectedStudent.lastLoginAt
                  ? new Date(selectedStudent.lastLoginAt).toLocaleString('en-IN')
                  : 'Never recorded'}
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-zinc-200 dark:border-zinc-800">
              <button
                type="button"
                onClick={() => {
                  setSelectedStudent(null);
                  setEditStudentDraft(null);
                }}
                className="px-4 py-2 rounded-lg text-xs font-medium text-zinc-600 hover:bg-zinc-100 dark:hover:bg-zinc-800"
              >
                Close
              </button>
              <button
                type="submit"
                disabled={busyAction === 'save-student'}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-indigo-700 hover:bg-indigo-800 text-white text-xs font-semibold"
              >
                <Save className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{busyAction === 'save-student' ? 'Saving...' : 'Save Student Info'}</span>
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
