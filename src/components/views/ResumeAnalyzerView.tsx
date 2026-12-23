import { useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ClipboardCheck,
  FileSearch,
  FileText,
  History,
  Loader2,
  Sparkles,
  Target,
  Upload,
  X,
} from 'lucide-react';
import {
  analyzeResumeWithAi,
  fetchResumeAnalyses,
} from '../../lib/api.ts';
import type { ResumeAnalysisRecord } from '../../types/opportunity.ts';
import { FeaturePhotoSlider } from '../FeaturePhotoSlider.tsx';
import { FEATURE_PHOTO_ALBUMS } from '../../utils/featureSlidesData.ts';
import { TopRatedResourcesSection } from '../TopRatedResourcesSection.tsx';
import {
  detectResumeFileKind,
  extractBase64FromDataUrl,
  formatFileSizeKb,
  isValidPdfBase64,
  MAX_RESUME_PDF_BYTES,
  MAX_RESUME_TEXT_BYTES,
} from '../../utils/careerToolsLogic.ts';

interface ResumeAnalyzerViewProps {
  onShowToast: (msg: string) => void;
}

const TARGET_ROLES = [
  'SDE Intern / B.Tech CSE',
  'Full Stack Web Developer (React + Node.js)',
  'Backend Software Engineer (Java / Python / Go)',
  'AI / ML Engineer Intern',
  'Data Science & Analytics Intern',
  'Cloud & DevOps Engineer',
  'Cybersecurity Analyst Intern',
];

const SAMPLE_CSE_RESUME = `Aarav Sharma — B.Tech CSE (3rd Year, CGPA 8.7/10)
Skills: C++, Python, JavaScript, TypeScript, React, Node.js, Express, PostgreSQL, Git, Docker
Projects:
1. CampusBus Live Tracker — Built a web app using React and Node.js to track college shuttle timings for 600+ students.
2. Smart Notes App — Created a markdown note organizer with JWT login and REST APIs.
Achievements:
- Solved 280+ DSA problems on LeetCode and Codeforces.
- Participated in Smart India Hackathon internal round.`;

interface AttachedPdfState {
  fileName: string;
  base64: string;
  sizeBytes: number;
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Failed to read PDF file.'));
    reader.readAsDataURL(file);
  });
}

export function ResumeAnalyzerView({ onShowToast }: ResumeAnalyzerViewProps) {
  const [resumeText, setResumeText] = useState('');
  const [targetRole, setTargetRole] = useState(TARGET_ROLES[0]);
  const [fileName, setFileName] = useState('Pasted Resume');
  const [attachedPdf, setAttachedPdf] = useState<AttachedPdfState | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [history, setHistory] = useState<ResumeAnalysisRecord[]>([]);
  const [activeReport, setActiveReport] = useState<ResumeAnalysisRecord | null>(null);
  const [loadingHistory, setLoadingHistory] = useState(true);

  useEffect(() => {
    let mounted = true;
    fetchResumeAnalyses()
      .then((res) => {
        if (!mounted) return;
        setHistory(res.analyses);
        if (res.analyses.length > 0) {
          setActiveReport(res.analyses[0]);
        }
      })
      .catch(() => {
        // Non-blocking
      })
      .finally(() => {
        if (mounted) setLoadingHistory(false);
      });
    return () => {
      mounted = false;
    };
  }, []);

  const processSelectedFile = async (file: File) => {
    const kind = detectResumeFileKind(file.name, file.type);
    if (kind === 'unsupported') {
      setError('Unsupported file type. Please upload a .pdf, .txt, .md, .tex, or .rtf resume.');
      return;
    }

    if (kind === 'pdf') {
      if (file.size > MAX_RESUME_PDF_BYTES) {
        setError('Please upload a PDF smaller than 5 MB.');
        return;
      }
      setError(null);
      try {
        const dataUrl = await readFileAsDataUrl(file);
        const base64 = extractBase64FromDataUrl(dataUrl);
        if (!isValidPdfBase64(base64)) {
          setError('This file is not a valid PDF document. Please select a valid .pdf resume.');
          return;
        }
        setAttachedPdf({
          fileName: file.name,
          base64,
          sizeBytes: file.size,
        });
        setFileName(file.name);
        onShowToast(`PDF attached: "${file.name}" (${formatFileSizeKb(file.size)}). Ready for AI analysis!`);
      } catch {
        setError('Could not read the selected PDF file. Please try again.');
      }
      return;
    }

    if (file.size > MAX_RESUME_TEXT_BYTES) {
      setError('Please upload a text resume smaller than 2 MB.');
      return;
    }

    setError(null);
    setAttachedPdf(null);
    setFileName(file.name);

    try {
      const text = await file.text();
      const cleaned = text.replace(/[^\x20-\x7E\n\r\t]/g, ' ').replace(/\s{3,}/g, '\n').trim();
      if (cleaned.length < 80) {
        setError(
          'This file has fewer than 80 readable characters. Please paste your resume text or upload a PDF resume.'
        );
        return;
      }
      setResumeText(cleaned.slice(0, 12000));
      onShowToast(`Loaded "${file.name}" (${cleaned.length} chars).`);
    } catch {
      setError('Could not read the selected file. Try pasting your resume text or uploading a PDF.');
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    await processSelectedFile(file);
  };

  const handleAnalyze = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!attachedPdf && resumeText.trim().length < 80) {
      setError('Please upload a PDF resume or paste at least 80 characters of your resume text so the AI can score it accurately.');
      return;
    }
    setError(null);
    setAnalyzing(true);
    try {
      const { analysis } = await analyzeResumeWithAi({
        resumeText: resumeText.trim() || undefined,
        pdfBase64: attachedPdf?.base64,
        pdfMimeType: attachedPdf ? 'application/pdf' : undefined,
        targetRole,
        fileName: attachedPdf ? attachedPdf.fileName : fileName,
      });
      setActiveReport(analysis);
      setHistory((prev) => [analysis, ...prev.filter((item) => item.id !== analysis.id)]);
      onShowToast(`ATS Audit complete! Score: ${analysis.atsScore}/100.`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to analyze resume right now.';
      setError(msg);
      onShowToast(msg);
    } finally {
      setAnalyzing(false);
    }
  };

  const handleCopyBullet = async (bullet: string) => {
    try {
      await navigator.clipboard.writeText(bullet);
      onShowToast('Rewritten resume bullet copied to clipboard.');
    } catch {
      onShowToast('Select and copy the bullet text directly.');
    }
  };

  const scoreColor = (score: number) => {
    if (score >= 80) return 'text-emerald-700 dark:text-emerald-300 border-emerald-300 bg-emerald-50/90 dark:bg-emerald-950/50';
    if (score >= 60) return 'text-amber-700 dark:text-amber-300 border-amber-300 bg-amber-50/90 dark:bg-amber-950/50';
    return 'text-rose-700 dark:text-rose-300 border-rose-300 bg-rose-50/90 dark:bg-rose-950/50';
  };

  return (
    <div className="space-y-8">
      {/* Architectural Monochrome Hero */}
      <section className="rounded-2xl bg-white dark:bg-[#111113] border border-neutral-200/90 dark:border-neutral-800 p-6 sm:p-8">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-2 text-[11px] font-mono uppercase tracking-[0.15em] text-neutral-500 dark:text-neutral-400">
              <FileSearch className="w-3.5 h-3.5" aria-hidden="true" />
              <span>AI-Powered ATS Audit · B.Tech CSE Placements</span>
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-neutral-950 dark:text-white">
              AI Resume Analyzer
            </h1>
            <p className="text-sm text-neutral-600 dark:text-neutral-400 leading-relaxed">
              Upload your PDF resume (including Overleaf, Canva, or scanned PDFs) or paste resume text to get an instant
              ATS compatibility score, missing CSE recruiter keywords, actionable fixes, and rewritten STAR bullets.
            </p>
          </div>
          <div className="flex items-center gap-3 bg-neutral-50 dark:bg-neutral-900/70 border border-neutral-200/80 dark:border-neutral-800 rounded-xl px-4 py-3 text-xs">
            <History className="w-4 h-4 text-neutral-500" aria-hidden="true" />
            <div>
              <div className="text-neutral-500 dark:text-neutral-400">Saved Audits</div>
              <div className="font-mono tabular-nums text-base font-bold text-neutral-950 dark:text-white">
                {history.length}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Slideable Feature Photo Gallery */}
      <FeaturePhotoSlider
        slides={FEATURE_PHOTO_ALBUMS.resume}
        variant="gallery"
        heading="AI Resume Audit & Placement Prep Slides"
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Upload & Resume Input Form */}
        <form
          onSubmit={handleAnalyze}
          className="lg:col-span-5 bg-white dark:bg-[#111113] border border-neutral-200/90 dark:border-neutral-800 rounded-2xl p-5 sm:p-6 space-y-4"
        >
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-lg font-bold text-neutral-950 dark:text-white">
              Submit Resume for Review
            </h2>
            <button
              type="button"
              onClick={() => {
                setAttachedPdf(null);
                setResumeText(SAMPLE_CSE_RESUME);
                setFileName('Sample_CSE_Resume.txt');
                setError(null);
              }}
              className="text-xs font-semibold text-neutral-900 dark:text-neutral-200 hover:underline underline-offset-4 whitespace-nowrap"
            >
              Load Sample Resume
            </button>
          </div>

          <div>
            <label
              htmlFor="resume-target-role"
              className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1.5"
            >
              Target CSE Role
            </label>
            <select
              id="resume-target-role"
              value={targetRole}
              onChange={(e) => setTargetRole(e.target.value)}
              className="w-full px-3 py-2.5 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-950 text-sm text-neutral-900 dark:text-neutral-100 focus:outline-none focus:ring-2 focus:ring-neutral-900 dark:focus:ring-neutral-200"
            >
              {TARGET_ROLES.map((role) => (
                <option key={role} value={role}>
                  {role}
                </option>
              ))}
            </select>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label
                htmlFor="resume-file-upload"
                className="text-xs font-medium text-neutral-700 dark:text-neutral-300"
              >
                Upload Resume (.pdf, .txt, .md, .tex)
              </label>
              <span className="text-[11px] font-mono text-neutral-500 dark:text-neutral-400 truncate max-w-[160px]">
                {attachedPdf ? attachedPdf.fileName : fileName}
              </span>
            </div>
            <label
              htmlFor="resume-file-upload"
              onDragOver={(e) => {
                e.preventDefault();
                setDragOver(true);
              }}
              onDragLeave={() => setDragOver(false)}
              onDrop={async (e) => {
                e.preventDefault();
                setDragOver(false);
                const dropped = e.dataTransfer.files?.[0];
                if (dropped) await processSelectedFile(dropped);
              }}
              className={`flex flex-col items-center justify-center gap-1.5 px-4 py-4 rounded-xl border border-dashed cursor-pointer transition-colors ${
                dragOver
                  ? 'border-neutral-900 dark:border-white bg-neutral-100 dark:bg-neutral-800/80'
                  : 'border-neutral-300 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-900/50 hover:bg-neutral-100 dark:hover:bg-neutral-900'
              }`}
            >
              <div className="flex items-center gap-2 text-xs font-semibold text-neutral-800 dark:text-neutral-200">
                <Upload className="w-4 h-4" aria-hidden="true" />
                <span>Choose PDF or text file, or drag &amp; drop</span>
              </div>
              <span className="text-[11px] text-neutral-500 dark:text-neutral-400">
                Supports .pdf (up to 5 MB), .txt, .md, .tex
              </span>
              <input
                id="resume-file-upload"
                type="file"
                accept=".pdf,application/pdf,.txt,.md,.tex,.rtf,.json"
                onChange={handleFileUpload}
                className="sr-only"
              />
            </label>

            {attachedPdf && (
              <div
                data-testid="attached-pdf-card"
                className="mt-2.5 flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl border border-emerald-300 dark:border-emerald-800 bg-emerald-50/90 dark:bg-emerald-950/40"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <FileText className="w-4 h-4 text-emerald-700 dark:text-emerald-300 shrink-0" aria-hidden="true" />
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-emerald-950 dark:text-emerald-100 truncate">
                      {attachedPdf.fileName}
                    </div>
                    <div className="text-[11px] font-mono text-emerald-700 dark:text-emerald-300">
                      PDF · {formatFileSizeKb(attachedPdf.sizeBytes)} · Ready for Gemini ATS audit
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setAttachedPdf(null);
                    setFileName('Pasted Resume');
                  }}
                  aria-label="Remove attached PDF"
                  className="p-1.5 rounded-lg text-emerald-800 dark:text-emerald-200 hover:bg-emerald-200/60 dark:hover:bg-emerald-900/60 transition-colors shrink-0"
                >
                  <X className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            )}
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label
                htmlFor="resume-text-input"
                className="text-xs font-medium text-neutral-700 dark:text-neutral-300"
              >
                {attachedPdf ? 'Optional Notes / Target Job Context' : 'Resume Content'}
              </label>
              <span className="font-mono tabular-nums text-[11px] text-neutral-500 dark:text-neutral-400">
                {resumeText.length} chars
              </span>
            </div>
            <textarea
              id="resume-text-input"
              rows={attachedPdf ? 5 : 10}
              value={resumeText}
              onChange={(e) => setResumeText(e.target.value)}
              placeholder={
                attachedPdf
                  ? 'Optional: paste a job description or extra focus notes to tailor the PDF audit...'
                  : 'Paste your education, technical skills, projects, internships, and achievements here...'
              }
              className="w-full px-3.5 py-3 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-950 text-xs sm:text-sm text-neutral-900 dark:text-neutral-100 leading-relaxed focus:outline-none focus:ring-2 focus:ring-neutral-900 dark:focus:ring-neutral-200"
            />
          </div>

          {error && (
            <div
              role="alert"
              className="flex items-start gap-2 p-3 rounded-lg bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800 text-xs text-red-700 dark:text-red-300"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={analyzing}
            className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg bg-neutral-950 hover:bg-neutral-800 text-white dark:bg-white dark:text-neutral-950 dark:hover:bg-neutral-200 disabled:opacity-60 text-sm font-semibold transition-colors"
          >
            {analyzing ? (
              <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
            ) : (
              <Sparkles className="w-4 h-4" aria-hidden="true" />
            )}
            <span>{analyzing ? 'Running AI ATS Analysis...' : 'Analyze Resume with AI'}</span>
          </button>
        </form>

        {/* Right: Structured ATS Report & Past Audits */}
        <div className="lg:col-span-7 space-y-5">
          {activeReport ? (
            <div className="bg-white dark:bg-[#111113] border border-neutral-200/90 dark:border-neutral-800 rounded-2xl p-6 space-y-6">
              {/* Top Score Header */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-neutral-100 dark:border-neutral-800">
                <div className="space-y-1">
                  <div className="inline-flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
                    <Target className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{activeReport.targetRole}</span>
                  </div>
                  <h2 className="font-display text-xl font-bold text-neutral-950 dark:text-white">
                    ATS Readiness Report · {activeReport.fileName}
                  </h2>
                  <p className="text-xs text-neutral-500 dark:text-neutral-400">
                    Analyzed{' '}
                    {new Date(activeReport.createdAt).toLocaleString('en-IN', {
                      day: 'numeric',
                      month: 'short',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </p>
                </div>

                <div
                  className={`flex flex-col items-center justify-center px-5 py-3 rounded-xl border shrink-0 ${scoreColor(
                    activeReport.atsScore
                  )}`}
                >
                  <span className="text-[10px] font-mono uppercase tracking-wider">ATS Score</span>
                  <span className="font-mono tabular-nums text-3xl font-bold leading-none mt-1">
                    {activeReport.atsScore}
                    <span className="text-sm font-medium opacity-75">/100</span>
                  </span>
                </div>
              </div>

              {/* Executive Summary */}
              <div className="p-4 rounded-xl bg-neutral-50 dark:bg-neutral-900/60 border border-neutral-200/80 dark:border-neutral-800 text-sm text-neutral-700 dark:text-neutral-200 leading-relaxed">
                {activeReport.summary}
              </div>

              {/* Missing Keywords */}
              {activeReport.missingKeywords.length > 0 && (
                <div className="space-y-2">
                  <h3 className="font-display text-sm font-bold text-neutral-950 dark:text-white">
                    Missing High-Impact Keywords to Add
                  </h3>
                  <p className="text-xs font-mono text-neutral-700 dark:text-neutral-300 leading-relaxed">
                    {activeReport.missingKeywords.join(' · ')}
                  </p>
                </div>
              )}

              {/* Strengths & Improvements 2-Col */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-4 rounded-xl bg-neutral-50 dark:bg-neutral-900/50 border border-neutral-200/80 dark:border-neutral-800 space-y-2">
                  <h3 className="font-display text-sm font-bold text-neutral-950 dark:text-white flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" aria-hidden="true" />
                    <span>Strengths</span>
                  </h3>
                  <ul className="space-y-1.5 text-xs text-neutral-600 dark:text-neutral-300 leading-relaxed">
                    {activeReport.strengths.map((s, idx) => (
                      <li key={idx}>• {s}</li>
                    ))}
                  </ul>
                </div>

                <div className="p-4 rounded-xl bg-neutral-50 dark:bg-neutral-900/50 border border-neutral-200/80 dark:border-neutral-800 space-y-2">
                  <h3 className="font-display text-sm font-bold text-neutral-950 dark:text-white flex items-center gap-1.5">
                    <AlertCircle className="w-4 h-4 text-amber-600" aria-hidden="true" />
                    <span>Priority Improvements</span>
                  </h3>
                  <ul className="space-y-1.5 text-xs text-neutral-600 dark:text-neutral-300 leading-relaxed">
                    {activeReport.improvements.map((imp, idx) => (
                      <li key={idx}>• {imp}</li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* Rewritten STAR Bullets */}
              {activeReport.rewrittenBullets.length > 0 && (
                <div className="space-y-2.5">
                  <h3 className="font-display text-sm font-bold text-neutral-950 dark:text-white">
                    AI-Rewritten High-Impact Resume Bullets (Click to Copy)
                  </h3>
                  <div className="space-y-2">
                    {activeReport.rewrittenBullets.map((bullet, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => handleCopyBullet(bullet)}
                        className="w-full text-left p-3.5 rounded-xl bg-neutral-50 hover:bg-neutral-100 dark:bg-neutral-900/60 dark:hover:bg-neutral-900 border border-neutral-200/80 dark:border-neutral-800 flex items-start justify-between gap-3 transition-colors"
                      >
                        <span className="text-xs sm:text-sm text-neutral-800 dark:text-neutral-200 leading-relaxed">
                          {bullet}
                        </span>
                        <ClipboardCheck
                          className="w-4 h-4 text-neutral-500 shrink-0 mt-0.5"
                          aria-hidden="true"
                        />
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="bg-white dark:bg-[#111113] border border-neutral-200/90 dark:border-neutral-800 rounded-2xl p-10 text-center space-y-3">
              <FileText className="w-9 h-9 text-neutral-400 mx-auto" aria-hidden="true" />
              <h2 className="font-display text-lg font-bold text-neutral-950 dark:text-white">
                {loadingHistory ? 'Loading past resume audits...' : 'Ready to audit your CSE resume'}
              </h2>
              <p className="text-sm text-neutral-500 dark:text-neutral-400 max-w-md mx-auto">
                Paste your resume text or click &ldquo;Load Sample Resume&rdquo; on the left to get an
                AI ATS score, keyword gaps, and upgraded project bullets.
              </p>
            </div>
          )}

          {/* Past Resume Audits */}
          {history.length > 1 && (
            <div className="bg-white dark:bg-[#111113] border border-neutral-200/90 dark:border-neutral-800 rounded-2xl p-5 space-y-3">
              <h3 className="font-display text-sm font-bold text-neutral-950 dark:text-white">
                Previous Resume Audits
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {history.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveReport(item)}
                    className={`text-left p-3 rounded-xl border transition-colors ${
                      activeReport?.id === item.id
                        ? 'border-neutral-950 dark:border-white bg-neutral-50 dark:bg-neutral-900'
                        : 'border-neutral-200 dark:border-neutral-800 hover:border-neutral-400'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-neutral-950 dark:text-white truncate">
                        {item.targetRole}
                      </span>
                      <span className="font-mono tabular-nums text-xs font-bold text-neutral-900 dark:text-neutral-100 shrink-0">
                        {item.atsScore}/100
                      </span>
                    </div>
                    <div className="text-[11px] text-neutral-500 dark:text-neutral-400 mt-1 truncate">
                      {item.fileName} · {new Date(item.createdAt).toLocaleDateString('en-IN')}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      <TopRatedResourcesSection featureKey="resume" onShowToast={onShowToast} />
    </div>
  );
}
