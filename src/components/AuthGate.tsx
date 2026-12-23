import { useState, type FormEvent } from 'react';
import {
  ArrowRight,
  Eye,
  EyeOff,
  Loader2,
  Moon,
  Sun,
} from 'lucide-react';
import type { DifficultyLevel, StudentProfile } from '../types/opportunity.ts';
import { CSE_BRANCHES } from '../utils/opportunityLogic.ts';
import { loginStudent, signUpStudent } from '../lib/api.ts';
import { FEATURE_PHOTO_ALBUMS } from '../utils/featureSlidesData.ts';
import { FeaturePhotoSlider } from './FeaturePhotoSlider.tsx';

interface AuthGateProps {
  isDark: boolean;
  onToggleTheme: () => void;
  onGoogleSignIn: () => Promise<void>;
  onEmailAuthSuccess: (
    profile: StudentProfile,
    isNewAccount: boolean,
    signupBonusAwarded?: number
  ) => void;
}

export function AuthGate({
  isDark,
  onToggleTheme,
  onGoogleSignIn,
  onEmailAuthSuccess,
}: AuthGateProps) {
  const [mode, setMode] = useState<'signup' | 'signin'>('signup');

  // Sign Up fields (includes Student Basic Details)
  const [displayName, setDisplayName] = useState('');
  const [phone, setPhone] = useState('');
  const [college, setCollege] = useState('');
  const [rollNumber, setRollNumber] = useState('');
  const [city, setCity] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [btechYear, setBtechYear] = useState<number>(2);
  const [graduationYear, setGraduationYear] = useState<number>(new Date().getFullYear() + 2);
  const [branch, setBranch] = useState<string>('CSE (AI & ML)');
  const [skillLevel, setSkillLevel] = useState<DifficultyLevel>('Beginner');
  const [githubUrl, setGithubUrl] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const switchMode = (nextMode: 'signup' | 'signin') => {
    setMode(nextMode);
    setErrorMessage(null);
  };

  const handleGoogleClick = async () => {
    setErrorMessage(null);
    setGoogleLoading(true);
    try {
      await onGoogleSignIn();
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Google sign-in was cancelled or failed.'
      );
    } finally {
      setGoogleLoading(false);
    }
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMessage(null);

    const trimmedEmail = email.trim().toLowerCase();
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (mode === 'signup') {
      const trimmedName = displayName.trim();
      const trimmedPhone = phone.trim();
      const trimmedCollege = college.trim();
      const trimmedRoll = rollNumber.trim();
      const trimmedCity = city.trim();

      if (trimmedName.length < 2) {
        setErrorMessage('Please enter your full name (at least 2 characters).');
        return;
      }
      if (trimmedPhone.replace(/\D/g, '').length < 7) {
        setErrorMessage('Please enter a valid mobile/phone number (at least 7 digits).');
        return;
      }
      if (trimmedCollege.length < 2) {
        setErrorMessage('Please enter your college or university name.');
        return;
      }
      if (trimmedRoll.length < 2) {
        setErrorMessage('Please enter your college roll or enrollment number.');
        return;
      }
      if (trimmedCity.length < 2) {
        setErrorMessage('Please enter your city or state.');
        return;
      }
      if (!emailPattern.test(trimmedEmail)) {
        setErrorMessage('Please enter a valid student or personal email address.');
        return;
      }
      if (password.length < 8) {
        setErrorMessage('Password must be at least 8 characters long.');
        return;
      }

      setSubmitting(true);
      try {
        const { profile, signupBonusAwarded } = await signUpStudent({
          displayName: trimmedName,
          email: trimmedEmail,
          password,
          phone: trimmedPhone,
          college: trimmedCollege,
          rollNumber: trimmedRoll,
          city: trimmedCity,
          btechYear,
          semester: Math.min(8, Math.max(1, btechYear * 2)),
          graduationYear,
          branch,
          skillLevel,
          ...(githubUrl.trim() ? { githubUrl: githubUrl.trim() } : {}),
        });
        onEmailAuthSuccess(profile, true, signupBonusAwarded);
      } catch (err) {
        setErrorMessage(
          err instanceof Error ? err.message : 'Unable to create your account right now.'
        );
      } finally {
        setSubmitting(false);
      }
    } else {
      if (!emailPattern.test(trimmedEmail)) {
        setErrorMessage('Please enter a valid email address.');
        return;
      }
      if (!password) {
        setErrorMessage('Please enter your password.');
        return;
      }

      setSubmitting(true);
      try {
        const { profile } = await loginStudent({
          email: trimmedEmail,
          password,
        });
        onEmailAuthSuccess(profile, false);
      } catch (err) {
        setErrorMessage(
          err instanceof Error ? err.message : 'Invalid email or password.'
        );
      } finally {
        setSubmitting(false);
      }
    }
  };

  const inputCls =
    'w-full px-3 py-2 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-neutral-50/70 dark:bg-neutral-950 text-sm text-neutral-950 dark:text-neutral-50 placeholder:text-neutral-400 focus:outline-none focus:ring-2 focus:ring-neutral-900 dark:focus:ring-neutral-200 focus:bg-white dark:focus:bg-neutral-950 transition-colors';

  return (
    <div className="min-h-screen flex flex-col utsarang-canvas text-neutral-950 dark:text-neutral-50">
      {/* Minimal Architectural Header */}
      <header className="h-16 px-4 sm:px-8 border-b border-neutral-200/80 dark:border-neutral-800/80 bg-[#f8f8f7]/90 dark:bg-[#0a0a0b]/90 backdrop-blur-md">
        <div className="max-w-[1200px] h-full mx-auto flex items-center justify-between gap-4">
          <div className="flex items-baseline gap-2.5">
            <span className="font-display text-lg font-bold tracking-tight text-neutral-950 dark:text-white whitespace-nowrap">
              UTSARANG
            </span>
            <span className="font-devanagari text-xs font-medium text-neutral-500 dark:text-neutral-400 whitespace-nowrap">
              उत्सरंग
            </span>
            <span className="hidden sm:inline text-xs text-neutral-500 dark:text-neutral-400 pl-2.5 border-l border-neutral-200 dark:border-neutral-800">
              Har Mauke Ka Apna Rang.
            </span>
          </div>

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
            className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#111113] text-xs font-medium text-neutral-700 dark:text-neutral-300 hover:border-neutral-400 dark:hover:border-neutral-600 transition-colors"
          >
            {isDark ? (
              <>
                <Sun className="w-3.5 h-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">Light</span>
              </>
            ) : (
              <>
                <Moon className="w-3.5 h-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">Dark</span>
              </>
            )}
          </button>
        </div>
      </header>

      {/* Main Split Access Gate */}
      <main className="flex-1 w-full max-w-[1200px] mx-auto px-4 sm:px-8 py-8 sm:py-12 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
        {/* Left Editorial Overview */}
        <section className="lg:col-span-7 space-y-6 order-2 lg:order-1">
          <div className="space-y-3.5">
            <p className="text-[11px] font-mono uppercase tracking-[0.16em] text-neutral-500 dark:text-neutral-400">
              CSE B.Tech Career &amp; Student Perks Studio
            </p>
            <h1 className="font-display text-3xl sm:text-4xl lg:text-[2.75rem] font-bold tracking-[-0.025em] text-neutral-950 dark:text-white leading-[1.08] text-balance">
              Every verified CSE opportunity, student AI &amp; cloud credit, and free study library—in one calm studio.
            </h1>
            <p className="text-sm sm:text-base text-neutral-600 dark:text-neutral-400 leading-relaxed max-w-2xl">
              Create your student workspace to unlock $5,000+ in verified AI model &amp; server perks
              with complete setup guides and Reddit tips, free certifications, live coding contests,
              AI resume reviews, and 1-hour free Study Meet rooms.
            </p>
          </div>

          {/* Framed Slideable Editorial Showcase */}
          <FeaturePhotoSlider
            slides={FEATURE_PHOTO_ALBUMS.auth}
            variant="hero"
            heading="UTSARANG Platform & Campus Photo Slideshow"
            className="aspect-[16/9]"
          />

          {/* 4-Pillar Architectural Capability Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="rounded-xl p-4 border border-neutral-200/90 dark:border-neutral-800 bg-white dark:bg-[#111113] space-y-1">
              <div className="text-xs font-mono uppercase tracking-wider text-neutral-400 dark:text-neutral-500">
                01 · Student Perks &amp; Reddit
              </div>
              <div className="text-sm font-semibold text-neutral-950 dark:text-white">
                AI Models, Cloud Servers &amp; Free Credits
              </div>
              <p className="text-xs text-neutral-600 dark:text-neutral-400 leading-relaxed">
                Complete claim &amp; setup guides for GitHub Pack, Oracle ARM VPS, Azure $100, free paid-model APIs &amp; Reddit lookup.
              </p>
            </div>

            <div className="rounded-xl p-4 border border-neutral-200/90 dark:border-neutral-800 bg-white dark:bg-[#111113] space-y-1">
              <div className="text-xs font-mono uppercase tracking-wider text-neutral-400 dark:text-neutral-500">
                02 · Verified Learning
              </div>
              <div className="text-sm font-semibold text-neutral-950 dark:text-white">
                Free Certifications &amp; Study Library
              </div>
              <p className="text-xs text-neutral-600 dark:text-neutral-400 leading-relaxed">
                15 CSE tracks, Striver DSA sheets, OSTEP, MIT/CMU lectures with strict free-certificate clarity.
              </p>
            </div>

            <div className="rounded-xl p-4 border border-neutral-200/90 dark:border-neutral-800 bg-white dark:bg-[#111113] space-y-1">
              <div className="text-xs font-mono uppercase tracking-wider text-neutral-400 dark:text-neutral-500">
                03 · Placements &amp; Contests
              </div>
              <div className="text-sm font-semibold text-neutral-950 dark:text-white">
                AI Resume Audit, Aptitude &amp; Alerts
              </div>
              <p className="text-xs text-neutral-600 dark:text-neutral-400 leading-relaxed">
                ATS scoring, timed aptitude mocks, interview Q&amp;A, online drives, and Codeforces/LeetCode/CodeChef alerts.
              </p>
            </div>

            <div className="rounded-xl p-4 border border-neutral-200/90 dark:border-neutral-800 bg-white dark:bg-[#111113] space-y-1">
              <div className="text-xs font-mono uppercase tracking-wider text-neutral-400 dark:text-neutral-500">
                04 · Live Collaboration
              </div>
              <div className="text-sm font-semibold text-neutral-950 dark:text-white">
                Hackathons, Teams &amp; 1-Hr Study Meet
              </div>
              <p className="text-xs text-neutral-600 dark:text-neutral-400 leading-relaxed">
                Devfolio/SIH/MLH discovery, team formation rooms, freelance projects, and free 60-minute video rooms.
              </p>
            </div>
          </div>
        </section>

        {/* Right Sign Up / Sign In Panel */}
        <section
          aria-label="Student authentication"
          className="lg:col-span-5 order-1 lg:order-2"
        >
          <div className="bg-white dark:bg-[#111113] border border-neutral-200 dark:border-neutral-800 rounded-2xl shadow-[0_8px_30px_rgba(10,10,11,0.06)] dark:shadow-[0_12px_40px_rgba(0,0,0,0.45)] p-6 sm:p-7 space-y-5">
            {/* Segmented Mode Switch */}
            <div
              role="tablist"
              aria-label="Account mode"
              className="grid grid-cols-2 p-1 rounded-xl bg-neutral-100 dark:bg-neutral-900 border border-neutral-200/70 dark:border-neutral-800"
            >
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'signup'}
                onClick={() => switchMode('signup')}
                className={`py-2 text-xs font-semibold rounded-lg transition-all whitespace-nowrap ${
                  mode === 'signup'
                    ? 'bg-neutral-950 text-white dark:bg-white dark:text-neutral-950 shadow-xs'
                    : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-950 dark:hover:text-neutral-200'
                }`}
              >
                Sign Up
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'signin'}
                onClick={() => switchMode('signin')}
                className={`py-2 text-xs font-semibold rounded-lg transition-all whitespace-nowrap ${
                  mode === 'signin'
                    ? 'bg-neutral-950 text-white dark:bg-white dark:text-neutral-950 shadow-xs'
                    : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-950 dark:hover:text-neutral-200'
                }`}
              >
                Sign In
              </button>
            </div>

            <div>
              <h2 className="font-display text-xl font-bold text-neutral-950 dark:text-white tracking-tight">
                {mode === 'signup' ? 'Create your student account' : 'Sign in to UTSARANG'}
              </h2>
              <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-1">
                {mode === 'signup'
                  ? 'Finish signup to receive a 1,000,000 UTSARANG Tokens welcome bonus and unlock our Gemini Chatbot & AI Studio Build workbench.'
                  : 'Welcome back. Sign in to resume your workspace, AI Studio projects, claimed perks, and saved drives.'}
              </p>
            </div>

            {/* Google Sign-In Option */}
            <button
              type="button"
              onClick={handleGoogleClick}
              disabled={googleLoading || submitting}
              className="w-full inline-flex items-center justify-center gap-2.5 px-4 py-2.5 rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-950 hover:bg-neutral-50 dark:hover:bg-neutral-900 text-sm font-semibold text-neutral-900 dark:text-neutral-100 transition-colors disabled:opacity-60"
            >
              {googleLoading ? (
                <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
              ) : (
                <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="#4285F4"
                    d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.3h6.44a5.5 5.5 0 0 1-2.39 3.61v3h3.87c2.26-2.08 3.57-5.15 3.57-8.64Z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 24c3.24 0 5.95-1.07 7.93-2.91l-3.87-3c-1.07.72-2.44 1.15-4.06 1.15-3.12 0-5.77-2.11-6.72-4.95H1.28v3.1A12 12 0 0 0 12 24Z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.28 14.29A7.2 7.2 0 0 1 4.9 12c0-.8.14-1.57.38-2.29v-3.1H1.28A12 12 0 0 0 0 12c0 1.94.46 3.77 1.28 5.39l4-3.1Z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 4.77c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.28 6.61l4 3.1c.95-2.84 3.6-4.94 6.72-4.94Z"
                  />
                </svg>
              )}
              <span>Continue with Google</span>
            </button>

            <div className="relative flex items-center">
              <div className="flex-1 border-t border-neutral-200 dark:border-neutral-800" />
              <span className="px-3 text-[11px] font-mono uppercase tracking-wider text-neutral-400">
                or student email
              </span>
              <div className="flex-1 border-t border-neutral-200 dark:border-neutral-800" />
            </div>

            {/* Inline Validation / Auth Error */}
            {errorMessage && (
              <div
                role="alert"
                className="px-3.5 py-2.5 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-xs font-medium text-red-700 dark:text-red-300"
              >
                {errorMessage}
              </div>
            )}

            {/* Email Form */}
            <form onSubmit={handleSubmit} noValidate className="space-y-3.5">
              {mode === 'signup' && (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label
                        htmlFor="auth-display-name"
                        className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1"
                      >
                        Full Name *
                      </label>
                      <input
                        id="auth-display-name"
                        name="displayName"
                        type="text"
                        autoComplete="name"
                        required
                        value={displayName}
                        onChange={(e) => setDisplayName(e.target.value)}
                        placeholder="e.g. Aarav Sharma"
                        className={inputCls}
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="auth-phone"
                        className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1"
                      >
                        Phone Number *
                      </label>
                      <input
                        id="auth-phone"
                        name="phone"
                        type="tel"
                        autoComplete="tel"
                        required
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="+91 98765 43210"
                        className={inputCls}
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="auth-college"
                      className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1"
                    >
                      College / University Name *
                    </label>
                    <input
                      id="auth-college"
                      name="college"
                      type="text"
                      required
                      value={college}
                      onChange={(e) => setCollege(e.target.value)}
                      placeholder="e.g. NIT Trichy / AKTU / VIT Vellore"
                      className={inputCls}
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label
                        htmlFor="auth-roll-number"
                        className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1"
                      >
                        Roll / Enrollment No. *
                      </label>
                      <input
                        id="auth-roll-number"
                        name="rollNumber"
                        type="text"
                        required
                        value={rollNumber}
                        onChange={(e) => setRollNumber(e.target.value)}
                        placeholder="e.g. 22CSE104"
                        className={inputCls}
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="auth-city"
                        className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1"
                      >
                        City / State *
                      </label>
                      <input
                        id="auth-city"
                        name="city"
                        type="text"
                        required
                        value={city}
                        onChange={(e) => setCity(e.target.value)}
                        placeholder="e.g. Lucknow, UP"
                        className={inputCls}
                      />
                    </div>
                  </div>
                </>
              )}

              <div>
                <label
                  htmlFor="auth-email"
                  className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1"
                >
                  Student / Personal Email
                </label>
                <input
                  id="auth-email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="student@college.edu"
                  className={inputCls}
                />
              </div>

              <div>
                <label
                  htmlFor="auth-password"
                  className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1"
                >
                  Password
                </label>
                <div className="relative">
                  <input
                    id="auth-password"
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={mode === 'signup' ? 'At least 8 characters' : 'Enter your password'}
                    className={`${inputCls} pr-10`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-neutral-500 hover:text-neutral-900 dark:hover:text-neutral-200"
                  >
                    {showPassword ? (
                      <EyeOff className="w-4 h-4" aria-hidden="true" />
                    ) : (
                      <Eye className="w-4 h-4" aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>

              {mode === 'signup' && (
                <>
                  <div className="grid grid-cols-3 gap-2.5">
                    <div>
                      <label
                        htmlFor="auth-btech-year"
                        className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1"
                      >
                        B.Tech Year
                      </label>
                      <select
                        id="auth-btech-year"
                        value={btechYear}
                        onChange={(e) => {
                          const y = Number(e.target.value);
                          setBtechYear(y);
                          setGraduationYear(new Date().getFullYear() + Math.max(0, 4 - y));
                        }}
                        className={inputCls}
                      >
                        <option value={1}>1st Year</option>
                        <option value={2}>2nd Year</option>
                        <option value={3}>3rd Year</option>
                        <option value={4}>4th Year</option>
                      </select>
                    </div>

                    <div>
                      <label
                        htmlFor="auth-grad-year"
                        className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1"
                      >
                        Passout Year
                      </label>
                      <select
                        id="auth-grad-year"
                        value={graduationYear}
                        onChange={(e) => setGraduationYear(Number(e.target.value))}
                        className={inputCls}
                      >
                        {[2025, 2026, 2027, 2028, 2029, 2030, 2031].map((yr) => (
                          <option key={yr} value={yr}>
                            {yr}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label
                        htmlFor="auth-skill-level"
                        className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1"
                      >
                        Skill Level
                      </label>
                      <select
                        id="auth-skill-level"
                        value={skillLevel}
                        onChange={(e) => setSkillLevel(e.target.value as DifficultyLevel)}
                        className={inputCls}
                      >
                        <option value="Beginner">Beginner</option>
                        <option value="Intermediate">Intermediate</option>
                        <option value="Advanced">Advanced</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label
                        htmlFor="auth-branch"
                        className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1"
                      >
                        Branch / Specialization
                      </label>
                      <select
                        id="auth-branch"
                        value={branch}
                        onChange={(e) => setBranch(e.target.value)}
                        className={inputCls}
                      >
                        {CSE_BRANCHES.map((b) => (
                          <option key={b} value={b}>
                            {b}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label
                        htmlFor="auth-github"
                        className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1"
                      >
                        GitHub Profile (optional)
                      </label>
                      <input
                        id="auth-github"
                        name="githubUrl"
                        type="url"
                        value={githubUrl}
                        onChange={(e) => setGithubUrl(e.target.value)}
                        placeholder="https://github.com/username"
                        className={inputCls}
                      />
                    </div>
                  </div>
                </>
              )}

              <button
                type="submit"
                disabled={submitting || googleLoading}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-neutral-950 hover:bg-neutral-800 text-white dark:bg-white dark:text-neutral-950 dark:hover:bg-neutral-200 text-sm font-semibold transition-colors disabled:opacity-60"
              >
                {submitting ? (
                  <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                ) : (
                  <>
                    <span>
                      {mode === 'signup' ? 'Create Account & Enter Hub' : 'Sign In & Enter Hub'}
                    </span>
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </>
                )}
              </button>
            </form>

            <div className="pt-2.5 border-t border-neutral-100 dark:border-neutral-800 text-center text-xs text-neutral-500 dark:text-neutral-400">
              {mode === 'signup' ? (
                <>
                  Already registered?{' '}
                  <button
                    type="button"
                    onClick={() => switchMode('signin')}
                    className="font-semibold text-neutral-950 dark:text-white hover:underline underline-offset-4"
                  >
                    Sign In
                  </button>
                </>
              ) : (
                <>
                  New to UTSARANG?{' '}
                  <button
                    type="button"
                    onClick={() => switchMode('signup')}
                    className="font-semibold text-neutral-950 dark:text-white hover:underline underline-offset-4"
                  >
                    Sign Up first
                  </button>
                </>
              )}
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
