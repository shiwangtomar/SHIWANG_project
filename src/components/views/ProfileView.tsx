import { useEffect, useState, type FormEvent } from 'react';
import { BellRing, Check, IdCard, Save, UserCheck } from 'lucide-react';
import type {
  DifficultyLevel,
  OpportunityType,
  StudentProfile,
} from '../../types/opportunity.ts';
import {
  CSE_BRANCHES,
  TECHNICAL_INTERESTS,
} from '../../utils/opportunityLogic.ts';
import { isBasicProfileComplete } from '../../utils/communityLogic.ts';

interface ProfileViewProps {
  profile: StudentProfile;
  isSignedIn: boolean;
  onSaveProfile: (next: StudentProfile) => Promise<void>;
  onSignIn: () => void;
}

const OPPORTUNITY_TYPE_OPTIONS: Array<{ value: OpportunityType; label: string }> = [
  { value: 'certification', label: 'Free Certifications' },
  { value: 'hackathon', label: 'Hackathons' },
  { value: 'event', label: 'Technical Events & Workshops' },
  { value: 'internship', label: 'Internships & Mentorships' },
];

export function ProfileView({
  profile,
  isSignedIn,
  onSaveProfile,
  onSignIn,
}: ProfileViewProps) {
  const [draft, setDraft] = useState<StudentProfile>(profile);
  const [saving, setSaving] = useState(false);
  const [savedBanner, setSavedBanner] = useState<string | null>(null);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [pushMessage, setPushMessage] = useState<string | null>(null);

  useEffect(() => {
    setDraft(profile);
  }, [profile]);

  const toggleInterest = (interest: string) => {
    setDraft((prev) => ({
      ...prev,
      interests: prev.interests.includes(interest)
        ? prev.interests.filter((i) => i !== interest)
        : [...prev.interests, interest],
    }));
  };

  const togglePreferredType = (type: OpportunityType) => {
    setDraft((prev) => ({
      ...prev,
      preferredTypes: prev.preferredTypes.includes(type)
        ? prev.preferredTypes.filter((t) => t !== type)
        : [...prev.preferredTypes, type],
    }));
  };

  const applyYear2AimlPreset = () => {
    setDraft((prev) => ({
      ...prev,
      btechYear: 2,
      semester: 4,
      branch: 'CSE (AI & ML)',
      skillLevel: 'Beginner',
      interests: ['AI & Machine Learning', 'Python', 'DSA & Competitive Programming', 'Generative AI'],
      preferredTypes: ['certification', 'hackathon', 'event'],
    }));
  };

  const handleEnableBrowserPush = async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      setPushMessage('Browser push notifications are not supported in this browser.');
      return;
    }
    try {
      const permission = await Notification.requestPermission();
      if (permission === 'granted') {
        setDraft((prev) => ({ ...prev, browserPushEnabled: true }));
        setPushMessage('Browser push notifications enabled for deadline and weekly alerts.');
      } else {
        setDraft((prev) => ({ ...prev, browserPushEnabled: false }));
        setPushMessage('Browser notification permission was declined.');
      }
    } catch {
      setPushMessage('Could not request notification permission in this context.');
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSavedBanner(null);
    setErrorBanner(null);
    try {
      await onSaveProfile({ ...draft, onboardingCompleted: true });
      setSavedBanner(
        isSignedIn
          ? 'Student basic details and preferences saved to your UTSARANG account.'
          : 'Preferences saved locally.'
      );
    } catch (err) {
      setErrorBanner(
        err instanceof Error ? err.message : 'Could not save your profile details. Please check your inputs.'
      );
    } finally {
      setSaving(false);
    }
  };

  const detailsComplete = isBasicProfileComplete(draft);

  return (
    <form onSubmit={handleSubmit} className="space-y-8 max-w-4xl">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-950 dark:text-white tracking-tight">
            Student Profile &amp; Basic Details
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Keep your basic student information up to date for admin verification, hackathon team
            collaboration, and personalized CSE recommendations.
          </p>
        </div>

        <button
          type="button"
          onClick={applyYear2AimlPreset}
          className="px-3.5 py-2 rounded-xl border border-indigo-200 dark:border-indigo-800 bg-indigo-50/70 dark:bg-indigo-950/40 text-xs font-semibold text-indigo-800 dark:text-indigo-300 hover:bg-indigo-100 dark:hover:bg-indigo-950 whitespace-nowrap self-start sm:self-auto"
        >
          Apply Preset: 2nd Year CSE AIML
        </button>
      </div>

      {!isSignedIn && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800">
          <div className="text-xs text-zinc-600 dark:text-zinc-400">
            <strong className="text-zinc-900 dark:text-zinc-100">Guest Personalization Mode:</strong>{' '}
            Sign in to save your student details to PostgreSQL.
          </div>
          <button
            type="button"
            onClick={onSignIn}
            className="px-4 py-2 rounded-lg bg-indigo-700 hover:bg-indigo-800 text-white text-xs font-semibold whitespace-nowrap shrink-0"
          >
            Sign in with Google
          </button>
        </div>
      )}

      {errorBanner && (
        <div
          role="alert"
          className="p-3.5 rounded-xl bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 text-xs font-medium text-red-700 dark:text-red-300"
        >
          {errorBanner}
        </div>
      )}

      {savedBanner && (
        <div
          role="status"
          className="flex items-center gap-2 p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900 text-xs font-medium text-emerald-800 dark:text-emerald-300"
        >
          <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{savedBanner}</span>
        </div>
      )}

      {/* Basic Student Details (Accessible by Platform Admin) */}
      <section className="overflow-hidden bg-white dark:bg-[#111113] border border-neutral-200/90 dark:border-neutral-800 rounded-2xl">
        <div className="p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-neutral-100 dark:border-neutral-800">
            <div className="flex items-center gap-2">
              <IdCard className="w-4 h-4 text-neutral-700 dark:text-neutral-300" aria-hidden="true" />
              <h2 className="font-display text-lg font-bold text-neutral-950 dark:text-white">
                Basic Student Details
              </h2>
            </div>
            <span
              className={`text-xs font-semibold ${
                detailsComplete
                  ? 'text-emerald-700 dark:text-emerald-400'
                  : 'text-amber-700 dark:text-amber-400'
              }`}
            >
              {detailsComplete
                ? 'Basic details verified & complete'
                : 'Required fields pending — visible to Admin'}
            </span>
          </div>

          <p className="text-xs text-slate-500 dark:text-slate-400">
            Phone number, roll number, and email are strictly accessible only to you and verified
            UTSARANG administrators. Only your name, college, branch, year, and GitHub/LinkedIn are
            shown to hackathon teammates.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="prof-display-name"
                className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1"
              >
                Full Name *
              </label>
              <input
                id="prof-display-name"
                type="text"
                required
                value={draft.displayName || ''}
                onChange={(e) => setDraft((p) => ({ ...p, displayName: e.target.value }))}
                placeholder="e.g. Aarav Sharma"
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100"
              />
            </div>

            <div>
              <label
                htmlFor="prof-phone"
                className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1"
              >
                Phone Number *
              </label>
              <input
                id="prof-phone"
                type="tel"
                required
                value={draft.phone || ''}
                onChange={(e) => setDraft((p) => ({ ...p, phone: e.target.value }))}
                placeholder="+91 98765 43210"
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100"
              />
            </div>

            <div className="sm:col-span-2">
              <label
                htmlFor="prof-college"
                className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1"
              >
                College / University Name *
              </label>
              <input
                id="prof-college"
                type="text"
                required
                value={draft.college || ''}
                onChange={(e) => setDraft((p) => ({ ...p, college: e.target.value }))}
                placeholder="e.g. NIT Trichy / AKTU / VIT Vellore"
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100"
              />
            </div>

            <div>
              <label
                htmlFor="prof-roll"
                className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1"
              >
                Roll / Enrollment Number *
              </label>
              <input
                id="prof-roll"
                type="text"
                required
                value={draft.rollNumber || ''}
                onChange={(e) => setDraft((p) => ({ ...p, rollNumber: e.target.value }))}
                placeholder="e.g. 22CSE104"
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100"
              />
            </div>

            <div>
              <label
                htmlFor="prof-city"
                className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1"
              >
                City / State *
              </label>
              <input
                id="prof-city"
                type="text"
                required
                value={draft.city || ''}
                onChange={(e) => setDraft((p) => ({ ...p, city: e.target.value }))}
                placeholder="e.g. Lucknow, UP"
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100"
              />
            </div>

            <div>
              <label
                htmlFor="prof-github"
                className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1"
              >
                GitHub Profile URL (Optional)
              </label>
              <input
                id="prof-github"
                type="url"
                value={draft.githubUrl || ''}
                onChange={(e) => setDraft((p) => ({ ...p, githubUrl: e.target.value }))}
                placeholder="https://github.com/username"
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100"
              />
            </div>

            <div>
              <label
                htmlFor="prof-linkedin"
                className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1"
              >
                LinkedIn Profile URL (Optional)
              </label>
              <input
                id="prof-linkedin"
                type="url"
                value={draft.linkedinUrl || ''}
                onChange={(e) => setDraft((p) => ({ ...p, linkedinUrl: e.target.value }))}
                placeholder="https://linkedin.com/in/username"
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100"
              />
            </div>

            <div className="sm:col-span-2">
              <label
                htmlFor="prof-bio"
                className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1"
              >
                Short Bio / Skills Summary (Optional)
              </label>
              <textarea
                id="prof-bio"
                rows={2}
                value={draft.bio || ''}
                onChange={(e) => setDraft((p) => ({ ...p, bio: e.target.value }))}
                placeholder="Tell teammates about your favorite stack, past hackathon projects, or freelance skills..."
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Academic & Track Onboarding */}
      <section className="bg-white/95 dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-6">
        <div className="flex items-center gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
          <UserCheck className="w-4 h-4 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
          <h2 className="font-display text-lg font-semibold text-slate-950 dark:text-white">
            Academic Background &amp; Technical Track
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label htmlFor="prof-year" className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">
              Current B.Tech Year
            </label>
            <select
              id="prof-year"
              value={draft.btechYear}
              onChange={(e) => {
                const yr = Number(e.target.value);
                setDraft((p) => ({ ...p, btechYear: yr, semester: yr * 2 }));
              }}
              className="w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-sm text-zinc-900 dark:text-zinc-100"
            >
              <option value={1}>1st Year</option>
              <option value={2}>2nd Year</option>
              <option value={3}>3rd Year</option>
              <option value={4}>4th Year</option>
            </select>
          </div>

          <div>
            <label htmlFor="prof-sem" className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">
              Semester
            </label>
            <select
              id="prof-sem"
              value={draft.semester}
              onChange={(e) => setDraft((p) => ({ ...p, semester: Number(e.target.value) }))}
              className="w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-sm text-zinc-900 dark:text-zinc-100"
            >
              {[1, 2, 3, 4, 5, 6, 7, 8].map((sem) => (
                <option key={sem} value={sem}>
                  Semester {sem}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="prof-branch" className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">
              Branch / Specialization
            </label>
            <select
              id="prof-branch"
              value={draft.branch}
              onChange={(e) => setDraft((p) => ({ ...p, branch: e.target.value }))}
              className="w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-sm text-zinc-900 dark:text-zinc-100"
            >
              {CSE_BRANCHES.map((branch) => (
                <option key={branch} value={branch}>
                  {branch}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="prof-skill" className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">
              Current Skill Level
            </label>
            <select
              id="prof-skill"
              value={draft.skillLevel}
              onChange={(e) =>
                setDraft((p) => ({ ...p, skillLevel: e.target.value as DifficultyLevel }))
              }
              className="w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-sm text-zinc-900 dark:text-zinc-100"
            >
              <option value="Beginner">Beginner</option>
              <option value="Intermediate">Intermediate</option>
              <option value="Advanced">Advanced</option>
            </select>
          </div>
        </div>

        {/* Technical Interests */}
        <div>
          <span className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-2">
            Technical Interests (Select all relevant)
          </span>
          <div className="flex flex-wrap gap-2">
            {TECHNICAL_INTERESTS.map((interest) => {
              const selected = draft.interests.includes(interest);
              return (
                <button
                  key={interest}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => toggleInterest(interest)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap ${
                    selected
                      ? 'bg-indigo-700 text-white border-indigo-700 dark:bg-indigo-600 dark:border-indigo-600'
                      : 'bg-zinc-50 dark:bg-zinc-950 text-zinc-700 dark:text-zinc-300 border-zinc-200 dark:border-zinc-700 hover:bg-zinc-100 dark:hover:bg-zinc-800'
                  }`}
                >
                  {interest}
                </button>
              );
            })}
          </div>
        </div>

        {/* Preferred Opportunity Types */}
        <div>
          <span className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-2">
            Preferred Opportunity Types
          </span>
          <div className="flex flex-wrap gap-2">
            {OPPORTUNITY_TYPE_OPTIONS.map((opt) => {
              const selected = draft.preferredTypes.includes(opt.value);
              return (
                <button
                  key={opt.value}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => togglePreferredType(opt.value)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap ${
                    selected
                      ? 'bg-indigo-700 text-white border-indigo-700 dark:bg-indigo-600 dark:border-indigo-600'
                      : 'bg-zinc-50 dark:bg-zinc-950 text-zinc-700 dark:text-zinc-300 border-zinc-200 dark:border-zinc-700 hover:bg-zinc-100 dark:hover:bg-zinc-800'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Notification Preferences */}
      <section className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-6 space-y-5">
        <div className="flex items-center justify-between gap-4 pb-3 border-b border-zinc-100 dark:border-zinc-800">
          <div className="flex items-center gap-2">
            <BellRing className="w-4 h-4 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
            <h2 className="font-display text-lg font-semibold text-zinc-950 dark:text-zinc-50">
              Notification &amp; Weekly Digest Preferences
            </h2>
          </div>

          <button
            type="button"
            onClick={handleEnableBrowserPush}
            className="px-3 py-1.5 rounded-lg border border-zinc-300 dark:border-zinc-700 text-xs font-medium text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 whitespace-nowrap"
          >
            {draft.browserPushEnabled ? 'Browser Push Enabled' : 'Enable Browser Push'}
          </button>
        </div>

        {pushMessage && (
          <p className="text-xs text-indigo-700 dark:text-indigo-400">{pushMessage}</p>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-sm">
          {(
            [
              ['notifyNewCerts', 'New free certification alerts'],
              ['notifyHackathons', 'Hackathon registration alerts'],
              ['notifyEvents', 'Technical event & workshop reminders'],
              ['notifyDeadlines', 'Upcoming registration deadline reminders'],
              ['notifyWeeklyDigest', 'Weekly Monday 8:00 AM IST opportunity digest'],
              ['notifySavedUpdates', 'Updates on saved / bookmarked opportunities'],
              ['emailNotifications', 'Receive alerts via email digest'],
            ] as const
          ).map(([field, label]) => (
            <label
              key={field}
              className="flex items-center gap-3 p-3 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-950/40 cursor-pointer"
            >
              <input
                type="checkbox"
                checked={draft[field]}
                onChange={(e) =>
                  setDraft((prev) => ({ ...prev, [field]: e.target.checked }))
                }
                className="w-4 h-4 rounded border-zinc-300 text-indigo-700 focus:ring-indigo-600"
              />
              <span className="text-xs font-medium text-zinc-800 dark:text-zinc-200">
                {label}
              </span>
            </label>
          ))}
        </div>
      </section>

      <div className="flex items-center justify-end gap-3">
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 px-6 py-2.5 rounded-lg bg-indigo-700 hover:bg-indigo-800 dark:bg-indigo-600 dark:hover:bg-indigo-500 text-white text-sm font-semibold transition-colors disabled:opacity-60"
        >
          <Save className="w-4 h-4" aria-hidden="true" />
          <span>{saving ? 'Saving...' : 'Save Preferences'}</span>
        </button>
      </div>
    </form>
  );
}
