import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Code2,
  ExternalLink,
  FileText,
  GraduationCap,
  HelpCircle,
  Lightbulb,
  Loader2,
  RotateCcw,
  Timer,
  XCircle,
  Zap,
} from 'lucide-react';
import { submitAptitudeMockTest } from '../../lib/api.ts';
import {
  APTITUDE_MOCK_TESTS,
  INTERVIEW_CHEAT_SHEETS,
  INTERVIEW_PRACTICE_PROBLEMS,
  INTERVIEW_READY_QUESTIONS,
  INTERVIEW_STUDY_GUIDES,
  type AptitudeGradeReport,
  type AptitudeMockTest,
  type InterviewPracticeProblem,
  type InterviewReadyQuestion,
  type InterviewStudyGuide,
} from '../../utils/interviewPrepData.ts';
import { sanitizeExternalUrl } from '../../utils/opportunityLogic.ts';
import { FeaturePhotoSlider } from '../FeaturePhotoSlider.tsx';
import { TopRatedResourcesSection } from '../TopRatedResourcesSection.tsx';
import { FEATURE_PHOTO_ALBUMS } from '../../utils/featureSlidesData.ts';

interface InterviewPrepViewProps {
  onShowToast: (msg: string) => void;
}

type PrepTab = 'aptitude' | 'practice' | 'questions' | 'materials';

const MASTERED_STORAGE_KEY = 'utsarang_mastered_interview_qs';
const SOLVED_PROBLEMS_STORAGE_KEY = 'utsarang_solved_practice_problems';

export function InterviewPrepView({ onShowToast }: InterviewPrepViewProps) {
  const [activeTab, setActiveTab] = useState<PrepTab>('aptitude');

  // Aptitude Mock Test Runner State
  const [activeTest, setActiveTest] = useState<AptitudeMockTest | null>(null);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [remainingSec, setRemainingSec] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [report, setReport] = useState<AptitudeGradeReport | null>(null);

  // Coding & SQL Practice Problems State
  const [pTopic, setPTopic] = useState<'All' | InterviewPracticeProblem['topic']>('All');
  const [pDifficulty, setPDifficulty] = useState<'All' | 'Easy' | 'Medium' | 'Hard'>('All');
  const [pSearch, setPSearch] = useState('');
  const [openHints, setOpenHints] = useState<Set<string>>(() => new Set());
  const [openSolutions, setOpenSolutions] = useState<Set<string>>(
    () => new Set([INTERVIEW_PRACTICE_PROBLEMS[0].id])
  );
  const [solvedProblemIds, setSolvedProblemIds] = useState<Set<string>>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(SOLVED_PROBLEMS_STORAGE_KEY) || '[]');
      return new Set(Array.isArray(saved) ? saved.map(String) : []);
    } catch {
      return new Set();
    }
  });

  // Interview-Ready Questions State
  const [qCategory, setQCategory] = useState<'All' | InterviewReadyQuestion['category']>('All');
  const [qDifficulty, setQDifficulty] = useState<'All' | InterviewReadyQuestion['difficulty']>(
    'All'
  );
  const [qSearch, setQSearch] = useState('');
  const [expandedIds, setExpandedIds] = useState<Set<string>>(
    () => new Set([INTERVIEW_READY_QUESTIONS[0].id])
  );
  const [masteredIds, setMasteredIds] = useState<Set<string>>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(MASTERED_STORAGE_KEY) || '[]');
      return new Set(Array.isArray(saved) ? saved.map(String) : []);
    } catch {
      return new Set();
    }
  });

  // Study Materials & Cheat Sheets State
  const [guideCategory, setGuideCategory] = useState<'All' | InterviewStudyGuide['category']>(
    'All'
  );
  const [openCheatSheetId, setOpenCheatSheetId] = useState<string>(INTERVIEW_CHEAT_SHEETS[0].id);

  // Countdown timer for active aptitude test
  useEffect(() => {
    if (!activeTest || report) return;
    if (remainingSec <= 0) return;
    const id = window.setInterval(() => {
      setRemainingSec((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(id);
  }, [activeTest, report, remainingSec]);

  const startMockTest = (test: AptitudeMockTest) => {
    setActiveTest(test);
    setAnswers({});
    setReport(null);
    setRemainingSec(test.durationMinutes * 60);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSubmitAptitude = async () => {
    if (!activeTest) return;
    setSubmitting(true);
    try {
      const { report: graded } = await submitAptitudeMockTest(activeTest.slug, answers);
      setReport(graded);
      onShowToast(
        `Aptitude Mock graded: ${graded.score}/${graded.totalQuestions} (${graded.accuracyPercent}%, +${graded.xpEarned} XP).`
      );
    } catch (err) {
      onShowToast(err instanceof Error ? err.message : 'Unable to submit aptitude mock.');
    } finally {
      setSubmitting(false);
    }
  };

  const toggleSetMember = (setter: React.Dispatch<React.SetStateAction<Set<string>>>, id: string) => {
    setter((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleMastered = (id: string) => {
    setMasteredIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      try {
        localStorage.setItem(MASTERED_STORAGE_KEY, JSON.stringify(Array.from(next)));
      } catch {
        // Ignore storage error
      }
      return next;
    });
  };

  const toggleSolvedProblem = (id: string) => {
    setSolvedProblemIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      try {
        localStorage.setItem(SOLVED_PROBLEMS_STORAGE_KEY, JSON.stringify(Array.from(next)));
      } catch {
        // Ignore storage error
      }
      return next;
    });
  };

  const totalAptitudeQuestions = useMemo(
    () => APTITUDE_MOCK_TESTS.reduce((sum, t) => sum + t.questions.length, 0),
    []
  );

  const filteredProblems = useMemo(() => {
    const q = pSearch.trim().toLowerCase();
    return INTERVIEW_PRACTICE_PROBLEMS.filter((item) => {
      if (pTopic !== 'All' && item.topic !== pTopic) return false;
      if (pDifficulty !== 'All' && item.difficulty !== pDifficulty) return false;
      if (!q) return true;
      return `${item.title} ${item.topic} ${item.companyStyle} ${item.statement} ${item.approach}`
        .toLowerCase()
        .includes(q);
    });
  }, [pTopic, pDifficulty, pSearch]);

  const filteredQuestions = useMemo(() => {
    const q = qSearch.trim().toLowerCase();
    return INTERVIEW_READY_QUESTIONS.filter((item) => {
      if (qCategory !== 'All' && item.category !== qCategory) return false;
      if (qDifficulty !== 'All' && item.difficulty !== qDifficulty) return false;
      if (!q) return true;
      return `${item.question} ${item.conciseAnswer} ${item.companyStyle} ${item.category} ${item.keyTalkingPoints.join(' ')}`
        .toLowerCase()
        .includes(q);
    });
  }, [qCategory, qDifficulty, qSearch]);

  const filteredGuides = useMemo(() => {
    if (guideCategory === 'All') return INTERVIEW_STUDY_GUIDES;
    return INTERVIEW_STUDY_GUIDES.filter((g) => g.category === guideCategory);
  }, [guideCategory]);

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  // Active Aptitude Mock Test Runner
  if (activeTest) {
    const answeredCount = Object.keys(answers).length;
    return (
      <div className="max-w-3xl mx-auto space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => {
              setActiveTest(null);
              setReport(null);
            }}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-neutral-600 dark:text-neutral-300 hover:text-neutral-950 dark:hover:text-white"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>Back to Aptitude &amp; Interview Prep</span>
          </button>

          <div className="flex items-center gap-3">
            <span className="font-mono tabular-nums text-xs text-neutral-600 dark:text-neutral-300">
              {answeredCount}/{activeTest.questions.length} answered
            </span>
            {!report && (
              <span
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg font-mono tabular-nums text-xs font-bold border ${
                  remainingSec <= 60
                    ? 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/50 dark:text-rose-300'
                    : 'bg-neutral-100 text-neutral-900 border-neutral-200 dark:bg-neutral-900 dark:text-neutral-100 dark:border-neutral-700'
                }`}
              >
                <Timer className="w-3.5 h-3.5" aria-hidden="true" />
                {formatTimer(remainingSec)}
              </span>
            )}
          </div>
        </div>

        <div className="rounded-2xl bg-white dark:bg-[#111113] border border-neutral-200/90 dark:border-neutral-800 p-6 space-y-1.5">
          <div className="text-[11px] font-mono uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
            {activeTest.companyStyle} · Timed Placement Mock ({activeTest.durationMinutes} min)
          </div>
          <h1 className="font-display text-2xl font-bold text-neutral-950 dark:text-white">
            {activeTest.title}
          </h1>
          <p className="text-sm text-neutral-600 dark:text-neutral-400">{activeTest.subtitle}</p>
        </div>

        {report && (
          <div
            role="status"
            className="rounded-2xl bg-neutral-950 dark:bg-neutral-900 border border-neutral-800 text-white p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
          >
            <div className="space-y-1">
              <div className="text-[11px] font-mono uppercase tracking-wider text-neutral-400">
                Server-Graded Aptitude Report
              </div>
              <div className="font-display text-2xl font-bold font-mono tabular-nums text-white">
                {report.score} / {report.totalQuestions} Correct ({report.accuracyPercent}%)
              </div>
              <p className="text-xs text-neutral-300">
                Earned <strong className="text-white">+{report.xpEarned} Readiness XP</strong> — review step-by-step solutions below.
              </p>
            </div>
            <button
              type="button"
              onClick={() => startMockTest(activeTest)}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white hover:bg-neutral-200 text-neutral-950 text-xs font-semibold whitespace-nowrap self-start sm:self-center"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Retake Mock Test</span>
            </button>
          </div>
        )}

        <div className="space-y-4">
          {activeTest.questions.map((q, idx) => {
            const graded = report?.results.find((r) => r.questionId === q.id);
            const selected = answers[q.id];
            return (
              <fieldset
                key={q.id}
                className="rounded-2xl border border-neutral-200/90 dark:border-neutral-800 bg-white dark:bg-[#111113] p-5 space-y-3"
              >
                <legend className="sr-only">
                  Question {idx + 1}: {q.question}
                </legend>
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-mono tabular-nums font-bold text-neutral-900 dark:text-neutral-100">
                    Q{idx + 1} of {activeTest.questions.length}
                  </span>
                  <span className="font-mono text-[11px] text-neutral-500 dark:text-neutral-400">
                    {q.section} · {q.difficulty}
                  </span>
                </div>
                <p className="text-sm sm:text-base font-semibold text-neutral-950 dark:text-white leading-snug">
                  {q.question}
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {q.options.map((opt, optIdx) => {
                    const isPicked = selected === optIdx;
                    const isCorrect = graded?.correctIndex === optIdx;
                    let cls =
                      'border-neutral-200 dark:border-neutral-800 bg-neutral-50/70 dark:bg-neutral-950 hover:border-neutral-400 text-neutral-800 dark:text-neutral-200';
                    if (graded) {
                      if (isCorrect) {
                        cls =
                          'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/60 text-emerald-900 dark:text-emerald-200 font-semibold';
                      } else if (isPicked && !graded.isCorrect) {
                        cls =
                          'border-rose-400 bg-rose-50 dark:bg-rose-950/60 text-rose-900 dark:text-rose-200';
                      }
                    } else if (isPicked) {
                      cls =
                        'border-neutral-950 dark:border-white bg-neutral-950 text-white dark:bg-white dark:text-neutral-950 font-semibold';
                    }

                    return (
                      <button
                        key={optIdx}
                        type="button"
                        disabled={Boolean(report)}
                        onClick={() => setAnswers((prev) => ({ ...prev, [q.id]: optIdx }))}
                        className={`text-left px-3.5 py-2.5 rounded-xl border text-xs sm:text-sm transition-colors flex items-center justify-between gap-2 ${cls}`}
                      >
                        <span>
                          <span className="font-mono font-bold mr-2 opacity-70">
                            {String.fromCharCode(65 + optIdx)}.
                          </span>
                          {opt}
                        </span>
                        {graded && isCorrect && (
                          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" aria-hidden="true" />
                        )}
                        {graded && isPicked && !graded.isCorrect && (
                          <XCircle className="w-4 h-4 text-rose-600 shrink-0" aria-hidden="true" />
                        )}
                      </button>
                    );
                  })}
                </div>
                {graded && (
                  <div className="p-3 rounded-xl bg-neutral-50 dark:bg-neutral-900/70 border border-neutral-200 dark:border-neutral-800 text-xs text-neutral-700 dark:text-neutral-300 leading-relaxed">
                    <strong className="text-neutral-950 dark:text-white">Solution: </strong>
                    {graded.explanation}
                  </div>
                )}
              </fieldset>
            );
          })}
        </div>

        {!report && (
          <div className="flex justify-end pt-2">
            <button
              type="button"
              disabled={submitting}
              onClick={handleSubmitAptitude}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-neutral-950 hover:bg-neutral-800 dark:bg-white dark:text-neutral-950 dark:hover:bg-neutral-200 disabled:opacity-60 text-white text-sm font-semibold"
            >
              {submitting ? (
                <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
              ) : (
                <Zap className="w-4 h-4" aria-hidden="true" />
              )}
              <span>{submitting ? 'Grading Mock Test...' : 'Submit & Grade Aptitude Test'}</span>
            </button>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-7">
      {/* Architectural Monochrome Hero */}
      <section className="rounded-2xl bg-white dark:bg-[#111113] border border-neutral-200/90 dark:border-neutral-800 p-6 sm:p-8">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-2 text-[11px] font-mono uppercase tracking-[0.15em] text-neutral-500 dark:text-neutral-400">
              <GraduationCap className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Complete Placement Preparation Suite · OA, Coding, SQL, Core CS &amp; HR</span>
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-neutral-950 dark:text-white">
              Aptitude Mocks, Practice Problems &amp; Interview Ready Bank
            </h1>
            <p className="text-sm text-neutral-600 dark:text-neutral-400 leading-relaxed">
              Solve {totalAptitudeQuestions} timed aptitude MCQs across {APTITUDE_MOCK_TESTS.length}{' '}
              placement mocks, practice {INTERVIEW_PRACTICE_PROBLEMS.length} hands-on DSA &amp; SQL
              coding problems with hints and solutions, drill {INTERVIEW_READY_QUESTIONS.length}{' '}
              interview Q&amp;As, and revise with {INTERVIEW_CHEAT_SHEETS.length} built-in cheat sheets.
            </p>
          </div>

          <div className="grid grid-cols-4 gap-3 bg-neutral-50 dark:bg-neutral-900/70 border border-neutral-200/80 dark:border-neutral-800 rounded-xl px-4 py-3.5 text-center">
            <div>
              <div className="text-[10px] font-mono uppercase tracking-wider text-neutral-500">
                Aptitude
              </div>
              <div className="font-mono tabular-nums text-lg font-bold text-neutral-950 dark:text-white">
                {totalAptitudeQuestions}
              </div>
            </div>
            <div>
              <div className="text-[10px] font-mono uppercase tracking-wider text-neutral-500">
                Practice
              </div>
              <div className="font-mono tabular-nums text-lg font-bold text-neutral-950 dark:text-white">
                {INTERVIEW_PRACTICE_PROBLEMS.length}
              </div>
            </div>
            <div>
              <div className="text-[10px] font-mono uppercase tracking-wider text-neutral-500">
                Q&amp;As
              </div>
              <div className="font-mono tabular-nums text-lg font-bold text-neutral-950 dark:text-white">
                {INTERVIEW_READY_QUESTIONS.length}
              </div>
            </div>
            <div>
              <div className="text-[10px] font-mono uppercase tracking-wider text-neutral-500">
                Done
              </div>
              <div className="font-mono tabular-nums text-lg font-bold text-emerald-700 dark:text-emerald-400">
                {masteredIds.size + solvedProblemIds.size}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Slideable Feature Photo Gallery */}
      <FeaturePhotoSlider
        slides={FEATURE_PHOTO_ALBUMS['interview-prep']}
        variant="gallery"
        heading="Aptitude Mocks, Practice Problems & Q&A Slides"
      />

      {/* Sub-navigation Tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-neutral-200 dark:border-neutral-800 pb-3">
        {(
          [
            ['aptitude', `Aptitude Mock Tests (${APTITUDE_MOCK_TESTS.length})`, Timer],
            ['practice', `Practice Problems (${INTERVIEW_PRACTICE_PROBLEMS.length})`, Code2],
            ['questions', `Interview-Ready Q&A (${INTERVIEW_READY_QUESTIONS.length})`, HelpCircle],
            [
              'materials',
              `Study Material & Cheat Sheets (${INTERVIEW_CHEAT_SHEETS.length + INTERVIEW_STUDY_GUIDES.length})`,
              BookOpen,
            ],
          ] as const
        ).map(([key, label, Icon]) => (
          <button
            key={key}
            type="button"
            onClick={() => setActiveTab(key)}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
              activeTab === key
                ? 'bg-neutral-950 text-white dark:bg-white dark:text-neutral-950'
                : 'bg-white dark:bg-[#111113] border border-neutral-200 dark:border-neutral-800 text-neutral-700 dark:text-neutral-300 hover:border-neutral-400'
            }`}
          >
            <Icon className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{label}</span>
          </button>
        ))}
      </div>

      {/* TAB 1: APTITUDE MOCK TESTS */}
      {activeTab === 'aptitude' && (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {APTITUDE_MOCK_TESTS.map((test) => (
            <article
              key={test.slug}
              className="flex flex-col justify-between bg-white dark:bg-[#111113] border border-neutral-200/90 dark:border-neutral-800 rounded-2xl p-5 hover:border-neutral-400 dark:hover:border-neutral-600 transition-colors gap-4"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2 text-[11px]">
                  <span className="font-mono uppercase tracking-wider text-neutral-500 dark:text-neutral-400 truncate">
                    {test.companyStyle}
                  </span>
                  <span className="inline-flex items-center gap-1 font-mono tabular-nums text-neutral-500 dark:text-neutral-400 shrink-0">
                    <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                    {test.durationMinutes} min
                  </span>
                </div>
                <h2 className="font-display text-lg font-bold text-neutral-950 dark:text-white leading-snug">
                  {test.title}
                </h2>
                <p className="text-xs text-neutral-600 dark:text-neutral-400 leading-relaxed">
                  {test.subtitle}
                </p>
              </div>

              <div className="pt-3 border-t border-neutral-100 dark:border-neutral-800 flex items-center justify-between gap-3">
                <span className="text-xs font-mono tabular-nums text-neutral-500 dark:text-neutral-400">
                  {test.questions.length} MCQs · Timed · up to {test.questions.length * 20 + 30} XP
                </span>
                <button
                  type="button"
                  onClick={() => startMockTest(test)}
                  className="px-4 py-2 rounded-lg bg-neutral-950 hover:bg-neutral-800 text-white dark:bg-white dark:text-neutral-950 dark:hover:bg-neutral-200 text-xs font-semibold whitespace-nowrap transition-colors"
                >
                  Start Timed Mock
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* TAB 2: HANDS-ON DSA & SQL PRACTICE PROBLEMS */}
      {activeTab === 'practice' && (
        <div className="space-y-4">
          <div className="bg-white dark:bg-[#111113] border border-neutral-200/90 dark:border-neutral-800 rounded-2xl p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-1.5">
                {(
                  [
                    'All',
                    'Arrays & Hashing',
                    'Two Pointers & Sliding Window',
                    'Stacks, Heaps & Linked Lists',
                    'Trees & Graphs',
                    'Dynamic Programming',
                    'SQL Queries',
                  ] as const
                ).map((topic) => (
                  <button
                    key={topic}
                    type="button"
                    onClick={() => setPTopic(topic)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                      pTopic === topic
                        ? 'bg-neutral-950 text-white dark:bg-white dark:text-neutral-950'
                        : 'bg-neutral-50 dark:bg-neutral-950 text-neutral-700 dark:text-neutral-300 border border-neutral-200 dark:border-neutral-800 hover:border-neutral-400'
                    }`}
                  >
                    {topic}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-neutral-100 dark:border-neutral-800">
              <div className="flex flex-wrap items-center gap-2">
                {(['All', 'Easy', 'Medium', 'Hard'] as const).map((diff) => (
                  <button
                    key={diff}
                    type="button"
                    onClick={() => setPDifficulty(diff)}
                    className={`px-2.5 py-1 rounded-md text-xs font-mono font-medium transition-colors ${
                      pDifficulty === diff
                        ? 'bg-neutral-900 text-white dark:bg-neutral-100 dark:text-neutral-950'
                        : 'text-neutral-600 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-800'
                    }`}
                  >
                    {diff === 'All' ? 'All Difficulty' : diff}
                  </button>
                ))}
                <span className="text-xs font-mono tabular-nums text-neutral-500 dark:text-neutral-400 ml-1">
                  · {solvedProblemIds.size}/{INTERVIEW_PRACTICE_PROBLEMS.length} solved
                </span>
              </div>

              <input
                type="search"
                value={pSearch}
                onChange={(e) => setPSearch(e.target.value)}
                placeholder="Search problem, pattern, or company..."
                className="px-3.5 py-2 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-950 text-xs sm:text-sm text-neutral-900 dark:text-neutral-100 focus:outline-none focus:ring-2 focus:ring-neutral-900 dark:focus:ring-neutral-200 sm:w-72"
              />
            </div>
          </div>

          {filteredProblems.length === 0 ? (
            <div className="p-10 text-center rounded-2xl bg-white dark:bg-[#111113] border border-neutral-200 dark:border-neutral-800 text-sm text-neutral-500">
              No practice problems match your filter. Try clearing the search or switching topic.
            </div>
          ) : (
            <div className="space-y-4">
              {filteredProblems.map((prob, index) => {
                const isSolved = solvedProblemIds.has(prob.id);
                const showHint = openHints.has(prob.id);
                const showSol = openSolutions.has(prob.id);
                const diffColor =
                  prob.difficulty === 'Easy'
                    ? 'text-emerald-700 dark:text-emerald-400'
                    : prob.difficulty === 'Medium'
                    ? 'text-amber-700 dark:text-amber-400'
                    : 'text-rose-700 dark:text-rose-400';

                return (
                  <article
                    key={prob.id}
                    className="bg-white dark:bg-[#111113] border border-neutral-200/90 dark:border-neutral-800 rounded-2xl p-5 space-y-3.5"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono">
                          <span className="uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
                            #{index + 1} · {prob.topic}
                          </span>
                          <span className="text-neutral-300 dark:text-neutral-700">·</span>
                          <span className={`font-semibold ${diffColor}`}>{prob.difficulty}</span>
                          <span className="text-neutral-300 dark:text-neutral-700">·</span>
                          <span className="text-neutral-500 dark:text-neutral-400">
                            {prob.companyStyle}
                          </span>
                        </div>
                        <h2 className="font-display text-lg font-bold text-neutral-950 dark:text-white leading-snug">
                          {prob.title}
                        </h2>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => toggleSolvedProblem(prob.id)}
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                            isSolved
                              ? 'bg-emerald-50 border-emerald-300 text-emerald-800 dark:bg-emerald-950/50 dark:border-emerald-700 dark:text-emerald-300'
                              : 'bg-white dark:bg-neutral-950 border-neutral-200 dark:border-neutral-700 text-neutral-700 dark:text-neutral-300 hover:border-neutral-400'
                          }`}
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>{isSolved ? 'Solved' : 'Mark Solved'}</span>
                        </button>
                        <a
                          href={sanitizeExternalUrl(prob.practiceUrl)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-neutral-950 hover:bg-neutral-800 dark:bg-white dark:text-neutral-950 dark:hover:bg-neutral-200 text-white text-xs font-semibold whitespace-nowrap"
                        >
                          <span>Solve Online</span>
                          <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                        </a>
                      </div>
                    </div>

                    <p className="text-sm text-neutral-700 dark:text-neutral-300 leading-relaxed">
                      {prob.statement}
                    </p>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs font-mono bg-neutral-50 dark:bg-neutral-950/80 border border-neutral-200/80 dark:border-neutral-800 rounded-xl p-3">
                      <div>
                        <span className="text-neutral-500">Input: </span>
                        <span className="text-neutral-900 dark:text-neutral-100">
                          {prob.exampleInput}
                        </span>
                      </div>
                      <div>
                        <span className="text-neutral-500">Output: </span>
                        <span className="text-neutral-900 dark:text-neutral-100">
                          {prob.exampleOutput}
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => toggleSetMember(setOpenHints, prob.id)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-900 text-xs font-semibold text-neutral-800 dark:text-neutral-200 hover:border-neutral-400"
                      >
                        <Lightbulb className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{showHint ? 'Hide Hint' : 'Reveal Hint'}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => toggleSetMember(setOpenSolutions, prob.id)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-900 text-xs font-semibold text-neutral-800 dark:text-neutral-200 hover:border-neutral-400"
                      >
                        <Code2 className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>
                          {showSol
                            ? 'Hide Optimal Solution'
                            : `View Optimal ${prob.solutionLanguage} Solution`}
                        </span>
                      </button>

                      <span className="text-[11px] font-mono text-neutral-500 dark:text-neutral-400 ml-auto">
                        Time: {prob.timeComplexity} · Space: {prob.spaceComplexity}
                      </span>
                    </div>

                    {showHint && (
                      <div className="p-3.5 rounded-xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200/80 dark:border-amber-800/50 text-xs text-amber-950 dark:text-amber-200 leading-relaxed">
                        <strong>Hint: </strong>
                        {prob.hint}
                      </div>
                    )}

                    {showSol && (
                      <div className="space-y-2.5 pt-1">
                        <div className="p-3.5 rounded-xl bg-neutral-50 dark:bg-neutral-900/70 border border-neutral-200/80 dark:border-neutral-800 text-xs text-neutral-700 dark:text-neutral-300 leading-relaxed">
                          <strong className="text-neutral-950 dark:text-white">
                            Optimal Approach:{' '}
                          </strong>
                          {prob.approach}
                        </div>
                        <pre className="p-4 rounded-xl bg-neutral-950 text-neutral-100 text-xs font-mono overflow-x-auto leading-relaxed border border-neutral-800">
                          <code>{prob.solutionCode}</code>
                        </pre>
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: INTERVIEW-READY QUESTIONS */}
      {activeTab === 'questions' && (
        <div className="space-y-4">
          <div className="bg-white dark:bg-[#111113] border border-neutral-200/90 dark:border-neutral-800 rounded-2xl p-4 space-y-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  'All',
                  'DSA & Coding',
                  'System Design',
                  'Core CS (OS/DBMS/CN)',
                  'OOP, SQL & Languages',
                  'HR & Behavioral',
                ] as const
              ).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setQCategory(cat)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                    qCategory === cat
                      ? 'bg-neutral-950 text-white dark:bg-white dark:text-neutral-950'
                      : 'bg-neutral-50 dark:bg-neutral-950 text-neutral-700 dark:text-neutral-300 border border-neutral-200 dark:border-neutral-800 hover:border-neutral-400'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-neutral-100 dark:border-neutral-800">
              <div className="flex flex-wrap items-center gap-2">
                {(['All', 'Beginner', 'Intermediate', 'Advanced'] as const).map((diff) => (
                  <button
                    key={diff}
                    type="button"
                    onClick={() => setQDifficulty(diff)}
                    className={`px-2.5 py-1 rounded-md text-xs font-mono font-medium transition-colors ${
                      qDifficulty === diff
                        ? 'bg-neutral-900 text-white dark:bg-neutral-100 dark:text-neutral-950'
                        : 'text-neutral-600 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-800'
                    }`}
                  >
                    {diff === 'All' ? 'All Levels' : diff}
                  </button>
                ))}

                <button
                  type="button"
                  onClick={() => {
                    if (expandedIds.size >= filteredQuestions.length) {
                      setExpandedIds(new Set());
                    } else {
                      setExpandedIds(new Set(filteredQuestions.map((x) => x.id)));
                    }
                  }}
                  className="text-xs font-semibold text-neutral-700 dark:text-neutral-300 underline underline-offset-4 ml-1"
                >
                  {expandedIds.size >= filteredQuestions.length ? 'Collapse All' : 'Expand All'}
                </button>
              </div>

              <input
                type="search"
                value={qSearch}
                onChange={(e) => setQSearch(e.target.value)}
                placeholder="Filter questions, topic, or company..."
                className="px-3.5 py-2 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-950 text-xs sm:text-sm text-neutral-900 dark:text-neutral-100 focus:outline-none focus:ring-2 focus:ring-neutral-900 dark:focus:ring-neutral-200 sm:w-72"
              />
            </div>
          </div>

          <div className="text-xs font-mono tabular-nums text-neutral-500 dark:text-neutral-400 px-1">
            Showing {filteredQuestions.length} of {INTERVIEW_READY_QUESTIONS.length} interview
            questions · {masteredIds.size} mastered
          </div>

          <div className="space-y-3">
            {filteredQuestions.map((item) => {
              const isOpen = expandedIds.has(item.id);
              const isMastered = masteredIds.has(item.id);
              return (
                <article
                  key={item.id}
                  className="bg-white dark:bg-[#111113] border border-neutral-200/90 dark:border-neutral-800 rounded-2xl overflow-hidden"
                >
                  <button
                    type="button"
                    onClick={() => toggleSetMember(setExpandedIds, item.id)}
                    aria-expanded={isOpen}
                    className="w-full text-left p-5 flex items-start justify-between gap-4 hover:bg-neutral-50/80 dark:hover:bg-neutral-900/50 transition-colors"
                  >
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono">
                        <span className="uppercase tracking-wider font-semibold text-neutral-800 dark:text-neutral-200">
                          {item.category}
                        </span>
                        <span className="text-neutral-400">·</span>
                        <span className="text-neutral-500 dark:text-neutral-400">
                          {item.difficulty}
                        </span>
                        <span className="text-neutral-400">·</span>
                        <span className="text-neutral-500 dark:text-neutral-400">
                          Asked at: {item.companyStyle}
                        </span>
                      </div>
                      <h3 className="font-display text-base font-bold text-neutral-950 dark:text-white leading-snug">
                        {item.question}
                      </h3>
                    </div>
                    <div className="flex items-center gap-2 shrink-0 mt-1">
                      {isMastered && (
                        <CheckCircle2 className="w-4 h-4 text-emerald-600" aria-label="Mastered" />
                      )}
                      {isOpen ? (
                        <ChevronUp className="w-4 h-4 text-neutral-400" aria-hidden="true" />
                      ) : (
                        <ChevronDown className="w-4 h-4 text-neutral-400" aria-hidden="true" />
                      )}
                    </div>
                  </button>

                  {isOpen && (
                    <div className="px-5 pb-5 pt-3 border-t border-neutral-100 dark:border-neutral-800 space-y-3">
                      <p className="text-sm text-neutral-700 dark:text-neutral-200 leading-relaxed">
                        {item.conciseAnswer}
                      </p>
                      {item.keyTalkingPoints.length > 0 && (
                        <ul className="space-y-1 text-xs text-neutral-600 dark:text-neutral-300 list-disc pl-5">
                          {item.keyTalkingPoints.map((pt, i) => (
                            <li key={i}>{pt}</li>
                          ))}
                        </ul>
                      )}
                      {item.codeSnippet && (
                        <pre className="p-4 rounded-xl bg-neutral-950 text-neutral-100 text-xs font-mono overflow-x-auto leading-relaxed border border-neutral-800">
                          <code>{item.codeSnippet}</code>
                        </pre>
                      )}
                      <div className="p-3 rounded-xl bg-neutral-50 dark:bg-neutral-900/70 border border-neutral-200/80 dark:border-neutral-800 text-xs text-neutral-700 dark:text-neutral-300">
                        <strong className="text-neutral-950 dark:text-white">
                          Interviewer Follow-Up Tip:{' '}
                        </strong>
                        {item.followUpTip}
                      </div>
                      <div className="flex justify-end">
                        <button
                          type="button"
                          onClick={() => toggleMastered(item.id)}
                          className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                            isMastered
                              ? 'bg-emerald-50 border-emerald-300 text-emerald-800 dark:bg-emerald-950/50 dark:border-emerald-700 dark:text-emerald-300'
                              : 'bg-white dark:bg-neutral-950 border-neutral-200 dark:border-neutral-700 text-neutral-700 dark:text-neutral-300 hover:border-neutral-400'
                          }`}
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>{isMastered ? 'Marked Mastered' : 'Mark as Mastered'}</span>
                        </button>
                      </div>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 4: INTERVIEW STUDY MATERIAL & IN-APP CHEAT SHEETS */}
      {activeTab === 'materials' && (
        <div className="space-y-8">
          {/* Section A: Built-In Rapid Revision Cheat Sheets */}
          <section className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
              <div>
                <p className="text-[11px] font-mono uppercase tracking-[0.14em] text-neutral-500 dark:text-neutral-400">
                  Built-In Last-Minute Revision Notes · Zero External Login
                </p>
                <h2 className="font-display text-xl font-bold text-neutral-950 dark:text-white mt-0.5">
                  In-App Interview Cheat Sheets ({INTERVIEW_CHEAT_SHEETS.length})
                </h2>
              </div>
            </div>

            <div className="space-y-3">
              {INTERVIEW_CHEAT_SHEETS.map((sheet) => {
                const isOpen = openCheatSheetId === sheet.id;
                return (
                  <article
                    key={sheet.id}
                    className="bg-white dark:bg-[#111113] border border-neutral-200/90 dark:border-neutral-800 rounded-2xl overflow-hidden"
                  >
                    <button
                      type="button"
                      onClick={() => setOpenCheatSheetId(isOpen ? '' : sheet.id)}
                      aria-expanded={isOpen}
                      className="w-full text-left p-5 flex items-start justify-between gap-4 hover:bg-neutral-50/70 dark:hover:bg-neutral-900/50 transition-colors"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2 text-[11px] font-mono text-neutral-500 dark:text-neutral-400">
                          <FileText className="w-3.5 h-3.5" aria-hidden="true" />
                          <span className="uppercase tracking-wider">{sheet.category}</span>
                          <span>·</span>
                          <span>{sheet.readTime}</span>
                        </div>
                        <h3 className="font-display text-base font-bold text-neutral-950 dark:text-white">
                          {sheet.title}
                        </h3>
                        <p className="text-xs text-neutral-600 dark:text-neutral-400">
                          {sheet.summary}
                        </p>
                      </div>
                      {isOpen ? (
                        <ChevronUp className="w-4 h-4 text-neutral-400 shrink-0 mt-1" aria-hidden="true" />
                      ) : (
                        <ChevronDown className="w-4 h-4 text-neutral-400 shrink-0 mt-1" aria-hidden="true" />
                      )}
                    </button>

                    {isOpen && (
                      <div className="px-5 pb-5 pt-3 border-t border-neutral-100 dark:border-neutral-800 grid grid-cols-1 md:grid-cols-2 gap-4">
                        {sheet.sections.map((sec) => (
                          <div
                            key={sec.heading}
                            className="p-4 rounded-xl bg-neutral-50 dark:bg-neutral-950/70 border border-neutral-200/80 dark:border-neutral-800 space-y-2"
                          >
                            <h4 className="font-display text-sm font-bold text-neutral-950 dark:text-white">
                              {sec.heading}
                            </h4>
                            <ul className="space-y-1.5 text-xs text-neutral-700 dark:text-neutral-300 list-disc pl-4 leading-relaxed">
                              {sec.points.map((pt, i) => (
                                <li key={i}>{pt}</li>
                              ))}
                            </ul>
                          </div>
                        ))}
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          </section>

          {/* Section B: Categorized Free External Study Guides */}
          <section className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
              <div>
                <p className="text-[11px] font-mono uppercase tracking-[0.14em] text-neutral-500 dark:text-neutral-400">
                  100% Free Open-Source Handbooks, Sheets &amp; Judges
                </p>
                <h2 className="font-display text-xl font-bold text-neutral-950 dark:text-white mt-0.5">
                  Curated Interview Study Guides ({filteredGuides.length})
                </h2>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {(
                  [
                    'All',
                    'DSA Patterns',
                    'Aptitude',
                    'System Design',
                    'Core CS & SQL',
                    'HR & Resume',
                  ] as const
                ).map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setGuideCategory(cat)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                      guideCategory === cat
                        ? 'bg-neutral-950 text-white dark:bg-white dark:text-neutral-950'
                        : 'bg-white dark:bg-[#111113] border border-neutral-200 dark:border-neutral-800 text-neutral-700 dark:text-neutral-300 hover:border-neutral-400'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
              {filteredGuides.map((guide) => (
                <article
                  key={guide.id}
                  className="flex flex-col justify-between bg-white dark:bg-[#111113] border border-neutral-200/90 dark:border-neutral-800 rounded-2xl p-5 hover:border-neutral-400 dark:hover:border-neutral-600 transition-colors gap-4"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2 text-[11px]">
                      <span className="font-mono uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
                        {guide.category}
                      </span>
                      <span className="text-neutral-500 dark:text-neutral-400 truncate">
                        {guide.format}
                      </span>
                    </div>
                    <h3 className="font-display text-base font-bold text-neutral-950 dark:text-white leading-snug">
                      {guide.title}
                    </h3>
                    <p className="text-xs text-neutral-500 dark:text-neutral-400">
                      {guide.provider}
                    </p>
                    <p className="text-xs text-neutral-600 dark:text-neutral-300 leading-relaxed">
                      {guide.description}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-neutral-100 dark:border-neutral-800 flex items-center justify-between text-xs">
                    <span className="font-medium text-emerald-700 dark:text-emerald-400">
                      Free Guide
                    </span>
                    <a
                      href={sanitizeExternalUrl(guide.url)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-semibold text-neutral-950 dark:text-white hover:underline underline-offset-4 whitespace-nowrap"
                    >
                      <span>Open Study Material</span>
                      <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                    </a>
                  </div>
                </article>
              ))}
            </div>
          </section>
        </div>
      )}

      <TopRatedResourcesSection featureKey="interview-prep" />
    </div>
  );
}
