import { useCallback, useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  CheckCircle2,
  Clock,
  Loader2,
  RotateCcw,
  Trophy,
  XCircle,
  Zap,
} from 'lucide-react';
import {
  fetchQuizSummary,
  submitQuizAnswers,
  type QuizSummaryPayload,
} from '../../lib/api.ts';
import {
  CSE_QUIZZES,
  type QuizGradeReport,
  type QuizTrack,
} from '../../utils/learningHubData.ts';
import { FeaturePhotoSlider } from '../FeaturePhotoSlider.tsx';
import { FEATURE_PHOTO_ALBUMS } from '../../utils/featureSlidesData.ts';
import { TopRatedResourcesSection } from '../TopRatedResourcesSection.tsx';

interface QuizzesViewProps {
  currentUserId?: number;
  onShowToast: (msg: string) => void;
}

const TRACK_TOP_BAR: Record<QuizTrack['accent'], string> = {
  indigo: 'from-indigo-500 to-violet-500',
  emerald: 'from-emerald-500 to-teal-500',
  cyan: 'from-cyan-500 to-blue-500',
  amber: 'from-amber-500 to-orange-500',
  violet: 'from-violet-500 to-fuchsia-500',
  rose: 'from-rose-500 to-pink-500',
};

export function QuizzesView({ currentUserId, onShowToast }: QuizzesViewProps) {
  const [summary, setSummary] = useState<QuizSummaryPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeSubTab, setActiveSubTab] = useState<'tracks' | 'leaderboard' | 'history'>('tracks');

  // Active Quiz Session State
  const [activeTrack, setActiveTrack] = useState<QuizTrack | null>(null);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [submitting, setSubmitting] = useState(false);
  const [report, setReport] = useState<QuizGradeReport | null>(null);

  const loadSummary = useCallback(async () => {
    try {
      const data = await fetchQuizSummary();
      setSummary(data);
    } catch {
      // Non-blocking
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSummary();
  }, [loadSummary]);

  const startQuiz = (track: QuizTrack) => {
    setActiveTrack(track);
    setAnswers({});
    setReport(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSubmitQuiz = async () => {
    if (!activeTrack) return;
    if (Object.keys(answers).length < activeTrack.questions.length) {
      onShowToast(`Please answer all ${activeTrack.questions.length} questions before submitting.`);
      return;
    }
    setSubmitting(true);
    try {
      const { report: graded } = await submitQuizAnswers(activeTrack.slug, answers);
      setReport(graded);
      onShowToast(
        `Quiz graded! You scored ${graded.score}/${graded.totalQuestions} (+${graded.xpEarned} XP).`
      );
      await loadSummary();
    } catch (err) {
      onShowToast(err instanceof Error ? err.message : 'Unable to grade quiz right now.');
    } finally {
      setSubmitting(false);
    }
  };

  const totalAttempts = summary?.attempts.length || 0;
  const avgAccuracy =
    totalAttempts > 0
      ? Math.round(
          (summary?.attempts.reduce((acc, a) => acc + a.accuracyPercent, 0) || 0) / totalAttempts
        )
      : 0;

  // Interactive Quiz Runner & Graded Report View
  if (activeTrack) {
    const answeredCount = Object.keys(answers).length;
    return (
      <div className="max-w-3xl mx-auto space-y-6">
        <div className="flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => {
              setActiveTrack(null);
              setReport(null);
            }}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-indigo-700 dark:hover:text-indigo-400"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>Back to All Practice Quizzes</span>
          </button>
          <span className="font-mono tabular-nums text-xs text-slate-500 dark:text-slate-400">
            {answeredCount} / {activeTrack.questions.length} answered
          </span>
        </div>

        <div className="overflow-hidden rounded-2xl border border-neutral-200/90 dark:border-neutral-800 bg-white dark:bg-[#111113]">
          <div className="p-6 space-y-2">
            <div className="text-[11px] font-mono uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
              {activeTrack.category} · ~{activeTrack.estimatedMinutes} min sprint
            </div>
            <h1 className="font-display text-2xl font-bold text-neutral-950 dark:text-white">
              {activeTrack.title}
            </h1>
            <p className="text-sm text-neutral-600 dark:text-neutral-400">{activeTrack.description}</p>
          </div>
        </div>

        {report && (
          <div
            role="status"
            className="rounded-2xl bg-neutral-950 dark:bg-neutral-900 border border-neutral-800 text-white p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
          >
            <div className="space-y-1">
              <div className="text-[11px] font-mono uppercase tracking-wider text-neutral-400">
                Server-Verified Score Report
              </div>
              <div className="font-display text-2xl font-bold font-mono tabular-nums">
                {report.score} / {report.totalQuestions} Correct ({report.accuracyPercent}%)
              </div>
              <p className="text-xs text-neutral-300">
                Earned <strong className="text-white">+{report.xpEarned} Readiness XP</strong>{' '}
                (saved to your profile &amp; campus leaderboard).
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => startQuiz(activeTrack)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-semibold whitespace-nowrap"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Retake Sprint</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setActiveTrack(null);
                  setReport(null);
                  setActiveSubTab('leaderboard');
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white text-indigo-800 hover:bg-amber-50 text-xs font-bold whitespace-nowrap"
              >
                <Trophy className="w-3.5 h-3.5" aria-hidden="true" />
                <span>View Leaderboard</span>
              </button>
            </div>
          </div>
        )}

        <div className="space-y-4">
          {activeTrack.questions.map((q, qIndex) => {
            const graded = report?.results.find((r) => r.questionId === q.id);
            const selected = answers[q.id];

            return (
              <fieldset
                key={q.id}
                className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white/95 dark:bg-slate-900/90 p-5 space-y-3"
              >
                <legend className="sr-only">
                  Question {qIndex + 1}: {q.prompt}
                </legend>
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-mono tabular-nums font-bold text-indigo-700 dark:text-indigo-400">
                    Question {qIndex + 1} of {activeTrack.questions.length}
                  </span>
                  <span className="text-slate-500 dark:text-slate-400">{q.difficulty}</span>
                </div>
                <p className="text-sm sm:text-base font-semibold text-slate-950 dark:text-white leading-snug">
                  {q.prompt}
                </p>

                <div className="space-y-2 pt-1">
                  {q.options.map((opt, optIdx) => {
                    const isPicked = selected === optIdx;
                    let optionStyle =
                      'border-slate-200 dark:border-slate-700 hover:border-indigo-400 dark:hover:border-indigo-500 bg-slate-50/70 dark:bg-slate-950/60';
                    if (graded) {
                      if (optIdx === graded.correctIndex) {
                        optionStyle =
                          'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-950 dark:text-emerald-100';
                      } else if (isPicked && !graded.isCorrect) {
                        optionStyle =
                          'border-rose-500 bg-rose-50 dark:bg-rose-950/40 text-rose-950 dark:text-rose-100';
                      }
                    } else if (isPicked) {
                      optionStyle =
                        'border-indigo-600 bg-indigo-50 dark:bg-indigo-950/50 text-indigo-950 dark:text-indigo-100';
                    }

                    return (
                      <label
                        key={optIdx}
                        className={`flex items-start gap-3 p-3 rounded-xl border text-xs sm:text-sm cursor-pointer transition-colors ${optionStyle}`}
                      >
                        <input
                          type="radio"
                          name={q.id}
                          value={optIdx}
                          checked={isPicked}
                          disabled={Boolean(report)}
                          onChange={() =>
                            setAnswers((prev) => ({
                              ...prev,
                              [q.id]: optIdx,
                            }))
                          }
                          className="mt-0.5 accent-indigo-600"
                        />
                        <span className="flex-1">{opt}</span>
                        {graded && optIdx === graded.correctIndex && (
                          <CheckCircle2
                            className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5"
                            aria-hidden="true"
                          />
                        )}
                        {graded && isPicked && !graded.isCorrect && (
                          <XCircle
                            className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5"
                            aria-hidden="true"
                          />
                        )}
                      </label>
                    );
                  })}
                </div>

                {graded && (
                  <div className="mt-2 p-3 rounded-xl bg-slate-100/90 dark:bg-slate-800/80 text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                    <strong className="text-slate-900 dark:text-white">Explanation:</strong>{' '}
                    {graded.explanation}
                  </div>
                )}
              </fieldset>
            );
          })}
        </div>

        {!report && (
          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              disabled={submitting}
              onClick={handleSubmitQuiz}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-neutral-950 hover:bg-neutral-800 dark:bg-white dark:text-neutral-950 text-white text-sm font-semibold disabled:opacity-60"
            >
              {submitting ? (
                <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
              ) : (
                <Zap className="w-4 h-4" aria-hidden="true" />
              )}
              <span>{submitting ? 'Grading Answers...' : 'Submit & Grade Quiz'}</span>
            </button>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Architectural Monochrome Hero */}
      <section className="rounded-2xl bg-white dark:bg-[#111113] border border-neutral-200/90 dark:border-neutral-800 p-6 sm:p-8">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-2 text-[11px] font-mono uppercase tracking-[0.14em] text-neutral-500 dark:text-neutral-400">
              <Zap className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Placement-Style Technical Sprints · Live Campus Leaderboard</span>
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-neutral-950 dark:text-white">
              CSE Skill Practice Quizzes
            </h1>
            <p className="text-sm text-neutral-600 dark:text-neutral-400 leading-relaxed">
              Sharpen your DSA, OS, DBMS, SQL, OOP/C++/Java, Computer Networks, AI/ML, and System
              Design fundamentals with {CSE_QUIZZES.length} interview sprints ({CSE_QUIZZES.reduce((s, t) => s + t.questions.length, 0)} MCQs). Earn Readiness XP and climb the campus leaderboard.
            </p>
          </div>

          <div className="grid grid-cols-3 gap-3 bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl p-4 text-center">
            <div>
              <div className="text-[11px] text-neutral-500 dark:text-neutral-400">Your XP</div>
              <div className="font-mono tabular-nums text-xl font-bold text-neutral-950 dark:text-white">
                {summary?.totalXp ?? 0}
              </div>
            </div>
            <div>
              <div className="text-[11px] text-neutral-500 dark:text-neutral-400">Sprints</div>
              <div className="font-mono tabular-nums text-xl font-bold text-neutral-950 dark:text-white">
                {totalAttempts}
              </div>
            </div>
            <div>
              <div className="text-[11px] text-neutral-500 dark:text-neutral-400">Avg Score</div>
              <div className="font-mono tabular-nums text-xl font-bold text-emerald-700 dark:text-emerald-400">
                {avgAccuracy}%
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Slideable Feature Photo Gallery */}
      <FeaturePhotoSlider
        slides={FEATURE_PHOTO_ALBUMS.quizzes}
        variant="gallery"
        heading="Practice Quiz Sprints & Leaderboard Slides"
      />

      {/* Sub-Tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-neutral-200 dark:border-neutral-800 pb-2.5">
        {(
          [
            ['tracks', `Practice Sprints (${CSE_QUIZZES.length})`],
            ['leaderboard', `Campus Leaderboard (${summary?.leaderboard.length ?? 0})`],
            ['history', `My Attempts (${totalAttempts})`],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setActiveSubTab(key)}
            className={`px-4 py-2 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap ${
              activeSubTab === key
                ? 'bg-neutral-950 text-white dark:bg-white dark:text-neutral-950'
                : 'text-neutral-600 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-800'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="p-10 text-center text-sm text-neutral-500">Loading quiz arena...</div>
      ) : activeSubTab === 'tracks' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {CSE_QUIZZES.map((track) => {
            const best = summary?.bestByTopic[track.slug];
            return (
              <article
                key={track.slug}
                className="overflow-hidden rounded-2xl border border-neutral-200/90 dark:border-neutral-800 bg-white dark:bg-[#111113] flex flex-col justify-between hover:-translate-y-0.5 hover:border-neutral-400 dark:hover:border-neutral-600 hover:shadow-md transition-all"
              >
                <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-mono text-[11px] uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
                        {track.category}
                      </span>
                      <span className="inline-flex items-center gap-1 font-mono tabular-nums text-neutral-500 dark:text-neutral-400">
                        <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                        {track.estimatedMinutes} min
                      </span>
                    </div>
                    <h2 className="font-display text-lg font-bold text-neutral-950 dark:text-white">
                      {track.title}
                    </h2>
                    <p className="text-xs text-neutral-600 dark:text-neutral-400 leading-relaxed">
                      {track.description}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-neutral-100 dark:border-neutral-800 flex items-center justify-between gap-3">
                    <div className="text-xs font-mono tabular-nums text-neutral-600 dark:text-neutral-400">
                      {best ? (
                        <span className="text-emerald-700 dark:text-emerald-400 font-semibold">
                          Best: {best.bestScore}/{best.totalQuestions} ({best.bestAccuracy}%)
                        </span>
                      ) : (
                        <span>
                          {track.questions.length} MCQs · up to {track.questions.length * 20 + 25} XP
                        </span>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => startQuiz(track)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-neutral-950 hover:bg-neutral-800 dark:bg-white dark:text-neutral-950 dark:hover:bg-neutral-200 text-white text-xs font-semibold whitespace-nowrap"
                    >
                      <span>{best ? 'Retake Quiz' : 'Start Quiz'}</span>
                      <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      ) : activeSubTab === 'leaderboard' ? (
        <div className="bg-white/95 dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-x-auto">
          {(summary?.leaderboard.length || 0) === 0 ? (
            <div className="p-10 text-center space-y-2">
              <Trophy className="w-8 h-8 text-amber-500 mx-auto" aria-hidden="true" />
              <p className="text-sm font-semibold text-slate-900 dark:text-white">
                Be the first on the Campus Leaderboard!
              </p>
              <p className="text-xs text-slate-500">
                Complete any CSE Practice Sprint to earn Readiness XP and appear here.
              </p>
            </div>
          ) : (
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 text-slate-600 dark:text-slate-400">
                  <th className="py-3 px-4 font-semibold">Rank</th>
                  <th className="py-3 px-4 font-semibold">Student</th>
                  <th className="py-3 px-4 font-semibold">College</th>
                  <th className="py-3 px-4 font-semibold">Track</th>
                  <th className="py-3 px-4 font-semibold text-right">Quizzes</th>
                  <th className="py-3 px-4 font-semibold text-right">Avg Accuracy</th>
                  <th className="py-3 px-4 font-semibold text-right">Total XP</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {summary?.leaderboard.map((entry, idx) => {
                  const isMe = currentUserId !== undefined && entry.userId === currentUserId;
                  return (
                    <tr
                      key={entry.userId}
                      className={
                        isMe
                          ? 'bg-indigo-50/80 dark:bg-indigo-950/40 font-semibold'
                          : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                      }
                    >
                      <td className="py-3 px-4 font-mono tabular-nums font-bold text-slate-900 dark:text-white">
                        #{idx + 1}
                      </td>
                      <td className="py-3 px-4 text-slate-950 dark:text-white">
                        {entry.displayName} {isMe ? '(You)' : ''}
                      </td>
                      <td className="py-3 px-4 text-slate-600 dark:text-slate-300">
                        {entry.college}
                      </td>
                      <td className="py-3 px-4 text-slate-600 dark:text-slate-400 whitespace-nowrap">
                        Year {entry.btechYear} · {entry.branch}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums">
                        {entry.quizzesCompleted}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-emerald-700 dark:text-emerald-400">
                        {entry.avgAccuracy}%
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums font-bold text-indigo-700 dark:text-indigo-400">
                        {entry.totalXp} XP
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      ) : (
        <div className="bg-white/95 dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-x-auto">
          {(summary?.attempts.length || 0) === 0 ? (
            <div className="p-10 text-center space-y-2">
              <Award className="w-8 h-8 text-indigo-500 mx-auto" aria-hidden="true" />
              <p className="text-sm font-semibold text-slate-900 dark:text-white">
                No quiz attempts yet
              </p>
              <p className="text-xs text-slate-500">
                Start any 10-question sprint to benchmark your technical readiness.
              </p>
            </div>
          ) : (
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                  <th className="py-3 px-4 font-semibold">Topic</th>
                  <th className="py-3 px-4 font-semibold text-right">Score</th>
                  <th className="py-3 px-4 font-semibold text-right">Accuracy</th>
                  <th className="py-3 px-4 font-semibold text-right">XP Earned</th>
                  <th className="py-3 px-4 font-semibold">Completed</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {summary?.attempts.map((a) => (
                  <tr key={a.id}>
                    <td className="py-3 px-4 font-semibold text-slate-900 dark:text-slate-100">
                      {a.topicName}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums">
                      {a.score}/{a.totalQuestions}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-emerald-700 dark:text-emerald-400">
                      {a.accuracyPercent}%
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums font-bold text-indigo-700 dark:text-indigo-400">
                      +{a.xpEarned} XP
                    </td>
                    <td className="py-3 px-4 font-mono tabular-nums text-slate-500">
                      {new Date(a.createdAt).toLocaleString('en-IN')}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      <TopRatedResourcesSection featureKey="quizzes" onShowToast={onShowToast} />
    </div>
  );
}
