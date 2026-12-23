import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
} from 'react';
import {
  AlertTriangle,
  Check,
  Code2,
  Coins,
  Copy,
  Download,
  ExternalLink,
  FolderOpen,
  Gamepad2,
  Globe,
  History,
  Layers,
  Loader2,
  Maximize2,
  MessageSquare,
  Minimize2,
  Monitor,
  Pencil,
  Play,
  Plus,
  RefreshCw,
  RotateCcw,
  Send,
  Smartphone,
  Sparkles,
  Square,
  Tablet,
  Trash2,
  Undo2,
  Wand2,
  Wrench,
  Zap,
} from 'lucide-react';
import {
  deleteStudioApp,
  fetchStudioState,
  sendStudioChatMessage,
  streamStudioMiniApp,
  type StudioModelAvailability,
} from '../../lib/api.ts';
import type { StudioAppRecord, TokenTransactionRecord } from '../../types/opportunity.ts';
import {
  extractMiniAppHtml,
  formatContextWindowLabel,
  GEMINI_CONTEXT_TOKEN_LIMIT,
  PROVIDER_KEY_CONSOLES,
  STUDIO_QUICK_REFINE_ACTIONS,
  UTSARANG_LLM_MODELS,
  wrapPreviewHtmlWithErrorBridge,
  type LlmProviderId,
  type ProviderConsoleLink,
  type StudioBuildCategory,
  type StudioBuildSpeed,
  type StudioPreviewViewport,
} from '../../utils/aiStudioLogic.ts';
import { TopRatedResourcesSection } from '../TopRatedResourcesSection.tsx';

interface AiStudioViewProps {
  tokenBalance: number;
  onTokensUpdated: (nextBalance: number) => void;
  onShowToast: (msg: string) => void;
}

interface StudioChatTurn {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  modelLabel?: string;
  tokensSpent?: number;
  sources?: Array<{ url: string; title?: string }>;
}

interface StudioBuildChatTurn {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  appTitle?: string;
  modelLabel?: string;
  tokensSpent?: number;
  durationSec?: string;
}

interface BuildVersionSnapshot {
  version: number;
  title: string;
  prompt: string;
  modelId: string;
  htmlCode: string;
  createdAt: string;
}

const CHAT_PRESETS = [
  { id: 'general', label: 'Gemini Assistant' },
  { id: 'cse-tutor', label: 'CSE & DSA Tutor' },
  { id: 'code-debugger', label: 'Code Debugger' },
  { id: 'startup-strategist', label: 'Architecture & Ideas' },
] as const;

const CHAT_STARTERS = [
  'Explain dynamic programming vs greedy with 2 concrete coding problems and Big-O complexity.',
  'Compare Microservices vs Modular Monolith for a B.Tech final-year capstone project.',
  'Write a clean Python script to benchmark quicksort vs mergesort with random arrays.',
  'Give me a 14-day placement prep sprint covering OS, DBMS, CN, and top DSA patterns.',
];

const BUILD_CATEGORIES: Array<{
  id: StudioBuildCategory;
  label: string;
  icon: typeof Wand2;
}> = [
  { id: 'auto', label: 'Auto', icon: Sparkles },
  { id: 'game', label: 'Playable Game', icon: Gamepad2 },
  { id: 'website', label: 'Working Website', icon: Globe },
  { id: 'tool', label: 'Interactive Tool', icon: Wrench },
];

const BUILD_STARTERS: Array<{
  title: string;
  category: StudioBuildCategory;
  badge: string;
  prompt: string;
}> = [
  {
    title: 'Neon Space Shooter',
    category: 'game',
    badge: 'Game',
    prompt:
      'Build a playable 60fps HTML5 Canvas Neon Space Shooter game with smooth player ship movement (Arrow keys / WASD + Spacebar to shoot, plus clickable on-screen controls), enemy asteroid & drone waves, score + lives + level HUD, Start/Pause/Restart buttons, and a crisp Game Over replay screen.',
  },
  {
    title: 'Retro Arcade Snake',
    category: 'game',
    badge: 'Game',
    prompt:
      'Build a playable HTML5 Canvas Retro Snake game with speed selector (Chill/Normal/Turbo), golden bonus fruit, score & in-memory high score counter, Arrow/WASD keyboard controls plus clickable directional D-pad buttons, and Start/Pause/Restart buttons.',
  },
  {
    title: 'Physics Brick Breaker',
    category: 'game',
    badge: 'Game',
    prompt:
      'Build a playable 60fps HTML5 Canvas Brick Breaker arcade game with paddle mouse/touch/arrow control, multi-row destructible neon bricks, combo multiplier, multi-ball power-up, lives HUD, and Start/Pause/Restart controls.',
  },
  {
    title: 'Developer SaaS Website',
    category: 'website',
    badge: 'Website',
    prompt:
      'Build a complete working developer SaaS & portfolio website called "DevCraft Studio" with a sticky navigation bar that smoothly switches between Home, Features, Pricing (monthly/annual toggle), Projects filter, and a working Contact modal/form with instant inline confirmation.',
  },
  {
    title: 'Hackathon Event Hub',
    category: 'website',
    badge: 'Website',
    prompt:
      'Build a working multi-section Hackathon Event Website ("CodePulse 2026") with live countdown timer, interactive Track filter tabs (AI, Web3, Systems), expandable FAQ accordion, Schedule timeline, and a working Team Registration modal with instant confirmation.',
  },
  {
    title: 'Pomodoro + Task Board',
    category: 'tool',
    badge: 'Tool',
    prompt:
      'Build an interactive Focus Pomodoro Timer & Study Task Board tool with 25/50m Focus & Break presets, Play/Pause/Reset timer ring, add/complete/delete task checklist, daily focus session counter, and summary copy button.',
  },
];

const INITIAL_BUILD_WELCOME: StudioBuildChatTurn = {
  id: 'build-welcome',
  role: 'assistant',
  text: 'Welcome to fast streaming AI Studio Build. Pick Fast mode for near-instant builds, stream live HTML5 code in real time, refine with 1-click upgrade chips, and track live token usage.',
  modelLabel: 'AI Studio Build',
};

function formatDateShort(iso: string): string {
  try {
    return new Date(iso).toLocaleString('en-IN', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return iso;
  }
}

export function AiStudioView({
  tokenBalance,
  onTokensUpdated,
  onShowToast,
}: AiStudioViewProps) {
  const [subTab, setSubTab] = useState<'chatbot' | 'studio' | 'apps'>('chatbot');
  const [loadingState, setLoadingState] = useState(true);
  const [models, setModels] = useState<StudioModelAvailability[]>(() =>
    UTSARANG_LLM_MODELS.map((m) => ({ ...m, available: m.provider === 'gemini' }))
  );
  const [selectedModelId, setSelectedModelId] = useState<string>('gemini-3.5-flash-lite');
  const [providerFilter, setProviderFilter] = useState<'all' | LlmProviderId>('all');
  const [speedMode, setSpeedMode] = useState<StudioBuildSpeed>('fast');
  const [providerConsoles, setProviderConsoles] = useState<readonly ProviderConsoleLink[]>(
    PROVIDER_KEY_CONSOLES
  );
  const [providerAvailability, setProviderAvailability] = useState<Record<LlmProviderId, boolean>>({
    gemini: true,
    openai: false,
    anthropic: false,
    groq: false,
  });
  const [savedApps, setSavedApps] = useState<StudioAppRecord[]>([]);
  const [transactions, setTransactions] = useState<TokenTransactionRecord[]>([]);
  const [lastTokensSpent, setLastTokensSpent] = useState<number | null>(null);
  const [studioError, setStudioError] = useState<string | null>(null);

  // Chatbot state
  const [preset, setPreset] = useState<string>('general');
  const [webGrounding, setWebGrounding] = useState<boolean>(false);
  const [chatInput, setChatInput] = useState('');
  const [chatBusy, setChatBusy] = useState(false);
  const [chatTurns, setChatTurns] = useState<StudioChatTurn[]>([
    {
      id: 'welcome-turn',
      role: 'assistant',
      text: `Hello! Ask anything with Gemini (${GEMINI_CONTEXT_TOKEN_LIMIT.toLocaleString()} context window) or switch between OpenAI, Anthropic, and Groq — or open AI Studio Build to stream playable games and working websites live. Each run shows your reduced UTSARANG token balance live.`,
      modelLabel: 'Gemini Assistant',
    },
  ]);
  const chatFeedRef = useRef<HTMLDivElement | null>(null);

  // Google AI Studio Build conversational streaming workbench state
  const [buildCategory, setBuildCategory] = useState<StudioBuildCategory>('auto');
  const [appTitle, setAppTitle] = useState('');
  const [buildInput, setBuildInput] = useState('');
  const [builderBusy, setBuilderBusy] = useState(false);
  const [streamingRawText, setStreamingRawText] = useState('');
  const [streamingPhase, setStreamingPhase] = useState<string>('');
  const [buildElapsedMs, setBuildElapsedMs] = useState(0);
  const [activeApp, setActiveApp] = useState<StudioAppRecord | null>(null);
  const [versionHistory, setVersionHistory] = useState<BuildVersionSnapshot[]>([]);
  const [buildChatTurns, setBuildChatTurns] = useState<StudioBuildChatTurn[]>([
    INITIAL_BUILD_WELCOME,
  ]);
  const [builderPane, setBuilderPane] = useState<'preview' | 'split' | 'code'>('preview');
  const [previewViewport, setPreviewViewport] = useState<StudioPreviewViewport>('desktop');
  const [previewNonce, setPreviewNonce] = useState(0);
  const [isPreviewFullscreen, setIsPreviewFullscreen] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);
  const [previewRuntimeError, setPreviewRuntimeError] = useState<{
    message: string;
    line: number | null;
  } | null>(null);
  const [isEditingCode, setIsEditingCode] = useState(false);
  const [codeDraft, setCodeDraft] = useState('');

  const buildChatFeedRef = useRef<HTMLDivElement | null>(null);
  const buildAbortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    if (chatFeedRef.current) {
      chatFeedRef.current.scrollTop = chatFeedRef.current.scrollHeight;
    }
  }, [chatTurns.length, chatBusy]);

  useEffect(() => {
    if (buildChatFeedRef.current) {
      buildChatFeedRef.current.scrollTop = buildChatFeedRef.current.scrollHeight;
    }
  }, [buildChatTurns.length, builderBusy, streamingRawText.length]);

  // Live elapsed timer during build streaming
  useEffect(() => {
    if (!builderBusy) return;
    const start = performance.now();
    setBuildElapsedMs(0);
    const timer = window.setInterval(() => {
      setBuildElapsedMs(Math.round(performance.now() - start));
    }, 100);
    return () => window.clearInterval(timer);
  }, [builderBusy]);

  // Listen for runtime errors inside sandboxed iframe preview
  useEffect(() => {
    const onMessage = (evt: MessageEvent) => {
      const data = evt.data as
        | { source?: string; type?: string; message?: string; line?: number | null }
        | undefined;
      if (data && data.source === 'utsarang-preview' && data.type === 'runtime-error') {
        setPreviewRuntimeError({
          message: String(data.message || 'Runtime JavaScript error'),
          line: typeof data.line === 'number' ? data.line : null,
        });
      }
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, []);

  const selectedModel = useMemo(
    () => models.find((m) => m.id === selectedModelId) ?? models[0],
    [models, selectedModelId]
  );

  const visibleModels = useMemo(
    () =>
      providerFilter === 'all'
        ? models
        : models.filter((m) => m.provider === providerFilter),
    [models, providerFilter]
  );

  const normalizedActiveHtml = useMemo(
    () => (activeApp ? extractMiniAppHtml(activeApp.htmlCode) : ''),
    [activeApp]
  );

  const previewSrcDoc = useMemo(
    () => (normalizedActiveHtml ? wrapPreviewHtmlWithErrorBridge(normalizedActiveHtml) : ''),
    [normalizedActiveHtml]
  );

  const activeCodeStats = useMemo(() => {
    if (!normalizedActiveHtml) return { lines: 0, kb: '0.0' };
    const lines = normalizedActiveHtml.split('\n').length;
    const kb = (new Blob([normalizedActiveHtml]).size / 1024).toFixed(1);
    return { lines, kb };
  }, [normalizedActiveHtml]);

  const contextRefineChips = useMemo(
    () =>
      STUDIO_QUICK_REFINE_ACTIONS.filter(
        (action) =>
          action.categories.includes(buildCategory) || buildCategory === 'auto'
      ).slice(0, 4),
    [buildCategory]
  );

  const loadWorkspace = useCallback(async () => {
    setLoadingState(true);
    try {
      const data = await fetchStudioState();
      setModels(data.models);
      setProviderAvailability(data.providers);
      if (data.providerConsoles && data.providerConsoles.length > 0) {
        setProviderConsoles(data.providerConsoles);
      }
      setSavedApps(data.apps);
      setTransactions(data.transactions ?? []);
      onTokensUpdated(data.utsarangTokens);
      if (data.apps.length > 0 && !activeApp) {
        setActiveApp(data.apps[0]);
      }
      const currentIsAvailable = data.models.some(
        (m) => m.id === selectedModelId && m.available
      );
      if (!currentIsAvailable) {
        const firstActive = data.models.find((m) => m.available);
        if (firstActive) setSelectedModelId(firstActive.id);
      }
    } catch (err) {
      setStudioError(
        err instanceof Error ? err.message : 'Unable to load AI Studio state.'
      );
    } finally {
      setLoadingState(false);
    }
  }, [activeApp, onTokensUpdated, selectedModelId]);

  useEffect(() => {
    void loadWorkspace();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const recordTokenUsage = useCallback(
    (nextBalance: number, tokensSpent: number, tx: TokenTransactionRecord | null) => {
      onTokensUpdated(nextBalance);
      if (tokensSpent > 0) {
        setLastTokensSpent(tokensSpent);
      }
      if (tx) {
        setTransactions((prev) => [tx, ...prev.filter((item) => item.id !== tx.id)].slice(0, 30));
      }
    },
    [onTokensUpdated]
  );

  const handleSendChat = async (e?: FormEvent, overridePrompt?: string) => {
    if (e) e.preventDefault();
    const cleanText = (overridePrompt ?? chatInput).trim();
    if (!cleanText || chatBusy) return;

    setStudioError(null);
    const userTurn: StudioChatTurn = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: cleanText,
    };
    setChatTurns((prev) => [...prev, userTurn]);
    if (!overridePrompt) setChatInput('');
    setChatBusy(true);

    try {
      const res = await sendStudioChatMessage({
        message: cleanText,
        modelId: selectedModel.id,
        preset,
        webGrounding,
        speedMode,
        history: chatTurns
          .filter((t) => t.id !== 'welcome-turn')
          .slice(-12)
          .map((t) => ({ role: t.role, text: t.text })),
      });

      recordTokenUsage(res.utsarangTokens, res.tokensSpent, res.transaction);
      setChatTurns((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          text: res.reply,
          modelLabel: `${selectedModel.providerName} · ${res.modelUsed}`,
          tokensSpent: res.tokensSpent,
          sources: res.sources,
        },
      ]);
      if (res.tokensSpent > 0) {
        onShowToast(
          `−${res.tokensSpent.toLocaleString('en-US')} tokens used · ${res.utsarangTokens.toLocaleString('en-US')} left`
        );
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Chatbot request failed.';
      setStudioError(msg);
      setChatTurns((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          role: 'assistant',
          text: `Could not complete response: ${msg}`,
          modelLabel: selectedModel.label,
        },
      ]);
    } finally {
      setChatBusy(false);
    }
  };

  const handleStartNewBuildProject = () => {
    if (builderBusy) {
      buildAbortRef.current?.abort();
    }
    setActiveApp(null);
    setVersionHistory([]);
    setAppTitle('');
    setBuildInput('');
    setStreamingRawText('');
    setPreviewRuntimeError(null);
    setIsEditingCode(false);
    setBuildChatTurns([INITIAL_BUILD_WELCOME]);
    setStudioError(null);
    setIsPreviewFullscreen(false);
  };

  const handleStopBuild = () => {
    buildAbortRef.current?.abort();
    buildAbortRef.current = null;
    setBuilderBusy(false);
    setStreamingPhase('');
    onShowToast('Build stopped.');
  };

  const handleBuildSubmit = async (options?: {
    overridePrompt?: string;
    overrideCategory?: StudioBuildCategory;
    overrideTitle?: string;
    forceNewProject?: boolean;
  }) => {
    const promptToRun = (options?.overridePrompt ?? buildInput).trim();
    if (promptToRun.length < 4 || builderBusy) {
      if (!builderBusy) {
        setStudioError('Describe the playable game or working website in at least 4 characters.');
      }
      return;
    }

    const effectiveCategory = options?.overrideCategory ?? buildCategory;
    const isRefining = !options?.forceNewProject && Boolean(activeApp);
    const effectiveTitle = isRefining
      ? activeApp?.title
      : (options?.overrideTitle ?? appTitle).trim() || undefined;

    if (options?.overrideCategory) {
      setBuildCategory(options.overrideCategory);
    }
    if (options?.forceNewProject) {
      setActiveApp(null);
      setVersionHistory([]);
      setAppTitle(options?.overrideTitle ?? '');
    }

    setStudioError(null);
    setPreviewRuntimeError(null);
    setIsEditingCode(false);
    setStreamingRawText('');
    setStreamingPhase('Connecting to fast build stream…');

    const userTurn: StudioBuildChatTurn = {
      id: `bu-${Date.now()}`,
      role: 'user',
      text: promptToRun,
    };
    const priorTurns = options?.forceNewProject
      ? []
      : buildChatTurns.filter((t) => t.id !== 'build-welcome').slice(-8);

    setBuildChatTurns(
      options?.forceNewProject ? [INITIAL_BUILD_WELCOME, userTurn] : [...buildChatTurns, userTurn]
    );
    if (!options?.overridePrompt) {
      setBuildInput('');
    }
    setBuilderBusy(true);

    const startedAt = performance.now();
    const abortCtrl = new AbortController();
    buildAbortRef.current = abortCtrl;

    try {
      const res = await streamStudioMiniApp(
        {
          prompt: promptToRun,
          modelId: selectedModel.id,
          title: effectiveTitle,
          buildCategory: effectiveCategory,
          speedMode,
          buildHistory: priorTurns.map((t) => ({ role: t.role, text: t.text })),
          previousHtmlCode: isRefining && activeApp ? activeApp.htmlCode : undefined,
        },
        {
          signal: abortCtrl.signal,
          onStatus: (info) => {
            setStreamingPhase(
              info.modelUsed ? `Streaming code via ${info.modelUsed}…` : 'Generating app code…'
            );
          },
          onDelta: (_chunk, assembled) => {
            setStreamingRawText(assembled);
          },
        }
      );

      const elapsedSec = ((performance.now() - startedAt) / 1000).toFixed(1);
      recordTokenUsage(res.utsarangTokens, res.tokensSpent, res.transaction);
      setSavedApps((prev) => [res.app, ...prev]);
      setActiveApp(res.app);
      setVersionHistory((prev) => {
        const base = options?.forceNewProject ? [] : prev;
        return [
          ...base,
          {
            version: base.length + 1,
            title: res.app.title,
            prompt: promptToRun,
            modelId: res.app.modelId,
            htmlCode: res.app.htmlCode,
            createdAt: res.app.createdAt,
          },
        ];
      });
      setPreviewNonce((n) => n + 1);
      setStreamingRawText('');

      const note =
        res.assistantNote?.trim() ||
        `Built "${res.app.title}" in ${elapsedSec}s. Interact with the live preview or use 1-click refine chips below.`;

      setBuildChatTurns((prev) => [
        ...prev,
        {
          id: `ba-${Date.now()}`,
          role: 'assistant',
          text: note,
          appTitle: res.app.title,
          modelLabel: `${selectedModel.providerName} · ${res.app.modelId}`,
          tokensSpent: res.tokensSpent,
          durationSec: elapsedSec,
        },
      ]);

      onShowToast(
        `${isRefining ? 'Updated' : 'Built'} "${res.app.title}" in ${elapsedSec}s (−${res.tokensSpent.toLocaleString('en-US')} tokens)`
      );
    } catch (err) {
      if ((err as { name?: string })?.name === 'AbortError') {
        return;
      }
      const msg = err instanceof Error ? err.message : 'Failed to build app.';
      setStudioError(msg);
      setBuildChatTurns((prev) => [
        ...prev,
        {
          id: `berr-${Date.now()}`,
          role: 'assistant',
          text: `Build failed: ${msg}`,
          modelLabel: selectedModel.label,
        },
      ]);
    } finally {
      buildAbortRef.current = null;
      setBuilderBusy(false);
      setStreamingPhase('');
    }
  };

  const handleBuildKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      void handleBuildSubmit();
    }
  };

  const handleRestoreVersion = (snapshot: BuildVersionSnapshot) => {
    if (!activeApp) return;
    setActiveApp({
      ...activeApp,
      title: snapshot.title,
      htmlCode: snapshot.htmlCode,
      modelId: snapshot.modelId,
    });
    setPreviewRuntimeError(null);
    setIsEditingCode(false);
    setPreviewNonce((n) => n + 1);
    onShowToast(`Restored v${snapshot.version} (${snapshot.title})`);
  };

  const handleToggleCodeEditor = () => {
    if (!isEditingCode) {
      setCodeDraft(normalizedActiveHtml);
      setIsEditingCode(true);
      if (builderPane === 'preview') setBuilderPane('split');
    } else {
      setIsEditingCode(false);
    }
  };

  const handleApplyCodeDraft = () => {
    if (!activeApp) return;
    const clean = extractMiniAppHtml(codeDraft);
    setActiveApp({ ...activeApp, htmlCode: clean });
    setPreviewRuntimeError(null);
    setPreviewNonce((n) => n + 1);
    setIsEditingCode(false);
    onShowToast('Live code updated in preview!');
  };

  const handleCopyHtml = async () => {
    if (!normalizedActiveHtml) return;
    try {
      await navigator.clipboard.writeText(normalizedActiveHtml);
      setCopiedCode(true);
      onShowToast('HTML code copied to clipboard');
      setTimeout(() => setCopiedCode(false), 1800);
    } catch {
      onShowToast('Could not copy automatically — select code manually.');
    }
  };

  const handleDownloadHtml = (appItem: StudioAppRecord) => {
    const cleanHtml = extractMiniAppHtml(appItem.htmlCode);
    const blob = new Blob([cleanHtml], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const safeSlug =
      appItem.title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '') || 'utsarang-app';
    a.href = url;
    a.download = `${safeSlug}.html`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleDeleteApp = async (id: number) => {
    try {
      await deleteStudioApp(id);
      setSavedApps((prev) => {
        const remaining = prev.filter((a) => a.id !== id);
        if (activeApp?.id === id) {
          setActiveApp(remaining[0] ?? null);
        }
        return remaining;
      });
      onShowToast('Saved project deleted');
    } catch (err) {
      onShowToast(err instanceof Error ? err.message : 'Could not delete project.');
    }
  };

  const switchToActiveGemini = () => {
    const geminiFallback =
      models.find((m) => m.provider === 'gemini' && m.available) ?? models[0];
    if (geminiFallback) {
      setSelectedModelId(geminiFallback.id);
      setStudioError(null);
    }
  };

  const viewportWidthClass =
    previewViewport === 'mobile'
      ? 'w-[390px] max-w-full border-x border-neutral-200 dark:border-neutral-800 shadow-sm'
      : previewViewport === 'tablet'
        ? 'w-[768px] max-w-full border-x border-neutral-200 dark:border-neutral-800 shadow-sm'
        : 'w-full';

  return (
    <div className="space-y-5 pb-16">
      {/* Studio Header */}
      <section className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#111113] p-5 sm:p-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="text-[11px] font-mono uppercase tracking-[0.14em] text-neutral-500 dark:text-neutral-400">
              Gemini &amp; Multi-Model Studio · Live Streaming Build
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-neutral-950 dark:text-white">
              UTSARANG AI Studio
            </h1>
            <p className="text-sm text-neutral-600 dark:text-neutral-400 max-w-2xl">
              Stream playable games, working websites, and multi-model answers fast. Starts with
              1,000,000 Tokens and deducts real usage live on every ask and build.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <div
              data-testid="studio-token-meter"
              className="inline-flex items-center gap-2 px-3 py-2 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-950 text-xs"
            >
              <Coins className="w-3.5 h-3.5 text-amber-500 shrink-0" aria-hidden="true" />
              <span className="font-mono tabular-nums font-bold text-neutral-950 dark:text-white">
                {tokenBalance.toLocaleString('en-US')}
              </span>
              <span className="text-neutral-500 dark:text-neutral-400">left</span>
              {lastTokensSpent !== null && lastTokensSpent > 0 && (
                <span
                  data-testid="last-token-reduction"
                  className="ml-1 pl-2 border-l border-neutral-200 dark:border-neutral-800 font-mono tabular-nums font-semibold text-amber-600 dark:text-amber-400"
                >
                  −{lastTokensSpent.toLocaleString('en-US')}
                </span>
              )}
            </div>

            <button
              type="button"
              onClick={() => void loadWorkspace()}
              disabled={loadingState}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950 text-xs font-medium text-neutral-700 dark:text-neutral-300 hover:border-neutral-400 dark:hover:border-neutral-600 transition-colors"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${loadingState ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              <span>Refresh</span>
            </button>
          </div>
        </div>

        {/* Speed Mode + Model Selector Strip */}
        <div className="mt-5 pt-4 border-t border-neutral-200/80 dark:border-neutral-800/80 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold text-neutral-800 dark:text-neutral-200">
              Model &amp; Build Speed
            </span>

            <div className="flex flex-wrap items-center gap-2">
              <div
                role="group"
                aria-label="Build speed mode"
                className="inline-flex rounded-lg border border-neutral-200 dark:border-neutral-800 p-0.5 bg-neutral-50 dark:bg-neutral-950"
              >
                <button
                  type="button"
                  onClick={() => setSpeedMode('fast')}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors ${
                    speedMode === 'fast'
                      ? 'bg-neutral-950 text-white dark:bg-white dark:text-neutral-950'
                      : 'text-neutral-600 dark:text-neutral-400'
                  }`}
                >
                  <Zap className="w-3 h-3" aria-hidden="true" />
                  <span>Fast (Instant)</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSpeedMode('quality')}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors ${
                    speedMode === 'quality'
                      ? 'bg-neutral-950 text-white dark:bg-white dark:text-neutral-950'
                      : 'text-neutral-600 dark:text-neutral-400'
                  }`}
                >
                  <Sparkles className="w-3 h-3" aria-hidden="true" />
                  <span>Quality (Deep)</span>
                </button>
              </div>

              <span className="text-[11px] font-mono text-neutral-500 dark:text-neutral-400">
                {selectedModel.label} · {formatContextWindowLabel(selectedModel.contextLimitTokens)}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: 'all', label: `All Models (${models.length})` },
                {
                  id: 'openai',
                  label: `ChatGPT & UTSARANG (${models.filter((m) => m.provider === 'openai').length})`,
                },
                {
                  id: 'gemini',
                  label: `Gemini (${models.filter((m) => m.provider === 'gemini').length})`,
                },
                {
                  id: 'anthropic',
                  label: `Claude (${models.filter((m) => m.provider === 'anthropic').length})`,
                },
                {
                  id: 'groq',
                  label: `Groq (${models.filter((m) => m.provider === 'groq').length})`,
                },
              ] as const
            ).map((pf) => (
              <button
                key={pf.id}
                type="button"
                onClick={() => setProviderFilter(pf.id)}
                className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition-colors whitespace-nowrap ${
                  providerFilter === pf.id
                    ? 'bg-neutral-950 text-white dark:bg-white dark:text-neutral-950'
                    : 'bg-neutral-100 dark:bg-neutral-900 text-neutral-700 dark:text-neutral-300 hover:bg-neutral-200 dark:hover:bg-neutral-800'
                }`}
              >
                {pf.label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-2.5 max-h-[280px] overflow-y-auto pr-1">
            {visibleModels.map((m) => {
              const isSelected = m.id === selectedModel.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => {
                    setSelectedModelId(m.id);
                    setStudioError(null);
                  }}
                  className={`text-left p-3 rounded-xl border transition-colors ${
                    isSelected
                      ? 'border-neutral-950 dark:border-white bg-neutral-950 text-white dark:bg-white dark:text-neutral-950'
                      : 'border-neutral-200 dark:border-neutral-800 bg-neutral-50/70 dark:bg-neutral-950 hover:border-neutral-400 dark:hover:border-neutral-600'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1.5">
                    <span
                      className={`text-[10px] font-mono uppercase tracking-wider ${
                        isSelected
                          ? 'text-neutral-300 dark:text-neutral-600'
                          : 'text-neutral-500 dark:text-neutral-400'
                      }`}
                    >
                      {m.providerName}
                    </span>
                    <span
                      className={`text-[10px] font-mono font-semibold ${
                        m.available
                          ? isSelected
                            ? 'text-emerald-300 dark:text-emerald-700'
                            : 'text-emerald-600 dark:text-emerald-400'
                          : isSelected
                            ? 'text-amber-300 dark:text-amber-700'
                            : 'text-amber-600 dark:text-amber-400'
                      }`}
                    >
                      {m.available ? 'Active' : 'Key Needed'}
                    </span>
                  </div>
                  <div className="text-xs font-semibold mt-1 truncate">{m.label}</div>
                  <div
                    className={`text-[11px] font-mono mt-0.5 truncate ${
                      isSelected
                        ? 'text-neutral-300 dark:text-neutral-700'
                        : 'text-neutral-500 dark:text-neutral-400'
                    }`}
                  >
                    {formatContextWindowLabel(m.contextLimitTokens)} · Metered from 1M pool
                  </div>
                </button>
              );
            })}
          </div>

          {/* External LLM Key Consoles (Server Secrets Reference) */}
          <div className="rounded-xl border border-neutral-200/80 dark:border-neutral-800 bg-neutral-50/80 dark:bg-neutral-950/70 p-3 flex flex-col lg:flex-row lg:items-center justify-between gap-2.5">
            <div className="text-[11px] text-neutral-600 dark:text-neutral-400">
              <strong className="text-neutral-950 dark:text-white">
                External LLM Key Consoles:
              </strong>{' '}
              Configure <span className="font-mono">OPENAI_API_KEY</span> for{' '}
              <strong className="text-neutral-900 dark:text-neutral-200">UTSARANG Model</strong>{' '}
              (or Anthropic / Groq keys) in{' '}
              <span className="font-mono">Settings → Secrets</span> on the server.
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {providerConsoles.map((pc) => {
                const isActive = providerAvailability[pc.provider];
                return (
                  <a
                    key={pc.provider}
                    href={pc.keysUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#111113] hover:border-neutral-400 dark:hover:border-neutral-600 text-[11px] font-medium text-neutral-800 dark:text-neutral-200 transition-colors whitespace-nowrap"
                  >
                    <span
                      className={`font-mono text-[10px] font-bold ${
                        isActive
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-amber-600 dark:text-amber-400'
                      }`}
                    >
                      {isActive ? 'ON' : pc.envVarName}
                    </span>
                    <span>{pc.name}</span>
                    <ExternalLink className="w-3 h-3 text-neutral-400" aria-hidden="true" />
                  </a>
                );
              })}
            </div>
          </div>
        </div>

        {/* Mode Switcher */}
        <div className="mt-4 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setSubTab('chatbot')}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
              subTab === 'chatbot'
                ? 'bg-neutral-950 text-white dark:bg-white dark:text-neutral-950'
                : 'bg-neutral-100 dark:bg-neutral-900 text-neutral-700 dark:text-neutral-300 hover:bg-neutral-200 dark:hover:bg-neutral-800'
            }`}
          >
            <MessageSquare className="w-3.5 h-3.5" aria-hidden="true" />
            <span>AI Chatbot</span>
          </button>

          <button
            type="button"
            onClick={() => setSubTab('studio')}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
              subTab === 'studio'
                ? 'bg-neutral-950 text-white dark:bg-white dark:text-neutral-950'
                : 'bg-neutral-100 dark:bg-neutral-900 text-neutral-700 dark:text-neutral-300 hover:bg-neutral-200 dark:hover:bg-neutral-800'
            }`}
          >
            <Wand2 className="w-3.5 h-3.5" aria-hidden="true" />
            <span>AI Studio Build</span>
          </button>

          <button
            type="button"
            onClick={() => setSubTab('apps')}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
              subTab === 'apps'
                ? 'bg-neutral-950 text-white dark:bg-white dark:text-neutral-950'
                : 'bg-neutral-100 dark:bg-neutral-900 text-neutral-700 dark:text-neutral-300 hover:bg-neutral-200 dark:hover:bg-neutral-800'
            }`}
          >
            <FolderOpen className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Saved Apps &amp; Usage ({savedApps.length})</span>
          </button>
        </div>
      </section>

      {/* Alert Banner */}
      {studioError && (
        <div
          role="alert"
          className="rounded-xl border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-amber-900 dark:text-amber-200"
        >
          <span>{studioError}</span>
          {selectedModel.provider !== 'gemini' && (
            <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto shrink-0">
              {selectedModel.provider === 'openai' && selectedModel.id !== 'gpt-6-luna' && (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedModelId('gpt-6-luna');
                    setStudioError(null);
                  }}
                  className="px-3 py-1.5 rounded-lg border border-neutral-950 dark:border-white bg-white dark:bg-neutral-900 text-neutral-950 dark:text-white font-semibold whitespace-nowrap"
                >
                  Use GPT-6 Luna
                </button>
              )}
              <button
                type="button"
                onClick={switchToActiveGemini}
                className="px-3 py-1.5 rounded-lg bg-neutral-950 text-white dark:bg-white dark:text-neutral-950 font-semibold whitespace-nowrap"
              >
                Switch to Active Gemini
              </button>
            </div>
          )}
        </div>
      )}

      {/* TAB 1: REAL GEMINI-STYLE CHATBOT */}
      {subTab === 'chatbot' && (
        <section className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#111113] overflow-hidden">
          <div className="px-5 py-3.5 border-b border-neutral-200 dark:border-neutral-800 flex flex-wrap items-center justify-between gap-3 bg-neutral-50/70 dark:bg-neutral-900/40">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[11px] font-mono uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
                Mode:
              </span>
              {CHAT_PRESETS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setPreset(p.id)}
                  className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                    preset === p.id
                      ? 'bg-neutral-950 text-white dark:bg-white dark:text-neutral-950'
                      : 'bg-white dark:bg-neutral-950 border border-neutral-200 dark:border-neutral-800 text-neutral-700 dark:text-neutral-300 hover:border-neutral-400'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <label htmlFor="chatbot-model-select" className="sr-only">
                Select Chatbot Model
              </label>
              <select
                id="chatbot-model-select"
                data-testid="chatbot-model-select"
                value={selectedModel.id}
                onChange={(e) => {
                  setSelectedModelId(e.target.value);
                  setStudioError(null);
                }}
                className="px-2.5 py-1 rounded-md border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950 text-[11px] font-mono text-neutral-900 dark:text-neutral-100 focus:outline-none focus:ring-2 focus:ring-neutral-900 dark:focus:ring-neutral-200"
              >
                <optgroup label="UTSARANG & Latest ChatGPT (OpenAI)">
                  {models
                    .filter((m) => m.provider === 'openai')
                    .map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.label} ({formatContextWindowLabel(m.contextLimitTokens)})
                      </option>
                    ))}
                </optgroup>
                <optgroup label="Google Gemini">
                  {models
                    .filter((m) => m.provider === 'gemini')
                    .map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.label} ({formatContextWindowLabel(m.contextLimitTokens)})
                      </option>
                    ))}
                </optgroup>
                <optgroup label="Anthropic Claude">
                  {models
                    .filter((m) => m.provider === 'anthropic')
                    .map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.label} ({formatContextWindowLabel(m.contextLimitTokens)})
                      </option>
                    ))}
                </optgroup>
                <optgroup label="Groq Cloud">
                  {models
                    .filter((m) => m.provider === 'groq')
                    .map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.label} ({formatContextWindowLabel(m.contextLimitTokens)})
                      </option>
                    ))}
                </optgroup>
              </select>

              <span
                data-testid="chatbot-active-model"
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950 text-[11px] font-mono text-neutral-700 dark:text-neutral-300"
              >
                <Sparkles className="w-3 h-3" aria-hidden="true" />
                <span>{selectedModel.label}</span>
              </span>

              {selectedModel.supportsWebGrounding && (
                <button
                  type="button"
                  onClick={() => setWebGrounding((prev) => !prev)}
                  aria-pressed={webGrounding}
                  className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-medium border transition-colors ${
                    webGrounding
                      ? 'bg-neutral-950 text-white border-neutral-950 dark:bg-white dark:text-neutral-950 dark:border-white'
                      : 'bg-white dark:bg-neutral-950 text-neutral-700 dark:text-neutral-300 border-neutral-200 dark:border-neutral-800'
                  }`}
                >
                  <Globe className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Google Search Grounding: {webGrounding ? 'On' : 'Off'}</span>
                </button>
              )}
            </div>
          </div>

          {/* Starter Prompts */}
          <div className="px-5 py-3 border-b border-neutral-200/70 dark:border-neutral-800/70 flex flex-wrap gap-2">
            {CHAT_STARTERS.map((starter) => (
              <button
                key={starter}
                type="button"
                disabled={chatBusy}
                onClick={() => void handleSendChat(undefined, starter)}
                className="text-left px-3 py-1.5 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-950 hover:border-neutral-400 dark:hover:border-neutral-600 text-[11px] text-neutral-700 dark:text-neutral-300 transition-colors"
              >
                {starter.length > 68 ? `${starter.slice(0, 68)}…` : starter}
              </button>
            ))}
          </div>

          {/* Conversation Feed */}
          <div ref={chatFeedRef} className="p-5 space-y-4 h-[460px] overflow-y-auto">
            {chatTurns.map((turn) => (
              <div
                key={turn.id}
                className={`flex ${turn.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[88%] rounded-xl px-4 py-3 text-sm leading-relaxed space-y-2 ${
                    turn.role === 'user'
                      ? 'bg-neutral-950 text-white dark:bg-white dark:text-neutral-950'
                      : 'bg-neutral-100/90 dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 border border-neutral-200/80 dark:border-neutral-800'
                  }`}
                >
                  {turn.role === 'assistant' && (
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] font-mono uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
                      <span className="inline-flex items-center gap-1.5">
                        <Sparkles className="w-3 h-3" aria-hidden="true" />
                        <span>{turn.modelLabel || 'Gemini'}</span>
                      </span>
                      {typeof turn.tokensSpent === 'number' && turn.tokensSpent > 0 && (
                        <span className="text-amber-600 dark:text-amber-400 font-semibold">
                          −{turn.tokensSpent.toLocaleString('en-US')} tokens
                        </span>
                      )}
                    </div>
                  )}

                  <div className="whitespace-pre-wrap break-words">{turn.text}</div>

                  {turn.sources && turn.sources.length > 0 && (
                    <div className="pt-2 border-t border-neutral-200 dark:border-neutral-800 flex flex-wrap gap-2">
                      {turn.sources.map((src) => (
                        <a
                          key={src.url}
                          href={src.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-[11px] font-medium text-neutral-700 dark:text-neutral-300 underline hover:text-neutral-950 dark:hover:text-white"
                        >
                          <ExternalLink className="w-3 h-3" aria-hidden="true" />
                          <span>{src.title || 'Source'}</span>
                        </a>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ))}
            {chatBusy && (
              <div className="flex items-center gap-2 text-xs text-neutral-500 dark:text-neutral-400">
                <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                <span>Thinking with {selectedModel.label}…</span>
              </div>
            )}
          </div>

          {/* Chat Composer */}
          <form
            onSubmit={(e) => void handleSendChat(e)}
            className="p-4 border-t border-neutral-200 dark:border-neutral-800 bg-neutral-50/70 dark:bg-neutral-950 flex flex-col sm:flex-row gap-2.5"
          >
            <label htmlFor="studio-chat-input" className="sr-only">
              Ask Gemini anything
            </label>
            <input
              id="studio-chat-input"
              type="text"
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              placeholder={`Ask ${selectedModel.label} anything...`}
              className="flex-1 px-3.5 py-2.5 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#111113] text-sm text-neutral-950 dark:text-white placeholder:text-neutral-400 focus:outline-none focus:ring-2 focus:ring-neutral-900 dark:focus:ring-neutral-200"
            />
            <button
              type="submit"
              disabled={chatBusy || !chatInput.trim()}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-neutral-950 hover:bg-neutral-800 text-white dark:bg-white dark:text-neutral-950 dark:hover:bg-neutral-200 text-xs font-semibold disabled:opacity-50 transition-colors whitespace-nowrap"
            >
              {chatBusy ? (
                <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
              ) : (
                <Send className="w-4 h-4" aria-hidden="true" />
              )}
              <span>Ask</span>
            </button>
          </form>
        </section>
      )}

      {/* TAB 2: FAST STREAMING GOOGLE AI STUDIO BUILD */}
      {subTab === 'studio' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
          {/* LEFT PANE: Build Chatbot */}
          <section className="xl:col-span-5 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#111113] overflow-hidden flex flex-col">
            <div className="px-4 py-3.5 border-b border-neutral-200 dark:border-neutral-800 bg-neutral-50/70 dark:bg-neutral-900/40 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-neutral-900 dark:text-white shrink-0" aria-hidden="true" />
                  <h2 className="font-display text-sm font-bold text-neutral-950 dark:text-white truncate">
                    AI Studio Build
                  </h2>
                </div>
                <p className="text-[11px] font-mono text-neutral-500 dark:text-neutral-400 truncate mt-0.5">
                  {speedMode === 'fast' ? 'Fast Streaming' : 'Deep Reasoning'} · {selectedModel.label}
                </p>
              </div>

              <button
                type="button"
                onClick={handleStartNewBuildProject}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950 text-xs font-semibold text-neutral-800 dark:text-neutral-200 hover:border-neutral-400 dark:hover:border-neutral-600 transition-colors shrink-0"
              >
                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                <span>New App</span>
              </button>
            </div>

            {/* Build Category Selector & Instant Starters */}
            <div className="px-4 py-3 border-b border-neutral-200/80 dark:border-neutral-800/80 space-y-2.5">
              <div className="flex flex-wrap items-center gap-1.5">
                {BUILD_CATEGORIES.map((cat) => {
                  const Icon = cat.icon;
                  const active = buildCategory === cat.id;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setBuildCategory(cat.id)}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors whitespace-nowrap ${
                        active
                          ? 'bg-neutral-950 text-white dark:bg-white dark:text-neutral-950'
                          : 'bg-neutral-100 dark:bg-neutral-900 text-neutral-700 dark:text-neutral-300 hover:bg-neutral-200 dark:hover:bg-neutral-800'
                      }`}
                    >
                      <Icon className="w-3 h-3" aria-hidden="true" />
                      <span>{cat.label}</span>
                    </button>
                  );
                })}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {BUILD_STARTERS.filter(
                  (tpl) => buildCategory === 'auto' || tpl.category === buildCategory
                ).map((tpl) => (
                  <button
                    key={tpl.title}
                    type="button"
                    disabled={builderBusy}
                    onClick={() =>
                      void handleBuildSubmit({
                        overridePrompt: tpl.prompt,
                        overrideCategory: tpl.category,
                        overrideTitle: tpl.title,
                        forceNewProject: true,
                      })
                    }
                    className="text-left p-2.5 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50/70 dark:bg-neutral-950 hover:border-neutral-400 dark:hover:border-neutral-600 transition-colors disabled:opacity-50"
                  >
                    <div className="flex items-center justify-between gap-1.5">
                      <span className="text-xs font-semibold text-neutral-950 dark:text-white truncate">
                        {tpl.title}
                      </span>
                      <span className="text-[10px] font-mono uppercase text-neutral-500 dark:text-neutral-400 shrink-0">
                        {tpl.badge}
                      </span>
                    </div>
                    <div className="text-[11px] text-neutral-500 dark:text-neutral-400 mt-0.5 line-clamp-1">
                      1-click fast build
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {/* Conversational Build Chat Stream */}
            <div ref={buildChatFeedRef} className="p-4 space-y-3 h-[310px] overflow-y-auto">
              {buildChatTurns.map((turn) => (
                <div
                  key={turn.id}
                  className={`flex ${turn.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[92%] rounded-xl px-3.5 py-2.5 text-xs leading-relaxed space-y-1.5 ${
                      turn.role === 'user'
                        ? 'bg-neutral-950 text-white dark:bg-white dark:text-neutral-950'
                        : 'bg-neutral-100/90 dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 border border-neutral-200/80 dark:border-neutral-800'
                    }`}
                  >
                    {turn.role === 'assistant' && (
                      <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] font-mono uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
                        <span>{turn.modelLabel || 'AI Studio Build'}</span>
                        <span className="flex items-center gap-2">
                          {turn.durationSec && <span>{turn.durationSec}s</span>}
                          {typeof turn.tokensSpent === 'number' && turn.tokensSpent > 0 && (
                            <span className="text-amber-600 dark:text-amber-400 font-semibold">
                              −{turn.tokensSpent.toLocaleString('en-US')} tokens
                            </span>
                          )}
                        </span>
                      </div>
                    )}
                    <div className="whitespace-pre-wrap break-words">{turn.text}</div>
                    {turn.appTitle && (
                      <div className="pt-1 text-[11px] font-mono font-semibold text-emerald-700 dark:text-emerald-400">
                        Live preview ready: {turn.appTitle}
                      </div>
                    )}
                  </div>
                </div>
              ))}

              {builderBusy && (
                <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-950 p-3 space-y-1.5 text-xs">
                  <div className="flex items-center justify-between gap-2 text-neutral-700 dark:text-neutral-200 font-medium">
                    <span className="inline-flex items-center gap-2">
                      <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" aria-hidden="true" />
                      <span>{streamingPhase || `Streaming with ${selectedModel.label}…`}</span>
                    </span>
                    <span className="font-mono tabular-nums text-[11px] text-neutral-500">
                      {(buildElapsedMs / 1000).toFixed(1)}s
                    </span>
                  </div>
                  {streamingRawText && (
                    <div className="font-mono text-[11px] text-neutral-500 dark:text-neutral-400 flex items-center justify-between">
                      <span>
                        Received {(streamingRawText.length / 1024).toFixed(1)} KB ·{' '}
                        {streamingRawText.split('\n').length} lines
                      </span>
                      <span>Live streaming</span>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* 1-Click Quick-Refinement Chips (when iterating on an active app) */}
            {activeApp && !builderBusy && (
              <div className="px-3.5 py-2.5 border-t border-neutral-200/80 dark:border-neutral-800/80 bg-neutral-50/50 dark:bg-neutral-950/60 space-y-1.5">
                <div className="text-[10px] font-mono uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
                  1-Click Quick Upgrades for "{activeApp.title}"
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {contextRefineChips.map((chip) => (
                    <button
                      key={chip.id}
                      type="button"
                      onClick={() => void handleBuildSubmit({ overridePrompt: chip.prompt })}
                      className="px-2.5 py-1 rounded-md border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#111113] hover:border-neutral-400 dark:hover:border-neutral-600 text-[11px] font-medium text-neutral-800 dark:text-neutral-200 transition-colors"
                    >
                      + {chip.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Build Chatbot Composer */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void handleBuildSubmit();
              }}
              className="p-3.5 border-t border-neutral-200 dark:border-neutral-800 bg-neutral-50/70 dark:bg-neutral-950 space-y-2.5"
            >
              {!activeApp ? (
                <div>
                  <label htmlFor="studio-app-title" className="sr-only">
                    App or Game Name (optional)
                  </label>
                  <input
                    id="studio-app-title"
                    type="text"
                    value={appTitle}
                    onChange={(e) => setAppTitle(e.target.value)}
                    placeholder="Optional app/game title (e.g. Brick Breaker Arcade)"
                    className="w-full px-3 py-1.5 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#111113] text-xs text-neutral-950 dark:text-white placeholder:text-neutral-400 focus:outline-none focus:ring-2 focus:ring-neutral-900 dark:focus:ring-neutral-200"
                  />
                </div>
              ) : (
                <div className="flex items-center justify-between gap-2 text-[11px] text-neutral-500 dark:text-neutral-400">
                  <span className="truncate">
                    Editing:{' '}
                    <strong className="text-neutral-950 dark:text-white">{activeApp.title}</strong>
                  </span>
                  <button
                    type="button"
                    onClick={handleStartNewBuildProject}
                    className="font-semibold text-neutral-700 dark:text-neutral-300 hover:underline shrink-0"
                  >
                    Start fresh
                  </button>
                </div>
              )}

              <label htmlFor="studio-build-chat-input" className="sr-only">
                Describe what game or website to build or update
              </label>
              <textarea
                id="studio-build-chat-input"
                rows={3}
                value={buildInput}
                onChange={(e) => setBuildInput(e.target.value)}
                onKeyDown={handleBuildKeyDown}
                placeholder={
                  activeApp
                    ? `Make changes, add features, or ask to update "${activeApp.title}"...`
                    : 'Describe a playable game, working website, or interactive tool...'
                }
                className="w-full px-3 py-2 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#111113] text-sm text-neutral-950 dark:text-white placeholder:text-neutral-400 focus:outline-none focus:ring-2 focus:ring-neutral-900 dark:focus:ring-neutral-200 resize-none"
              />

              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-mono text-neutral-500 dark:text-neutral-400">
                  Enter to build · Shift+Enter newline
                </span>
                <div className="flex items-center gap-2">
                  {builderBusy && (
                    <button
                      type="button"
                      onClick={handleStopBuild}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-red-300 dark:border-red-800 text-red-700 dark:text-red-300 bg-white dark:bg-neutral-950 text-xs font-semibold hover:bg-red-50 dark:hover:bg-red-950/30"
                    >
                      <Square className="w-3 h-3" aria-hidden="true" />
                      <span>Stop</span>
                    </button>
                  )}
                  <button
                    type="submit"
                    disabled={builderBusy || buildInput.trim().length < 4}
                    className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-neutral-950 hover:bg-neutral-800 text-white dark:bg-white dark:text-neutral-950 dark:hover:bg-neutral-200 text-xs font-semibold disabled:opacity-50 transition-colors whitespace-nowrap"
                  >
                    {builderBusy ? (
                      <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                    ) : (
                      <Send className="w-4 h-4" aria-hidden="true" />
                    )}
                    <span>{activeApp ? 'Update App' : 'Build'}</span>
                  </button>
                </div>
              </div>
            </form>
          </section>

          {/* RIGHT PANE: Live Playable Game / Working Website Workbench */}
          <section
            className={
              isPreviewFullscreen
                ? 'fixed inset-3 z-50 rounded-2xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#111113] shadow-2xl overflow-hidden flex flex-col'
                : 'xl:col-span-7 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#111113] overflow-hidden flex flex-col'
            }
          >
            {builderBusy && streamingRawText ? (
              <div className="flex flex-col h-[640px]">
                <div className="px-4 py-3 border-b border-neutral-200 dark:border-neutral-800 bg-neutral-50/70 dark:bg-neutral-900/40 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2 text-xs font-semibold text-neutral-950 dark:text-white">
                    <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                    <span>Live Code Stream ({selectedModel.label})</span>
                  </div>
                  <span className="font-mono text-[11px] tabular-nums text-neutral-500">
                    {(buildElapsedMs / 1000).toFixed(1)}s · {(streamingRawText.length / 1024).toFixed(1)} KB
                  </span>
                </div>
                <pre className="flex-1 p-4 bg-neutral-950 text-emerald-300 text-xs font-mono leading-relaxed overflow-auto whitespace-pre-wrap break-words">
                  {streamingRawText}
                </pre>
              </div>
            ) : activeApp ? (
              <>
                <div className="px-4 py-3 border-b border-neutral-200 dark:border-neutral-800 flex flex-wrap items-center justify-between gap-2.5 bg-neutral-50/70 dark:bg-neutral-900/40">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold text-neutral-950 dark:text-white truncate">
                        {activeApp.title}
                      </span>
                      {versionHistory.length > 0 && (
                        <span className="px-1.5 py-0.5 rounded bg-neutral-200/80 dark:bg-neutral-800 text-[10px] font-mono font-semibold text-neutral-700 dark:text-neutral-300">
                          v{versionHistory.length}
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] font-mono text-neutral-500 dark:text-neutral-400">
                      {activeApp.modelId} · {activeCodeStats.lines} lines · {activeCodeStats.kb} KB
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <div className="inline-flex rounded-lg border border-neutral-200 dark:border-neutral-800 p-0.5 bg-white dark:bg-neutral-950">
                      {(['preview', 'split', 'code'] as const).map((pane) => (
                        <button
                          key={pane}
                          type="button"
                          onClick={() => setBuilderPane(pane)}
                          className={`px-2.5 py-1 rounded-md text-xs font-medium capitalize transition-colors ${
                            builderPane === pane
                              ? 'bg-neutral-950 text-white dark:bg-white dark:text-neutral-950'
                              : 'text-neutral-600 dark:text-neutral-400'
                          }`}
                        >
                          {pane}
                        </button>
                      ))}
                    </div>

                    {builderPane !== 'code' && (
                      <div
                        role="group"
                        aria-label="Preview viewport size"
                        className="hidden sm:inline-flex rounded-lg border border-neutral-200 dark:border-neutral-800 p-0.5 bg-white dark:bg-neutral-950"
                      >
                        {(
                          [
                            { id: 'desktop', icon: Monitor, label: 'Desktop preview' },
                            { id: 'tablet', icon: Tablet, label: 'Tablet preview' },
                            { id: 'mobile', icon: Smartphone, label: 'Mobile preview' },
                          ] as const
                        ).map((vp) => {
                          const Icon = vp.icon;
                          return (
                            <button
                              key={vp.id}
                              type="button"
                              aria-label={vp.label}
                              title={vp.label}
                              onClick={() => setPreviewViewport(vp.id)}
                              className={`p-1.5 rounded-md transition-colors ${
                                previewViewport === vp.id
                                  ? 'bg-neutral-950 text-white dark:bg-white dark:text-neutral-950'
                                  : 'text-neutral-500 hover:text-neutral-900 dark:hover:text-neutral-200'
                              }`}
                            >
                              <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                            </button>
                          );
                        })}
                      </div>
                    )}

                    {versionHistory.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleRestoreVersion(versionHistory[versionHistory.length - 2])}
                        title="Restore previous version"
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950 text-xs font-medium text-neutral-700 dark:text-neutral-300 hover:border-neutral-400"
                      >
                        <Undo2 className="w-3.5 h-3.5" aria-hidden="true" />
                        <span className="hidden sm:inline">Undo</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={handleToggleCodeEditor}
                      title="Edit generated HTML/CSS/JS directly"
                      className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border text-xs font-medium transition-colors ${
                        isEditingCode
                          ? 'border-neutral-950 bg-neutral-950 text-white dark:border-white dark:bg-white dark:text-neutral-950'
                          : 'border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950 text-neutral-700 dark:text-neutral-300 hover:border-neutral-400'
                      }`}
                    >
                      <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                      <span className="hidden sm:inline">{isEditingCode ? 'Close Edit' : 'Edit'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setPreviewRuntimeError(null);
                        setPreviewNonce((n) => n + 1);
                      }}
                      title="Restart / Reload game or website preview"
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950 text-xs font-medium text-neutral-700 dark:text-neutral-300 hover:border-neutral-400"
                    >
                      <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                      <span className="hidden sm:inline">Restart</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setIsPreviewFullscreen((prev) => !prev)}
                      aria-label={isPreviewFullscreen ? 'Exit fullscreen preview' : 'Expand fullscreen preview'}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950 text-xs font-medium text-neutral-700 dark:text-neutral-300 hover:border-neutral-400"
                    >
                      {isPreviewFullscreen ? (
                        <Minimize2 className="w-3.5 h-3.5" aria-hidden="true" />
                      ) : (
                        <Maximize2 className="w-3.5 h-3.5" aria-hidden="true" />
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => void handleCopyHtml()}
                      aria-label="Copy HTML code"
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950 text-xs font-medium text-neutral-700 dark:text-neutral-300 hover:border-neutral-400"
                    >
                      {copiedCode ? (
                        <Check className="w-3.5 h-3.5 text-emerald-600" aria-hidden="true" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                      )}
                      <span className="hidden sm:inline">{copiedCode ? 'Copied' : 'Copy'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDownloadHtml(activeApp)}
                      aria-label="Download HTML file"
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950 text-xs font-medium text-neutral-700 dark:text-neutral-300 hover:border-neutral-400"
                    >
                      <Download className="w-3.5 h-3.5" aria-hidden="true" />
                      <span className="hidden sm:inline">.html</span>
                    </button>
                  </div>
                </div>

                {/* Runtime Error Auto-Fix Strip */}
                {previewRuntimeError && (
                  <div className="px-4 py-2.5 border-b border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/40 flex flex-wrap items-center justify-between gap-2 text-xs text-red-800 dark:text-red-200">
                    <div className="flex items-center gap-2 min-w-0">
                      <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span className="truncate font-mono">
                        Preview error
                        {previewRuntimeError.line ? ` (line ${previewRuntimeError.line})` : ''}:{' '}
                        {previewRuntimeError.message}
                      </span>
                    </div>
                    <button
                      type="button"
                      disabled={builderBusy}
                      onClick={() =>
                        void handleBuildSubmit({
                          overridePrompt: `Fix this runtime error cleanly without changing working features: "${previewRuntimeError.message}"${previewRuntimeError.line ? ` around line ${previewRuntimeError.line}` : ''}.`,
                        })
                      }
                      className="px-2.5 py-1 rounded-md bg-red-700 hover:bg-red-800 text-white font-semibold whitespace-nowrap"
                    >
                      Fix Error with AI
                    </button>
                  </div>
                )}

                <div
                  className={`flex-1 grid grid-cols-1 ${
                    builderPane === 'split' ? 'lg:grid-cols-2' : ''
                  } divide-y lg:divide-y-0 lg:divide-x divide-neutral-200 dark:divide-neutral-800`}
                >
                  {(builderPane === 'split' || builderPane === 'code') && (
                    <div
                      className={`p-4 bg-neutral-950 text-neutral-100 flex flex-col ${
                        isPreviewFullscreen ? 'h-full' : 'h-[600px]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 text-[11px] font-mono text-neutral-400 mb-2">
                        <span className="inline-flex items-center gap-2">
                          <Code2 className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>index.html</span>
                        </span>
                        {isEditingCode && (
                          <button
                            type="button"
                            onClick={handleApplyCodeDraft}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-semibold"
                          >
                            <Play className="w-3 h-3" aria-hidden="true" />
                            <span>Run Changes</span>
                          </button>
                        )}
                      </div>
                      {isEditingCode ? (
                        <textarea
                          value={codeDraft}
                          onChange={(e) => setCodeDraft(e.target.value)}
                          spellCheck={false}
                          aria-label="Edit generated HTML code"
                          className="flex-1 w-full bg-neutral-900 text-neutral-100 font-mono text-xs p-3 rounded-lg border border-neutral-800 focus:outline-none focus:ring-1 focus:ring-neutral-500 resize-none"
                        />
                      ) : (
                        <pre className="flex-1 overflow-auto text-xs font-mono leading-relaxed whitespace-pre-wrap break-words">
                          {normalizedActiveHtml}
                        </pre>
                      )}
                    </div>
                  )}

                  {(builderPane === 'split' || builderPane === 'preview') && (
                    <div
                      className={`bg-neutral-100 dark:bg-neutral-900/60 flex flex-col items-center ${
                        isPreviewFullscreen ? 'h-full' : 'h-[600px]'
                      }`}
                    >
                      <div className="w-full px-3.5 py-2 border-b border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-900 text-[11px] font-mono text-neutral-500 dark:text-neutral-400 flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 truncate">
                          <Layers className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                          <span className="truncate">
                            Live Sandboxed Preview ({previewViewport})
                          </span>
                        </span>
                        <span>allow-scripts</span>
                      </div>
                      <div className="w-full flex-1 flex justify-center overflow-auto">
                        <iframe
                          key={`${activeApp.id}-${previewNonce}`}
                          title={activeApp.title}
                          sandbox="allow-scripts"
                          srcDoc={previewSrcDoc}
                          className={`${viewportWidthClass} h-full border-0 bg-white`}
                        />
                      </div>
                    </div>
                  )}
                </div>
              </>
            ) : (
              <div className="p-10 min-h-[540px] flex flex-col items-center justify-center text-center space-y-3">
                <Gamepad2
                  className="w-9 h-9 text-neutral-400 dark:text-neutral-500"
                  aria-hidden="true"
                />
                <div className="space-y-1 max-w-md">
                  <h3 className="text-base font-bold text-neutral-950 dark:text-white">
                    Fast Streaming App &amp; Game Workbench
                  </h3>
                  <p className="text-xs text-neutral-500 dark:text-neutral-400 leading-relaxed">
                    Choose a 1-click Playable Game, Working Website, or Tool starter on the left —
                    watch live HTML5 code stream in real time and iterate with 1-click upgrade chips.
                  </p>
                </div>
              </div>
            )}
          </section>
        </div>
      )}

      {/* TAB 3: SAVED APPS & TOKEN REDUCTION LEDGER */}
      {subTab === 'apps' && (
        <div className="space-y-5">
          <section className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#111113] p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-base font-bold text-neutral-950 dark:text-white">
                Saved Games, Sites &amp; Apps ({savedApps.length})
              </h2>
              <span className="text-[11px] font-mono text-neutral-500">PostgreSQL Library</span>
            </div>

            {savedApps.length === 0 ? (
              <p className="text-xs text-neutral-500 dark:text-neutral-400">
                Build your first playable game or working website in AI Studio Build to save it here.
              </p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {savedApps.map((appItem) => (
                  <div
                    key={appItem.id}
                    className="p-4 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50/70 dark:bg-neutral-950 flex items-start justify-between gap-3"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="text-sm font-semibold text-neutral-950 dark:text-white truncate">
                        {appItem.title}
                      </div>
                      <p className="text-xs text-neutral-600 dark:text-neutral-400 line-clamp-2">
                        {appItem.prompt}
                      </p>
                      <div className="text-[11px] font-mono text-neutral-500">
                        {appItem.modelId} ·{' '}
                        {appItem.tokensSpent > 0
                          ? `−${appItem.tokensSpent.toLocaleString('en-US')} tokens · `
                          : ''}
                        {formatDateShort(appItem.createdAt)}
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          setActiveApp(appItem);
                          setPreviewNonce((n) => n + 1);
                          setSubTab('studio');
                        }}
                        className="px-2.5 py-1.5 rounded-lg bg-neutral-950 text-white dark:bg-white dark:text-neutral-950 text-xs font-semibold"
                      >
                        Open
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDownloadHtml(appItem)}
                        aria-label={`Download ${appItem.title}`}
                        className="p-1.5 rounded-lg border border-neutral-200 dark:border-neutral-800 text-neutral-600 dark:text-neutral-300 hover:border-neutral-400"
                      >
                        <Download className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleDeleteApp(appItem.id)}
                        aria-label={`Delete ${appItem.title}`}
                        className="p-1.5 rounded-lg border border-neutral-200 dark:border-neutral-800 text-red-600 dark:text-red-400 hover:border-red-400"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Token Balance & Usage Reduction Ledger */}
          <section
            data-testid="token-usage-ledger"
            className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#111113] p-5 space-y-3"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <History className="w-4 h-4 text-neutral-600 dark:text-neutral-400" aria-hidden="true" />
                <h2 className="font-display text-base font-bold text-neutral-950 dark:text-white">
                  Token Usage &amp; Reduction Ledger
                </h2>
              </div>
              <span className="text-xs font-mono font-bold text-neutral-950 dark:text-white tabular-nums">
                Balance: {tokenBalance.toLocaleString('en-US')} Tokens
              </span>
            </div>

            {transactions.length === 0 ? (
              <p className="text-xs text-neutral-500 dark:text-neutral-400">
                Ask a question in Chatbot or build an app to see live token reductions logged here.
              </p>
            ) : (
              <div className="divide-y divide-neutral-200/80 dark:divide-neutral-800/80">
                {transactions.slice(0, 15).map((tx) => {
                  const isCredit = tx.delta >= 0;
                  return (
                    <div
                      key={tx.id}
                      className="py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs"
                    >
                      <div className="min-w-0">
                        <div className="font-medium text-neutral-900 dark:text-neutral-100 truncate">
                          {tx.summary}
                        </div>
                        <div className="text-[11px] font-mono text-neutral-500 dark:text-neutral-400">
                          {tx.modelId} · {formatDateShort(tx.createdAt)}
                        </div>
                      </div>
                      <div className="text-right font-mono tabular-nums shrink-0">
                        <div
                          className={`font-bold ${
                            isCredit
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : 'text-amber-600 dark:text-amber-400'
                          }`}
                        >
                          {isCredit
                            ? `+${tx.delta.toLocaleString('en-US')}`
                            : `−${Math.abs(tx.delta).toLocaleString('en-US')}`}
                        </div>
                        <div className="text-[11px] text-neutral-500 dark:text-neutral-400">
                          Left: {tx.balanceAfter.toLocaleString('en-US')}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      )}

      <TopRatedResourcesSection
        featureKey="ai-studio"
        onShowToast={onShowToast}
      />
    </div>
  );
}
