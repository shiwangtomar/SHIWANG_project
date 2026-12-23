import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Gauge,
  Heart,
  History,
  Keyboard,
  Pause,
  Play,
  RotateCcw,
  Shield,
  Swords,
  Trophy,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  fetchTypingSummary,
  submitTypingSession,
  type TypingSummaryPayload,
} from '../../lib/api.ts';
import {
  BOSS_RUSH_STAGES,
  GHOST_RIVALS,
  TYPING_MODES,
  TYPING_THEME_PACKS,
  computeBossDamage,
  computeTypingMetrics,
  evaluateGhostProgress,
  pickCodeRainWord,
  type GhostRival,
  type TypingGameMode,
  type TypingThemeKey,
} from '../../utils/typingGameLogic.ts';
import { typingAudio } from '../../utils/typingAudio.ts';
import { FeaturePhotoSlider } from '../FeaturePhotoSlider.tsx';
import { FEATURE_PHOTO_ALBUMS } from '../../utils/featureSlidesData.ts';
import { TopRatedResourcesSection } from '../TopRatedResourcesSection.tsx';

interface TypingGameViewProps {
  currentUserId?: number;
  studentName?: string;
  onShowToast: (msg: string) => void;
}

type ArenaTab = 'play' | 'leaderboard' | 'history';
type PlayPhase = 'TITLE_MENU' | 'PLAYING' | 'PAUSED' | 'GAME_OVER';

interface RainPacket {
  id: number;
  text: string;
  typed: number;
  x: number; // 0..1 normalized
  y: number; // 0..1 normalized
  speed: number; // normalized y per second
  kind: 'normal' | 'heal' | 'boss';
}

interface RainParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  color: string;
}

interface RainBeam {
  targetX: number;
  targetY: number;
  life: number;
  color: string;
}

interface SessionSummaryBanner {
  mode: TypingGameMode;
  wpm: number;
  accuracyPercent: number;
  score: number;
  maxCombo: number;
  wordsTyped: number;
  xpEarned: number;
  outcome: 'completed' | 'victory' | 'defeated';
  headline: string;
  subline: string;
}

const MODE_TOP_ACCENT: Record<TypingGameMode, string> = {
  'speed-sprint': 'from-indigo-500 via-violet-500 to-sky-500',
  'code-rain': 'from-emerald-500 via-teal-500 to-cyan-500',
  'boss-rush': 'from-rose-500 via-pink-500 to-amber-500',
  'ghost-racer': 'from-amber-500 via-orange-500 to-rose-500',
};

const MODE_LABEL: Record<TypingGameMode, string> = {
  'speed-sprint': 'Speed Sprint',
  'code-rain': 'Code Rain Defense',
  'boss-rush': 'Syntax Boss Rush',
  'ghost-racer': 'Ghost Racer Duel',
};

export function TypingGameView({
  currentUserId,
  studentName = 'You',
  onShowToast,
}: TypingGameViewProps) {
  const [arenaTab, setArenaTab] = useState<ArenaTab>('play');
  const [selectedMode, setSelectedMode] = useState<TypingGameMode>('speed-sprint');
  const [phase, setPhase] = useState<PlayPhase>('TITLE_MENU');
  const [muted, setMuted] = useState(false);

  // Persisted stats & campus leaderboard
  const [summary, setSummary] = useState<TypingSummaryPayload | null>(null);
  const [loadingSummary, setLoadingSummary] = useState(true);
  const [savingResult, setSavingResult] = useState(false);
  const [lastResult, setLastResult] = useState<SessionSummaryBanner | null>(null);

  // --- SPEED SPRINT & GHOST RACER SHARED SETTINGS ---
  const [themeKey, setThemeKey] = useState<TypingThemeKey>('dsa');
  const [sprintDuration, setSprintDuration] = useState<30 | 60>(30);
  const [selectedRivalId, setSelectedRivalId] = useState<string>(GHOST_RIVALS[1].id);

  // Active text-based session state (Speed Sprint + Ghost Racer)
  const [passageText, setPassageText] = useState('');
  const [typedText, setTypedText] = useState('');
  const [correctCount, setCorrectCount] = useState(0);
  const [errorCount, setErrorCount] = useState(0);
  const [combo, setCombo] = useState(0);
  const [maxCombo, setMaxCombo] = useState(0);
  const [startedAtMs, setStartedAtMs] = useState<number | null>(null);
  const [elapsedMs, setElapsedMs] = useState(0);
  const [timeLeftSec, setTimeLeftSec] = useState<number>(30);
  const [ghostPercent, setGhostPercent] = useState(0);

  // --- BOSS RUSH STATE ---
  const [bossStageIdx, setBossStageIdx] = useState(0);
  const [bossHp, setBossHp] = useState(BOSS_RUSH_STAGES[0].maxHp);
  const [playerHp, setPlayerHp] = useState(100);
  const [bossPromptIdx, setBossPromptIdx] = useState(0);
  const [bossTyped, setBossTyped] = useState('');
  const [bossAttackProgress, setBossAttackProgress] = useState(0); // 0..100
  const [bossScore, setBossScore] = useState(0);
  const [bossFlash, setBossFlash] = useState<'none' | 'hit' | 'crit' | 'player-hurt'>('none');
  const [battleLog, setBattleLog] = useState<string>('Type the code spell cleanly to strike!');
  const [bossWordsTyped, setBossWordsTyped] = useState(0);

  // --- CODE RAIN ARCADE STATE ---
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rainInputRef = useRef<HTMLInputElement | null>(null);
  const textInputRef = useRef<HTMLInputElement | null>(null);
  const [rainHud, setRainHud] = useState({
    score: 0,
    wave: 1,
    shieldHp: 5,
    combo: 0,
    maxCombo: 0,
    wordsCleared: 0,
    wpm: 0,
    accuracy: 100,
    activeWord: '',
  });
  const [rainInputValue, setRainInputValue] = useState('');

  // Mutable refs for 60fps Code Rain simulation
  const rainStateRef = useRef<{
    packets: RainPacket[];
    particles: RainParticle[];
    beams: RainBeam[];
    lockedId: number | null;
    nextId: number;
    score: number;
    wave: number;
    shieldHp: number;
    combo: number;
    maxCombo: number;
    wordsCleared: number;
    correctChars: number;
    incorrectChars: number;
    startedAt: number;
    lastSpawnAt: number;
    lastFrameAt: number;
    active: boolean;
  }>({
    packets: [],
    particles: [],
    beams: [],
    lockedId: null,
    nextId: 1,
    score: 0,
    wave: 1,
    shieldHp: 5,
    combo: 0,
    maxCombo: 0,
    wordsCleared: 0,
    correctChars: 0,
    incorrectChars: 0,
    startedAt: 0,
    lastSpawnAt: 0,
    lastFrameAt: 0,
    active: false,
  });

  // Guard to prevent duplicate session submits per round
  const submittedRoundRef = useRef(false);

  const loadSummary = useCallback(async () => {
    setLoadingSummary(true);
    try {
      const data = await fetchTypingSummary();
      setSummary(data);
    } catch {
      // Non-blocking on initial fetch
    } finally {
      setLoadingSummary(false);
    }
  }, []);

  useEffect(() => {
    void loadSummary();
  }, [loadSummary]);

  const toggleMute = () => {
    const next = !muted;
    setMuted(next);
    typingAudio.setMuted(next);
  };

  const selectedThemePack = useMemo(
    () => TYPING_THEME_PACKS.find((p) => p.key === themeKey) || TYPING_THEME_PACKS[0],
    [themeKey]
  );

  const selectedRival: GhostRival = useMemo(
    () => GHOST_RIVALS.find((r) => r.id === selectedRivalId) || GHOST_RIVALS[1],
    [selectedRivalId]
  );

  const buildCombinedPassage = useCallback(
    (key: TypingThemeKey, repeatCount = 2) => {
      const pack = TYPING_THEME_PACKS.find((p) => p.key === key) || TYPING_THEME_PACKS[0];
      const shuffled = [...pack.passages].sort(() => Math.random() - 0.5);
      return shuffled.slice(0, repeatCount).join(' ');
    },
    []
  );

  const persistSession = useCallback(
    async (payload: {
      mode: TypingGameMode;
      theme: string;
      wpm: number;
      accuracyPercent: number;
      score: number;
      maxCombo: number;
      wordsTyped: number;
      durationSeconds: number;
      outcome: 'completed' | 'victory' | 'defeated';
      headline: string;
      subline: string;
    }) => {
      if (submittedRoundRef.current) return;
      submittedRoundRef.current = true;
      setSavingResult(true);
      try {
        const { session } = await submitTypingSession({
          mode: payload.mode,
          theme: payload.theme,
          wpm: payload.wpm,
          accuracyPercent: payload.accuracyPercent,
          score: payload.score,
          maxCombo: payload.maxCombo,
          wordsTyped: payload.wordsTyped,
          durationSeconds: payload.durationSeconds,
          outcome: payload.outcome,
        });
        setLastResult({
          mode: payload.mode,
          wpm: session.wpm,
          accuracyPercent: session.accuracyPercent,
          score: session.score,
          maxCombo: session.maxCombo,
          wordsTyped: session.wordsTyped,
          xpEarned: session.xpEarned,
          outcome: session.outcome,
          headline: payload.headline,
          subline: payload.subline,
        });
        onShowToast(
          `Saved ${MODE_LABEL[payload.mode]} run: ${session.wpm} WPM (+${session.xpEarned} XP)`
        );
        void loadSummary();
      } catch {
        setLastResult({
          mode: payload.mode,
          wpm: payload.wpm,
          accuracyPercent: payload.accuracyPercent,
          score: payload.score,
          maxCombo: payload.maxCombo,
          wordsTyped: payload.wordsTyped,
          xpEarned: 0,
          outcome: payload.outcome,
          headline: payload.headline,
          subline: payload.subline,
        });
      } finally {
        setSavingResult(false);
      }
    },
    [loadSummary, onShowToast]
  );

  // --- START / RESET MODE HANDLERS ---
  const startSelectedGame = useCallback(
    (overrideMode?: TypingGameMode) => {
      const mode = overrideMode ?? selectedMode;
      if (overrideMode) setSelectedMode(overrideMode);
      submittedRoundRef.current = false;
      setLastResult(null);
      setCorrectCount(0);
      setErrorCount(0);
      setCombo(0);
      setMaxCombo(0);
      setElapsedMs(0);
      setStartedAtMs(null);

      if (mode === 'speed-sprint') {
        setPassageText(buildCombinedPassage(themeKey, 3));
        setTypedText('');
        setTimeLeftSec(sprintDuration);
        setPhase('PLAYING');
        window.setTimeout(() => textInputRef.current?.focus(), 40);
      } else if (mode === 'ghost-racer') {
        setPassageText(buildCombinedPassage(themeKey, 1));
        setTypedText('');
        setGhostPercent(0);
        setPhase('PLAYING');
        window.setTimeout(() => textInputRef.current?.focus(), 40);
      } else if (mode === 'boss-rush') {
        setBossStageIdx(0);
        setBossHp(BOSS_RUSH_STAGES[0].maxHp);
        setPlayerHp(100);
        setBossPromptIdx(0);
        setBossTyped('');
        setBossAttackProgress(0);
        setBossScore(0);
        setBossWordsTyped(0);
        setBossFlash('none');
        setBattleLog('Stage 1 begins! Type the code spell to damage NullPointer Hydra.');
        setStartedAtMs(Date.now());
        setPhase('PLAYING');
        window.setTimeout(() => textInputRef.current?.focus(), 40);
      } else if (mode === 'code-rain') {
        const now = performance.now();
        const firstWord = pickCodeRainWord(1, new Set());
        const secondWord = pickCodeRainWord(1, new Set([firstWord.text]));
        rainStateRef.current = {
          packets: [
            {
              id: 1,
              text: firstWord.text,
              typed: 0,
              x: 0.28,
              y: 0.08,
              speed: 0.085,
              kind: 'normal',
            },
            {
              id: 2,
              text: secondWord.text,
              typed: 0,
              x: 0.72,
              y: 0.02,
              speed: 0.08,
              kind: 'normal',
            },
          ],
          particles: [],
          beams: [],
          lockedId: null,
          nextId: 3,
          score: 0,
          wave: 1,
          shieldHp: 5,
          combo: 0,
          maxCombo: 0,
          wordsCleared: 0,
          correctChars: 0,
          incorrectChars: 0,
          startedAt: Date.now(),
          lastSpawnAt: now,
          lastFrameAt: now,
          active: true,
        };
        setRainInputValue('');
        setRainHud({
          score: 0,
          wave: 1,
          shieldHp: 5,
          combo: 0,
          maxCombo: 0,
          wordsCleared: 0,
          wpm: 0,
          accuracy: 100,
          activeWord: '',
        });
        setPhase('PLAYING');
        window.setTimeout(() => rainInputRef.current?.focus(), 40);
      }
    },
    [buildCombinedPassage, selectedMode, sprintDuration, themeKey]
  );

  const switchMode = (mode: TypingGameMode) => {
    rainStateRef.current.active = false;
    setSelectedMode(mode);
    setPhase('TITLE_MENU');
    setLastResult(null);
  };

  // --- SPEED SPRINT TIMER ---
  useEffect(() => {
    if (phase !== 'PLAYING' || selectedMode !== 'speed-sprint' || !startedAtMs) return;
    const interval = window.setInterval(() => {
      const now = Date.now();
      const elapsed = now - startedAtMs;
      setElapsedMs(elapsed);
      const remaining = Math.max(0, sprintDuration - Math.floor(elapsed / 1000));
      setTimeLeftSec(remaining);
      if (remaining <= 0) {
        window.clearInterval(interval);
        const metrics = computeTypingMetrics(correctCount, errorCount, sprintDuration * 1000);
        const wordsTyped = Math.max(1, Math.round(correctCount / 5));
        typingAudio.playVictory();
        setPhase('GAME_OVER');
        void persistSession({
          mode: 'speed-sprint',
          theme: themeKey,
          wpm: metrics.netWpm,
          accuracyPercent: metrics.accuracyPercent,
          score: metrics.netWpm * 12 + maxCombo * 4,
          maxCombo,
          wordsTyped,
          durationSeconds: sprintDuration,
          outcome: 'completed',
          headline: `${metrics.netWpm} WPM Speed Sprint Complete`,
          subline: `${metrics.accuracyPercent}% accuracy across ${wordsTyped} words in ${selectedThemePack.label}.`,
        });
      }
    }, 150);
    return () => window.clearInterval(interval);
  }, [
    correctCount,
    errorCount,
    maxCombo,
    persistSession,
    phase,
    selectedMode,
    selectedThemePack.label,
    sprintDuration,
    startedAtMs,
    themeKey,
  ]);

  // --- GHOST RACER CLOCK ---
  useEffect(() => {
    if (phase !== 'PLAYING' || selectedMode !== 'ghost-racer' || !startedAtMs) return;
    const interval = window.setInterval(() => {
      const elapsed = Date.now() - startedAtMs;
      setElapsedMs(elapsed);
      const gPct = evaluateGhostProgress(selectedRival.targetWpm, elapsed, passageText.length);
      setGhostPercent(gPct);
      if (gPct >= 100) {
        window.clearInterval(interval);
        const metrics = computeTypingMetrics(correctCount, errorCount, elapsed);
        const wordsTyped = Math.max(1, Math.round(correctCount / 5));
        typingAudio.playError();
        setPhase('GAME_OVER');
        void persistSession({
          mode: 'ghost-racer',
          theme: selectedRival.id,
          wpm: metrics.netWpm,
          accuracyPercent: metrics.accuracyPercent,
          score: metrics.netWpm * 10,
          maxCombo,
          wordsTyped,
          durationSeconds: Math.max(5, Math.round(elapsed / 1000)),
          outcome: 'defeated',
          headline: `${selectedRival.name} Reached the Finish Line First`,
          subline: `You paced ${metrics.netWpm} WPM vs ${selectedRival.targetWpm} WPM rival. Rematch to claim the win!`,
        });
      }
    }, 120);
    return () => window.clearInterval(interval);
  }, [
    correctCount,
    errorCount,
    maxCombo,
    passageText.length,
    persistSession,
    phase,
    selectedMode,
    selectedRival,
    startedAtMs,
  ]);

  // --- BOSS RUSH ATTACK CLOCK ---
  useEffect(() => {
    if (phase !== 'PLAYING' || selectedMode !== 'boss-rush') return;
    const stage = BOSS_RUSH_STAGES[bossStageIdx];
    const tickMs = 100;
    const stepPercent = (tickMs / stage.attackIntervalMs) * 100;

    const interval = window.setInterval(() => {
      if (startedAtMs) {
        setElapsedMs(Date.now() - startedAtMs);
      }
      setBossAttackProgress((prev) => {
        const next = prev + stepPercent;
        if (next >= 100) {
          // Boss attacks developer
          typingAudio.playError();
          setBossFlash('player-hurt');
          window.setTimeout(() => setBossFlash('none'), 260);
          setCombo(0);
          setPlayerHp((hp) => {
            const nextHp = Math.max(0, hp - stage.attackDamage);
            setBattleLog(`${stage.name} attacked for -${stage.attackDamage} HP! Stay sharp!`);
            if (nextHp <= 0) {
              const elapsed = startedAtMs ? Date.now() - startedAtMs : 15000;
              const metrics = computeTypingMetrics(correctCount, errorCount, elapsed);
              setPhase('GAME_OVER');
              void persistSession({
                mode: 'boss-rush',
                theme: stage.id,
                wpm: metrics.netWpm,
                accuracyPercent: metrics.accuracyPercent,
                score: bossScore,
                maxCombo,
                wordsTyped: bossWordsTyped,
                durationSeconds: Math.max(5, Math.round(elapsed / 1000)),
                outcome: 'defeated',
                headline: `Defeated by ${stage.name}`,
                subline: `Reached Stage ${bossStageIdx + 1}/3 with ${metrics.netWpm} WPM and ${bossScore} battle points.`,
              });
            }
            return nextHp;
          });
          return 0;
        }
        return next;
      });
    }, tickMs);

    return () => window.clearInterval(interval);
  }, [
    bossScore,
    bossStageIdx,
    bossWordsTyped,
    correctCount,
    errorCount,
    maxCombo,
    persistSession,
    phase,
    selectedMode,
    startedAtMs,
  ]);

  // --- HANDLE INPUT FOR SPEED SPRINT & GHOST RACER ---
  const handleTextModeChange = (value: string) => {
    if (phase !== 'PLAYING') return;
    if (!startedAtMs && value.length > 0) {
      setStartedAtMs(Date.now());
    }

    const prevLen = typedText.length;
    if (value.length > prevLen) {
      const addedChar = value[value.length - 1];
      const expectedChar = passageText[value.length - 1];
      if (addedChar === expectedChar) {
        typingAudio.playKeyClick(combo);
        setCorrectCount((c) => c + 1);
        setCombo((c) => {
          const next = c + 1;
          setMaxCombo((m) => Math.max(m, next));
          return next;
        });
      } else {
        typingAudio.playError();
        setErrorCount((e) => e + 1);
        setCombo(0);
      }
    }

    setTypedText(value);

    // Check passage completion
    if (value.length >= passageText.length) {
      const elapsed = startedAtMs ? Date.now() - startedAtMs : 5000;
      const finalCorrect = correctCount + (value[value.length - 1] === passageText[value.length - 1] ? 1 : 0);
      const metrics = computeTypingMetrics(finalCorrect, errorCount, elapsed);
      const wordsTyped = Math.max(1, Math.round(finalCorrect / 5));

      if (selectedMode === 'ghost-racer') {
        typingAudio.playVictory();
        setPhase('GAME_OVER');
        void persistSession({
          mode: 'ghost-racer',
          theme: selectedRival.id,
          wpm: metrics.netWpm,
          accuracyPercent: metrics.accuracyPercent,
          score: metrics.netWpm * 15 + 250,
          maxCombo,
          wordsTyped,
          durationSeconds: Math.max(5, Math.round(elapsed / 1000)),
          outcome: 'victory',
          headline: `Victory! You Beat ${selectedRival.name}`,
          subline: `Finished at ${metrics.netWpm} WPM (${metrics.accuracyPercent}% accuracy) ahead of the ${selectedRival.targetWpm} WPM ghost.`,
        });
      } else if (selectedMode === 'speed-sprint') {
        typingAudio.playVictory();
        setPhase('GAME_OVER');
        void persistSession({
          mode: 'speed-sprint',
          theme: themeKey,
          wpm: metrics.netWpm,
          accuracyPercent: metrics.accuracyPercent,
          score: metrics.netWpm * 14 + maxCombo * 5,
          maxCombo,
          wordsTyped,
          durationSeconds: Math.max(5, Math.round(elapsed / 1000)),
          outcome: 'completed',
          headline: `Full Passage Cleared at ${metrics.netWpm} WPM!`,
          subline: `${metrics.accuracyPercent}% accuracy across ${wordsTyped} words in ${selectedThemePack.label}.`,
        });
      }
    }
  };

  // --- HANDLE INPUT FOR BOSS RUSH ---
  const currentBossStage = BOSS_RUSH_STAGES[bossStageIdx] || BOSS_RUSH_STAGES[0];
  const currentBossPrompt =
    currentBossStage.prompts[bossPromptIdx % currentBossStage.prompts.length];

  const handleBossInputChange = (value: string) => {
    if (phase !== 'PLAYING' || selectedMode !== 'boss-rush') return;
    if (!startedAtMs) setStartedAtMs(Date.now());

    const prevLen = bossTyped.length;
    let nextCorrect = correctCount;
    let nextErrors = errorCount;
    let nextCombo = combo;

    if (value.length > prevLen) {
      const addedChar = value[value.length - 1];
      const expectedChar = currentBossPrompt[value.length - 1];
      if (addedChar === expectedChar) {
        typingAudio.playKeyClick(combo);
        nextCorrect += 1;
        nextCombo += 1;
        setCorrectCount(nextCorrect);
        setCombo(nextCombo);
        setMaxCombo((m) => Math.max(m, nextCombo));
      } else {
        typingAudio.playError();
        nextErrors += 1;
        nextCombo = 0;
        setErrorCount(nextErrors);
        setCombo(0);
      }
    }

    setBossTyped(value);

    // Trigger spell attack when typed matches prompt exactly
    if (value === currentBossPrompt) {
      const elapsed = startedAtMs ? Date.now() - startedAtMs : 4000;
      const liveMetrics = computeTypingMetrics(nextCorrect, nextErrors, elapsed);
      const { damage, isCritical } = computeBossDamage({
        promptLength: currentBossPrompt.length,
        accuracyPercent: liveMetrics.accuracyPercent,
        comboStreak: Math.max(1, Math.floor(nextCombo / 8)),
        wpm: liveMetrics.netWpm,
      });

      typingAudio.playBossHit(isCritical);
      setBossFlash(isCritical ? 'crit' : 'hit');
      window.setTimeout(() => setBossFlash('none'), 260);
      setBossAttackProgress(0);
      setBossTyped('');
      setBossWordsTyped((w) => w + Math.max(2, Math.round(currentBossPrompt.length / 5)));
      const gainedPts = damage * (isCritical ? 4 : 3);
      const updatedScore = bossScore + gainedPts;
      setBossScore(updatedScore);

      const nextBossHp = Math.max(0, bossHp - damage);
      if (nextBossHp <= 0) {
        // Boss defeated!
        if (bossStageIdx + 1 < BOSS_RUSH_STAGES.length) {
          const nextStageIdx = bossStageIdx + 1;
          const nextStage = BOSS_RUSH_STAGES[nextStageIdx];
          typingAudio.playWordClear(true);
          setBossStageIdx(nextStageIdx);
          setBossHp(nextStage.maxHp);
          setBossPromptIdx(0);
          setPlayerHp((hp) => Math.min(100, hp + 20));
          setBattleLog(
            `${currentBossStage.name} defeated! +20 HP restored. Now facing ${nextStage.name}!`
          );
        } else {
          // All 3 bosses defeated!
          typingAudio.playVictory();
          setBossHp(0);
          setPhase('GAME_OVER');
          void persistSession({
            mode: 'boss-rush',
            theme: 'all-bosses',
            wpm: liveMetrics.netWpm,
            accuracyPercent: liveMetrics.accuracyPercent,
            score: updatedScore + 500,
            maxCombo: Math.max(maxCombo, nextCombo),
            wordsTyped: bossWordsTyped + Math.round(currentBossPrompt.length / 5),
            durationSeconds: Math.max(5, Math.round(elapsed / 1000)),
            outcome: 'victory',
            headline: 'All 3 CSE Bosses Defeated!',
            subline: `Cleared NullPointer Hydra, Deadlock Leviathan & O(2^n) Dragon at ${liveMetrics.netWpm} WPM.`,
          });
        }
      } else {
        setBossHp(nextBossHp);
        setBossPromptIdx((p) => p + 1);
        setBattleLog(
          isCritical
            ? `CRITICAL HIT! Dealt ${damage} damage to ${currentBossStage.name}!`
            : `Hit! Dealt ${damage} damage to ${currentBossStage.name}.`
        );
      }
    }
  };

  // --- CODE RAIN 60FPS CANVAS LOOP ---
  useEffect(() => {
    if (selectedMode !== 'code-rain' || phase !== 'PLAYING') {
      rainStateRef.current.active = false;
      return;
    }

    rainStateRef.current.active = true;
    rainStateRef.current.lastFrameAt = performance.now();
    let rafId = 0;

    const finishRainGame = () => {
      const st = rainStateRef.current;
      st.active = false;
      const elapsed = Math.max(5000, Date.now() - st.startedAt);
      const metrics = computeTypingMetrics(st.correctChars, st.incorrectChars, elapsed);
      typingAudio.playError();
      setPhase('GAME_OVER');
      void persistSession({
        mode: 'code-rain',
        theme: `wave-${st.wave}`,
        wpm: metrics.netWpm,
        accuracyPercent: metrics.accuracyPercent,
        score: st.score,
        maxCombo: st.maxCombo,
        wordsTyped: st.wordsCleared,
        durationSeconds: Math.max(5, Math.round(elapsed / 1000)),
        outcome: st.wordsCleared >= 15 ? 'victory' : 'completed',
        headline: `Code Rain Defense · Wave ${st.wave} Reached`,
        subline: `Destroyed ${st.wordsCleared} packets at ${metrics.netWpm} WPM with ${st.score} arcade points.`,
      });
    };

    const tick = (now: number) => {
      const st = rainStateRef.current;
      if (!st.active) return;

      const dt = Math.min(0.08, Math.max(0.004, (now - st.lastFrameAt) / 1000));
      st.lastFrameAt = now;

      // Spawn new packets scaled by wave
      const spawnInterval = Math.max(1150, 2600 - st.wave * 210);
      const maxSimultaneous = Math.min(8, 3 + st.wave);
      if (now - st.lastSpawnAt >= spawnInterval && st.packets.length < maxSimultaneous) {
        st.lastSpawnAt = now;
        const used = new Set(st.packets.map((p) => p.text));
        const shouldHeal = st.shieldHp < 5 && Math.random() < 0.14;
        const shouldBoss = !shouldHeal && st.wave >= 2 && Math.random() < 0.12;
        const picked = pickCodeRainWord(
          st.wave,
          used,
          shouldHeal ? 'heal' : shouldBoss ? 'boss' : undefined
        );
        const speedBase = picked.kind === 'boss' ? 0.048 : 0.072 + st.wave * 0.011;
        st.packets.push({
          id: st.nextId++,
          text: picked.text,
          typed: 0,
          x: 0.14 + Math.random() * 0.72,
          y: 0.04,
          speed: speedBase + Math.random() * 0.015,
          kind: picked.kind,
        });
      }

      // Move packets & detect shield impact
      let hudDirty = false;
      const surviving: RainPacket[] = [];
      for (const pkt of st.packets) {
        pkt.y += pkt.speed * dt;
        if (pkt.y >= 0.88) {
          // Impact with production server shield
          if (st.lockedId === pkt.id) {
            st.lockedId = null;
            setRainInputValue('');
          }
          st.combo = 0;
          st.shieldHp = Math.max(0, st.shieldHp - 1);
          typingAudio.playError();
          hudDirty = true;
          for (let i = 0; i < 10; i++) {
            st.particles.push({
              x: pkt.x,
              y: 0.88,
              vx: (Math.random() - 0.5) * 0.45,
              vy: -Math.random() * 0.35,
              life: 1,
              color: '#f43f5e',
            });
          }
        } else {
          surviving.push(pkt);
        }
      }
      st.packets = surviving;

      // Update particles & laser beams
      st.particles = st.particles
        .map((p) => ({
          ...p,
          x: p.x + p.vx * dt,
          y: p.y + p.vy * dt,
          life: p.life - dt * 2.2,
        }))
        .filter((p) => p.life > 0);

      st.beams = st.beams
        .map((b) => ({ ...b, life: b.life - dt * 5.5 }))
        .filter((b) => b.life > 0);

      // Render canvas
      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          const w = canvas.width;
          const h = canvas.height;

          // Deep command-center arena background
          const bg = ctx.createLinearGradient(0, 0, 0, h);
          bg.addColorStop(0, '#0b1120');
          bg.addColorStop(1, '#111827');
          ctx.fillStyle = bg;
          ctx.fillRect(0, 0, w, h);

          // Subtle radar grid
          ctx.strokeStyle = 'rgba(148, 163, 184, 0.08)';
          ctx.lineWidth = 1;
          for (let gx = 0; gx < w; gx += 64) {
            ctx.beginPath();
            ctx.moveTo(gx, 0);
            ctx.lineTo(gx, h);
            ctx.stroke();
          }
          for (let gy = 0; gy < h; gy += 56) {
            ctx.beginPath();
            ctx.moveTo(0, gy);
            ctx.lineTo(w, gy);
            ctx.stroke();
          }

          // Shield defense line at bottom
          const shieldY = Math.round(h * 0.88);
          ctx.strokeStyle = st.shieldHp <= 2 ? 'rgba(244, 63, 94, 0.75)' : 'rgba(16, 185, 129, 0.6)';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(16, shieldY);
          ctx.lineTo(w - 16, shieldY);
          ctx.stroke();

          // Defense turret at bottom center
          const turretX = w / 2;
          const turretY = h - 18;
          ctx.fillStyle = '#1e293b';
          ctx.strokeStyle = '#38bdf8';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(turretX, turretY, 16, Math.PI, 0);
          ctx.fill();
          ctx.stroke();

          // Draw targeting beams
          for (const b of st.beams) {
            ctx.strokeStyle = b.color;
            ctx.globalAlpha = Math.max(0, b.life);
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            ctx.moveTo(turretX, turretY - 12);
            ctx.lineTo(b.targetX * w, b.targetY * h);
            ctx.stroke();
            ctx.globalAlpha = 1;
          }

          // Draw packets
          ctx.font = '700 15px "JetBrains Mono", ui-monospace, SFMono-Regular, monospace';
          ctx.textBaseline = 'middle';

          for (const pkt of st.packets) {
            const px = pkt.x * w;
            const py = pkt.y * h;
            const isLocked = st.lockedId === pkt.id;
            const textWidth = ctx.measureText(pkt.text).width;
            const boxW = textWidth + 26;
            const boxH = 34;
            const bx = Math.max(12, Math.min(w - boxW - 12, px - boxW / 2));
            const by = py - boxH / 2;

            // Packet surface
            ctx.fillStyle =
              pkt.kind === 'heal'
                ? 'rgba(16, 185, 129, 0.2)'
                : pkt.kind === 'boss'
                  ? 'rgba(217, 70, 239, 0.22)'
                  : isLocked
                    ? 'rgba(56, 189, 248, 0.22)'
                    : 'rgba(30, 41, 59, 0.92)';
            ctx.strokeStyle =
              pkt.kind === 'heal'
                ? '#10b981'
                : pkt.kind === 'boss'
                  ? '#e879f9'
                  : isLocked
                    ? '#38bdf8'
                    : 'rgba(148, 163, 184, 0.35)';
            ctx.lineWidth = isLocked ? 2 : 1.25;

            ctx.beginPath();
            ctx.roundRect(bx, by, boxW, boxH, 8);
            ctx.fill();
            ctx.stroke();

            // Typed vs untyped characters
            const typedPart = pkt.text.slice(0, pkt.typed);
            const restPart = pkt.text.slice(pkt.typed);
            const textStartX = bx + 13;

            if (typedPart) {
              ctx.fillStyle = '#34d399';
              ctx.fillText(typedPart, textStartX, py);
            }
            const typedW = ctx.measureText(typedPart).width;
            ctx.fillStyle = pkt.kind === 'heal' ? '#a7f3d0' : pkt.kind === 'boss' ? '#f5d0fe' : '#f8fafc';
            ctx.fillText(restPart, textStartX + typedW, py);
          }

          // Draw particles
          for (const p of st.particles) {
            ctx.globalAlpha = Math.max(0, p.life);
            ctx.fillStyle = p.color;
            ctx.beginPath();
            ctx.arc(p.x * w, p.y * h, 3.2, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.globalAlpha = 1;
        }
      }

      if (st.shieldHp <= 0) {
        finishRainGame();
        return;
      }

      if (hudDirty) {
        const metrics = computeTypingMetrics(
          st.correctChars,
          st.incorrectChars,
          Date.now() - st.startedAt
        );
        const lockedPkt = st.packets.find((p) => p.id === st.lockedId);
        setRainHud({
          score: st.score,
          wave: st.wave,
          shieldHp: st.shieldHp,
          combo: st.combo,
          maxCombo: st.maxCombo,
          wordsCleared: st.wordsCleared,
          wpm: metrics.netWpm,
          accuracy: metrics.accuracyPercent,
          activeWord: lockedPkt ? lockedPkt.text : '',
        });
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      rainStateRef.current.active = false;
      window.cancelAnimationFrame(rafId);
    };
  }, [persistSession, phase, selectedMode]);

  const handleRainKeyInput = (nextValue: string) => {
    if (phase !== 'PLAYING' || selectedMode !== 'code-rain') return;
    const st = rainStateRef.current;
    if (!st.active) return;

    const clean = nextValue.toLowerCase();
    if (!clean) {
      if (st.lockedId !== null) {
        const current = st.packets.find((p) => p.id === st.lockedId);
        if (current) current.typed = 0;
        st.lockedId = null;
      }
      setRainInputValue('');
      return;
    }

    const lastChar = clean[clean.length - 1];
    let target = st.packets.find((p) => p.id === st.lockedId) || null;

    if (!target) {
      // Lock onto lowest (most urgent) packet starting with lastChar
      const candidates = st.packets
        .filter((p) => p.text.startsWith(lastChar))
        .sort((a, b) => b.y - a.y);
      if (candidates.length > 0) {
        target = candidates[0];
        st.lockedId = target.id;
      }
    }

    if (target && target.text[target.typed] === lastChar) {
      target.typed += 1;
      st.correctChars += 1;
      st.combo += 1;
      if (st.combo > st.maxCombo) st.maxCombo = st.combo;
      typingAudio.playKeyClick(st.combo);

      st.beams.push({
        targetX: target.x,
        targetY: target.y,
        life: 1,
        color: target.kind === 'heal' ? '#10b981' : target.kind === 'boss' ? '#e879f9' : '#38bdf8',
      });

      if (target.typed >= target.text.length) {
        // Packet destroyed!
        const multiplier = 1 + Math.min(3, Math.floor(st.combo / 8));
        const basePoints = target.kind === 'boss' ? 120 : target.kind === 'heal' ? 60 : target.text.length * 10;
        st.score += basePoints * multiplier;
        st.wordsCleared += 1;
        st.wave = 1 + Math.floor(st.wordsCleared / 6);

        if (target.kind === 'heal') {
          st.shieldHp = Math.min(5, st.shieldHp + 1);
        }

        typingAudio.playWordClear(target.kind !== 'normal');
        const burstColor =
          target.kind === 'heal' ? '#10b981' : target.kind === 'boss' ? '#e879f9' : '#38bdf8';
        for (let i = 0; i < 14; i++) {
          st.particles.push({
            x: target.x,
            y: target.y,
            vx: (Math.random() - 0.5) * 0.5,
            vy: (Math.random() - 0.5) * 0.5,
            life: 1,
            color: burstColor,
          });
        }

        st.packets = st.packets.filter((p) => p.id !== target!.id);
        st.lockedId = null;
        setRainInputValue('');
      } else {
        setRainInputValue(target.text.slice(0, target.typed));
      }
    } else {
      st.incorrectChars += 1;
      st.combo = 0;
      typingAudio.playError();
      setRainInputValue(target ? target.text.slice(0, target.typed) : '');
    }

    const metrics = computeTypingMetrics(
      st.correctChars,
      st.incorrectChars,
      Date.now() - st.startedAt
    );
    const activePkt = st.packets.find((p) => p.id === st.lockedId);
    setRainHud({
      score: st.score,
      wave: st.wave,
      shieldHp: st.shieldHp,
      combo: st.combo,
      maxCombo: st.maxCombo,
      wordsCleared: st.wordsCleared,
      wpm: metrics.netWpm,
      accuracy: metrics.accuracyPercent,
      activeWord: activePkt ? activePkt.text : '',
    });
  };

  // Live metrics for Speed Sprint, Ghost Racer, and Boss Rush
  const liveTextMetrics = useMemo(
    () => computeTypingMetrics(correctCount, errorCount, elapsedMs),
    [correctCount, elapsedMs, errorCount]
  );

  const playerRacePercent = useMemo(() => {
    if (!passageText.length) return 0;
    return Math.min(100, Math.round((typedText.length / passageText.length) * 1000) / 10);
  }, [passageText.length, typedText.length]);

  const finishEarlyRain = () => {
    const st = rainStateRef.current;
    st.active = false;
    const elapsed = Math.max(5000, Date.now() - st.startedAt);
    const metrics = computeTypingMetrics(st.correctChars, st.incorrectChars, elapsed);
    setPhase('GAME_OVER');
    void persistSession({
      mode: 'code-rain',
      theme: `wave-${st.wave}`,
      wpm: metrics.netWpm,
      accuracyPercent: metrics.accuracyPercent,
      score: st.score,
      maxCombo: st.maxCombo,
      wordsTyped: st.wordsCleared,
      durationSeconds: Math.max(5, Math.round(elapsed / 1000)),
      outcome: 'completed',
      headline: `Code Rain Run Ended · Wave ${st.wave}`,
      subline: `Cleared ${st.wordsCleared} packets at ${metrics.netWpm} WPM (${st.score} pts).`,
    });
  };

  return (
    <div className="space-y-6">
      {/* Architectural Monochrome Typing Arena Hero */}
      <section className="relative overflow-hidden rounded-2xl bg-white dark:bg-[#111113] border border-neutral-200/90 dark:border-neutral-800 p-6 sm:p-8">
        <div className="relative flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-2 text-[11px] font-mono uppercase tracking-[0.14em] text-neutral-500 dark:text-neutral-400">
              <Keyboard className="w-3.5 h-3.5" aria-hidden="true" />
              <span>CSE Developer Typing Arena · 4 Interactive Game Modes</span>
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-balance text-neutral-950 dark:text-white">
              Master Coding Speed &amp; Arcade Reflexes
            </h1>
            <p className="text-sm text-neutral-600 dark:text-neutral-400 leading-relaxed">
              Train raw WPM on DSA &amp; real code syntax, defend your server in Code Rain, battle
              syntax bosses with combo crits, or outpace AI Ghost Rivals on the campus leaderboard.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="grid grid-cols-3 gap-3 bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl px-4 py-3 text-center">
              <div>
                <p className="text-[11px] text-neutral-500 dark:text-neutral-400">Best WPM</p>
                <p className="font-mono tabular-nums text-xl font-bold text-neutral-950 dark:text-white">
                  {summary?.bestWpm ?? 0}
                </p>
              </div>
              <div>
                <p className="text-[11px] text-neutral-500 dark:text-neutral-400">Accuracy</p>
                <p className="font-mono tabular-nums text-xl font-bold text-neutral-950 dark:text-white">
                  {summary?.avgAccuracy ?? 0}%
                </p>
              </div>
              <div>
                <p className="text-[11px] text-neutral-500 dark:text-neutral-400">Typing XP</p>
                <p className="font-mono tabular-nums text-xl font-bold text-neutral-950 dark:text-white">
                  {summary?.totalXp ?? 0}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={toggleMute}
              aria-label={muted ? 'Unmute typing sound effects' : 'Mute typing sound effects'}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-white hover:bg-neutral-100 dark:bg-neutral-900 dark:hover:bg-neutral-800 border border-neutral-200 dark:border-neutral-800 text-xs font-semibold text-neutral-800 dark:text-neutral-200 whitespace-nowrap transition-colors"
            >
              {muted ? (
                <VolumeX className="w-4 h-4 text-neutral-500" aria-hidden="true" />
              ) : (
                <Volume2 className="w-4 h-4 text-neutral-900 dark:text-white" aria-hidden="true" />
              )}
              <span>{muted ? 'Sound Off' : 'Sound On'}</span>
            </button>
          </div>
        </div>
      </section>

      {/* Slideable Feature Photo Gallery */}
      <FeaturePhotoSlider
        slides={FEATURE_PHOTO_ALBUMS.typing}
        variant="gallery"
        heading="Developer Typing Arena & Arcade Modes Slides"
      />

      {/* Primary Section Tabs */}
      <div className="flex flex-wrap items-center gap-2">
        {(
          [
            { id: 'play', label: 'Game Arena (4 Modes)', icon: Keyboard },
            {
              id: 'leaderboard',
              label: `WPM Leaderboard (${summary?.leaderboard.length ?? 0})`,
              icon: Trophy,
            },
            {
              id: 'history',
              label: `My Runs (${summary?.sessions.length ?? 0})`,
              icon: History,
            },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const active = arenaTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setArenaTab(tab.id)}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors ${
                active
                  ? 'bg-neutral-950 text-white dark:bg-white dark:text-neutral-950'
                  : 'bg-white dark:bg-[#111113] border border-neutral-200 dark:border-neutral-800 text-neutral-700 dark:text-neutral-300 hover:bg-neutral-50 dark:hover:bg-neutral-800'
              }`}
            >
              <Icon className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {arenaTab === 'play' && (
        <div className="space-y-5">
          {/* 4 Gaming Mode Selector Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            {TYPING_MODES.map((m) => {
              const isSelected = selectedMode === m.id;
              const best = summary?.bestByMode[m.id];
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => switchMode(m.id)}
                  className={`text-left overflow-hidden rounded-2xl border transition-all flex flex-col justify-between ${
                    isSelected
                      ? 'bg-neutral-950 text-white border-neutral-950 dark:bg-white dark:text-neutral-950 dark:border-white shadow-sm'
                      : 'bg-white dark:bg-[#111113] border-neutral-200/90 dark:border-neutral-800 hover:border-neutral-400 dark:hover:border-neutral-600'
                  }`}
                >
                  <div className="p-4 space-y-2 flex-1 flex flex-col justify-between">
                    <div className="space-y-1">
                      <p
                        className={`text-[11px] font-mono uppercase tracking-wider ${
                          isSelected
                            ? 'text-neutral-300 dark:text-neutral-600'
                            : 'text-neutral-500 dark:text-neutral-400'
                        }`}
                      >
                        {m.badgeText}
                      </p>
                      <h2
                        className={`font-display text-base font-bold ${
                          isSelected
                            ? 'text-white dark:text-neutral-950'
                            : 'text-neutral-950 dark:text-white'
                        }`}
                      >
                        {m.name}
                      </h2>
                      <p
                        className={`text-xs leading-relaxed ${
                          isSelected
                            ? 'text-neutral-300 dark:text-neutral-700'
                            : 'text-neutral-600 dark:text-neutral-400'
                        }`}
                      >
                        {m.shortDesc}
                      </p>
                    </div>
                    <div
                      className={`pt-2 border-t flex items-center justify-between text-xs font-mono tabular-nums ${
                        isSelected
                          ? 'border-white/15 dark:border-neutral-200'
                          : 'border-neutral-100 dark:border-neutral-800'
                      }`}
                    >
                      <span
                        className={
                          isSelected
                            ? 'text-neutral-300 dark:text-neutral-600'
                            : 'text-neutral-500 dark:text-neutral-400'
                        }
                      >
                        {best ? `Best: ${best.bestWpm} WPM` : 'Not played yet'}
                      </span>
                      <span className="font-semibold">
                        {isSelected ? 'Selected' : 'Select'}
                      </span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          {/* ACTIVE GAME STAGE CONTAINER */}
          <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden shadow-xs">
            {/* Top Mode Control & HUD Strip */}
            <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-950/60 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-3 text-xs">
                <span className="font-display text-sm font-bold text-slate-950 dark:text-white">
                  {MODE_LABEL[selectedMode]}
                </span>
                <span className="text-slate-400" aria-hidden="true">
                  ·
                </span>
                {selectedMode === 'code-rain' ? (
                  <div className="flex flex-wrap items-center gap-4 font-mono tabular-nums">
                    <span className="text-emerald-700 dark:text-emerald-400 font-semibold">
                      Wave {rainHud.wave}
                    </span>
                    <span className="text-indigo-700 dark:text-indigo-300 font-semibold">
                      Score: {rainHud.score}
                    </span>
                    <span className="text-slate-700 dark:text-slate-300">
                      {rainHud.wpm} WPM · {rainHud.accuracy}%
                    </span>
                    <span className="inline-flex items-center gap-1 text-rose-600 dark:text-rose-400 font-semibold">
                      <Heart className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                      Shield: {rainHud.shieldHp}/5
                    </span>
                    <span className="text-amber-600 dark:text-amber-400 font-semibold">
                      Combo x{1 + Math.min(3, Math.floor(rainHud.combo / 8))}
                    </span>
                  </div>
                ) : selectedMode === 'boss-rush' ? (
                  <div className="flex flex-wrap items-center gap-4 font-mono tabular-nums">
                    <span className="text-rose-600 dark:text-rose-400 font-semibold">
                      Stage {bossStageIdx + 1}/3
                    </span>
                    <span className="text-indigo-700 dark:text-indigo-300 font-semibold">
                      {liveTextMetrics.netWpm} WPM
                    </span>
                    <span className="text-emerald-700 dark:text-emerald-400 font-semibold">
                      {liveTextMetrics.accuracyPercent}% Acc
                    </span>
                    <span className="text-amber-600 dark:text-amber-400 font-semibold">
                      Score: {bossScore}
                    </span>
                  </div>
                ) : (
                  <div className="flex flex-wrap items-center gap-4 font-mono tabular-nums">
                    <span className="text-indigo-700 dark:text-indigo-300 font-semibold">
                      {liveTextMetrics.netWpm} WPM
                    </span>
                    <span className="text-emerald-700 dark:text-emerald-400 font-semibold">
                      {liveTextMetrics.accuracyPercent}% Acc
                    </span>
                    <span className="text-amber-600 dark:text-amber-400 font-semibold">
                      Streak: {combo}
                    </span>
                    {selectedMode === 'speed-sprint' && (
                      <span className="text-rose-600 dark:text-rose-400 font-bold">
                        Time: {timeLeftSec}s
                      </span>
                    )}
                    {selectedMode === 'ghost-racer' && (
                      <span className="text-slate-700 dark:text-slate-300">
                        Rival: {selectedRival.targetWpm} WPM
                      </span>
                    )}
                  </div>
                )}
              </div>

              <div className="flex items-center gap-2">
                {phase === 'PLAYING' && selectedMode === 'code-rain' && (
                  <>
                    <button
                      type="button"
                      onClick={() => setPhase('PAUSED')}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap"
                    >
                      <Pause className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Pause</span>
                    </button>
                    <button
                      type="button"
                      onClick={finishEarlyRain}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold whitespace-nowrap"
                    >
                      <span>Finish &amp; Save</span>
                    </button>
                  </>
                )}
                {phase === 'PAUSED' && selectedMode === 'code-rain' && (
                  <button
                    type="button"
                    onClick={() => {
                      setPhase('PLAYING');
                      window.setTimeout(() => rainInputRef.current?.focus(), 40);
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold whitespace-nowrap"
                  >
                    <Play className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Resume</span>
                  </button>
                )}
                {phase !== 'TITLE_MENU' && (
                  <button
                    type="button"
                    onClick={() => startSelectedGame()}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap"
                  >
                    <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Restart</span>
                  </button>
                )}
              </div>
            </div>

            {/* TITLE MENU STATE */}
            {phase === 'TITLE_MENU' && (
              <div className="p-6 sm:p-8 space-y-6">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                  <div className="space-y-2 max-w-2xl">
                    <h3 className="font-display text-2xl font-extrabold text-slate-950 dark:text-white">
                      {MODE_LABEL[selectedMode]}
                    </h3>
                    {selectedMode === 'speed-sprint' && (
                      <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                        Choose a CSE topic pack and timer. Typing starts the clock automatically on
                        your first keystroke—aim for 95%+ accuracy to unlock maximum Typing XP.
                      </p>
                    )}
                    {selectedMode === 'code-rain' && (
                      <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                        Type falling CS keywords to fire your defense laser before they hit the
                        production shield line. Clear green heal words to restore Shield HP and
                        magenta Boss packets for bonus points.
                      </p>
                    )}
                    {selectedMode === 'boss-rush' && (
                      <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                        Face 3 escalating CSE bosses: NullPointer Hydra, Deadlock Leviathan, and the
                        O(2^n) Dragon. Type real code spells accurately to land Critical Hits before
                        the boss attack meter fills.
                      </p>
                    )}
                    {selectedMode === 'ghost-racer' && (
                      <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                        Pick your AI Ghost Rival and a CSE track, then race live across the dual-lane
                        track. Cross 100% before the Ghost car finishes to earn Victory Bonus XP.
                      </p>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => startSelectedGame()}
                    className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-neutral-950 hover:bg-neutral-800 dark:bg-white dark:text-neutral-950 dark:hover:bg-neutral-200 text-white text-sm font-semibold whitespace-nowrap shrink-0"
                  >
                    <Play className="w-4 h-4 fill-current" aria-hidden="true" />
                    <span>Start Game</span>
                  </button>
                </div>

                {/* Mode-Specific Setup Options */}
                {(selectedMode === 'speed-sprint' || selectedMode === 'ghost-racer') && (
                  <div className="pt-4 border-t border-slate-100 dark:border-slate-800 grid grid-cols-1 lg:grid-cols-2 gap-5">
                    <div className="space-y-2">
                      <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                        Select CSE Passage Pack
                      </p>
                      <div className="grid grid-cols-2 gap-2">
                        {TYPING_THEME_PACKS.map((pack) => (
                          <button
                            key={pack.key}
                            type="button"
                            onClick={() => setThemeKey(pack.key)}
                            className={`p-3 rounded-xl border text-left transition-colors ${
                              themeKey === pack.key
                                ? 'border-indigo-500 bg-indigo-50/80 dark:bg-indigo-500/15 text-indigo-950 dark:text-indigo-200'
                                : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/60 text-slate-800 dark:text-slate-200'
                            }`}
                          >
                            <p className="text-xs font-bold">{pack.label}</p>
                            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                              {pack.subtitle}
                            </p>
                          </button>
                        ))}
                      </div>
                    </div>

                    {selectedMode === 'speed-sprint' ? (
                      <div className="space-y-2">
                        <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                          Sprint Duration
                        </p>
                        <div className="flex items-center gap-2">
                          {([30, 60] as const).map((sec) => (
                            <button
                              key={sec}
                              type="button"
                              onClick={() => setSprintDuration(sec)}
                              className={`px-4 py-2.5 rounded-xl border text-xs font-bold font-mono tabular-nums transition-colors ${
                                sprintDuration === sec
                                  ? 'border-indigo-500 bg-indigo-600 text-white'
                                  : 'border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                              }`}
                            >
                              {sec} Seconds
                            </button>
                          ))}
                        </div>
                      </div>
                    ) : (
                      <div className="space-y-2">
                        <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                          Choose Ghost Rival Pace
                        </p>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                          {GHOST_RIVALS.map((rival) => (
                            <button
                              key={rival.id}
                              type="button"
                              onClick={() => setSelectedRivalId(rival.id)}
                              className={`p-3 rounded-xl border text-left transition-colors ${
                                selectedRivalId === rival.id
                                  ? 'border-amber-500 bg-amber-50/90 dark:bg-amber-500/15 text-amber-950 dark:text-amber-200'
                                  : 'border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/60'
                              }`}
                            >
                              <p className="text-xs font-bold">{rival.name}</p>
                              <p className="text-[11px] font-mono tabular-nums text-slate-600 dark:text-slate-400 mt-0.5">
                                {rival.targetWpm} WPM · {rival.role}
                              </p>
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {selectedMode === 'boss-rush' && (
                  <div className="pt-4 border-t border-slate-100 dark:border-slate-800 grid grid-cols-1 md:grid-cols-3 gap-3">
                    {BOSS_RUSH_STAGES.map((stage) => (
                      <div
                        key={stage.id}
                        className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 space-y-1"
                      >
                        <p className="text-xs text-slate-500 dark:text-slate-400">{stage.title}</p>
                        <p className="font-display text-sm font-bold text-slate-950 dark:text-white">
                          {stage.name}
                        </p>
                        <p className="text-xs font-mono tabular-nums text-rose-600 dark:text-rose-400">
                          HP: {stage.maxHp} · Attack: -{stage.attackDamage} HP
                        </p>
                      </div>
                    ))}
                  </div>
                )}

                {selectedMode === 'code-rain' && (
                  <div className="pt-4 border-t border-slate-100 dark:border-slate-800 grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                    <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60">
                      <p className="font-bold text-sky-700 dark:text-sky-400">Standard CS Packets</p>
                      <p className="text-slate-600 dark:text-slate-300 mt-1">
                        Type any falling word to lock on and zap it before it hits the defense line.
                      </p>
                    </div>
                    <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60">
                      <p className="font-bold text-emerald-700 dark:text-emerald-400">
                        Green Patch Packets
                      </p>
                      <p className="text-slate-600 dark:text-slate-300 mt-1">
                        Type green words like patch or hotfix to repair +1 Server Shield heart.
                      </p>
                    </div>
                    <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60">
                      <p className="font-bold text-fuchsia-700 dark:text-fuchsia-400">
                        Magenta Boss Packets
                      </p>
                      <p className="text-slate-600 dark:text-slate-300 mt-1">
                        High-value multi-word CSE terms drop slowly from Wave 2 onward for 120+ pts.
                      </p>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* ACTIVE PLAY: SPEED SPRINT & GHOST RACER */}
            {(phase === 'PLAYING' || phase === 'PAUSED') &&
              (selectedMode === 'speed-sprint' || selectedMode === 'ghost-racer') && (
                <div className="p-6 space-y-5">
                  {/* Live Dual-Lane Racetrack for Ghost Racer */}
                  {selectedMode === 'ghost-racer' && (
                    <div className="p-4 rounded-xl bg-slate-950 text-white space-y-3 border border-slate-800">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-amber-300">
                          Live Track · {selectedThemePack.label}
                        </span>
                        <span className="font-mono tabular-nums text-slate-300">
                          {playerRacePercent >= ghostPercent
                            ? `Leading by +${Math.round(playerRacePercent - ghostPercent)}%`
                            : `Behind by -${Math.round(ghostPercent - playerRacePercent)}%`}
                        </span>
                      </div>

                      {/* Player Lane */}
                      <div className="space-y-1">
                        <div className="flex items-center justify-between text-xs font-mono tabular-nums">
                          <span className="text-emerald-300 font-semibold">{studentName} (You)</span>
                          <span>
                            {liveTextMetrics.netWpm} WPM · {Math.round(playerRacePercent)}%
                          </span>
                        </div>
                        <div className="relative h-3 rounded-full bg-slate-800 overflow-hidden">
                          <div
                            className="h-full bg-gradient-to-r from-emerald-500 to-cyan-400 transition-all duration-150"
                            style={{ width: `${playerRacePercent}%` }}
                          />
                        </div>
                      </div>

                      {/* Ghost Rival Lane */}
                      <div className="space-y-1">
                        <div className="flex items-center justify-between text-xs font-mono tabular-nums">
                          <span className="text-rose-300 font-semibold">{selectedRival.name}</span>
                          <span>
                            {selectedRival.targetWpm} WPM · {Math.round(ghostPercent)}%
                          </span>
                        </div>
                        <div className="relative h-3 rounded-full bg-slate-800 overflow-hidden">
                          <div
                            className="h-full bg-gradient-to-r from-amber-500 to-rose-500 transition-all duration-150"
                            style={{ width: `${ghostPercent}%` }}
                          />
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Passage Display with Character-by-Character Highlighting */}
                  <div
                    onClick={() => textInputRef.current?.focus()}
                    className="p-5 sm:p-6 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 font-mono text-base sm:text-lg leading-relaxed tracking-wide select-none cursor-text"
                  >
                    {passageText.split('').map((ch, idx) => {
                      const isTyped = idx < typedText.length;
                      const isCurrent = idx === typedText.length;
                      const isCorrect = isTyped && typedText[idx] === ch;
                      const cls = isTyped
                        ? isCorrect
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'bg-rose-500/20 text-rose-700 dark:text-rose-300 underline decoration-rose-500'
                        : isCurrent
                          ? 'bg-indigo-600 text-white rounded-xs px-0.5'
                          : 'text-slate-500 dark:text-slate-400';
                      return (
                        <span key={idx} className={cls}>
                          {ch}
                        </span>
                      );
                    })}
                  </div>

                  {/* Direct Accessible Typing Input */}
                  <div className="space-y-1.5">
                    <label
                      htmlFor="typing-arena-input"
                      className="text-xs font-medium text-slate-600 dark:text-slate-400"
                    >
                      Type the passage above directly (timer starts on your first character):
                    </label>
                    <input
                      id="typing-arena-input"
                      ref={textInputRef}
                      type="text"
                      value={typedText}
                      onChange={(e) => handleTextModeChange(e.target.value)}
                      autoComplete="off"
                      autoCorrect="off"
                      autoCapitalize="off"
                      spellCheck={false}
                      placeholder="Start typing here..."
                      className="w-full px-4 py-3 rounded-xl border-2 border-indigo-400/70 dark:border-indigo-500/60 bg-white dark:bg-slate-950 font-mono text-sm text-slate-950 dark:text-white focus:outline-none focus:border-indigo-600"
                    />
                  </div>
                </div>
              )}

            {/* ACTIVE PLAY: CODE RAIN DEFENSE (2D CANVAS ARCADE) */}
            {(phase === 'PLAYING' || phase === 'PAUSED') && selectedMode === 'code-rain' && (
              <div className="p-4 sm:p-5 space-y-4 bg-slate-950">
                <div className="relative rounded-xl overflow-hidden border border-slate-800">
                  <canvas
                    ref={canvasRef}
                    width={960}
                    height={390}
                    onClick={() => rainInputRef.current?.focus()}
                    className="w-full h-[340px] sm:h-[390px] block cursor-crosshair"
                  />

                  {phase === 'PAUSED' && (
                    <div className="absolute inset-0 bg-slate-950/75 backdrop-blur-xs flex flex-col items-center justify-center gap-3 text-white">
                      <p className="font-display text-2xl font-extrabold">Game Paused</p>
                      <button
                        type="button"
                        onClick={() => {
                          setPhase('PLAYING');
                          window.setTimeout(() => rainInputRef.current?.focus(), 40);
                        }}
                        className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold"
                      >
                        <Play className="w-4 h-4 fill-current" aria-hidden="true" />
                        <span>Resume Defense</span>
                      </button>
                    </div>
                  )}
                </div>

                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                  <div className="flex-1 relative">
                    <input
                      ref={rainInputRef}
                      type="text"
                      value={rainInputValue}
                      onChange={(e) => handleRainKeyInput(e.target.value)}
                      disabled={phase === 'PAUSED'}
                      autoComplete="off"
                      autoCorrect="off"
                      autoCapitalize="off"
                      spellCheck={false}
                      placeholder="Type any falling CS word to lock on & blast..."
                      aria-label="Code Rain Defense word input"
                      className="w-full px-4 py-3 rounded-xl bg-slate-900 border-2 border-emerald-500/60 text-emerald-200 font-mono text-sm placeholder:text-slate-500 focus:outline-none focus:border-emerald-400"
                    />
                  </div>
                  <div className="px-4 py-3 rounded-xl bg-slate-900 border border-slate-800 text-xs font-mono tabular-nums text-slate-300 flex items-center gap-3 shrink-0">
                    <span>
                      Target:{' '}
                      <strong className="text-sky-400">
                        {rainHud.activeWord || 'Any packet'}
                      </strong>
                    </span>
                    <span className="text-slate-600">|</span>
                    <span>
                      Cleared: <strong className="text-emerald-400">{rainHud.wordsCleared}</strong>
                    </span>
                  </div>
                </div>
              </div>
            )}

            {/* ACTIVE PLAY: SYNTAX BOSS RUSH (RPG BATTLE) */}
            {(phase === 'PLAYING' || phase === 'PAUSED') && selectedMode === 'boss-rush' && (
              <div
                className={`p-6 space-y-5 transition-colors duration-200 ${
                  bossFlash === 'player-hurt'
                    ? 'bg-rose-500/10'
                    : bossFlash === 'crit'
                      ? 'bg-amber-500/10'
                      : ''
                }`}
              >
                {/* Combatants HUD Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Developer HP Card */}
                  <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="inline-flex items-center gap-1.5 font-bold text-emerald-700 dark:text-emerald-400">
                        <Shield className="w-4 h-4" aria-hidden="true" />
                        <span>{studentName} · Developer</span>
                      </span>
                      <span className="font-mono tabular-nums font-bold text-slate-900 dark:text-white">
                        HP: {playerHp} / 100
                      </span>
                    </div>
                    <div className="h-3 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-emerald-500 to-teal-400 transition-all duration-200"
                        style={{ width: `${playerHp}%` }}
                      />
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                      Combo Streak: {combo} chars · Accuracy: {liveTextMetrics.accuracyPercent}%
                    </p>
                  </div>

                  {/* Active Boss Card */}
                  <div className="p-4 rounded-xl border border-rose-200 dark:border-rose-900/60 bg-rose-50/60 dark:bg-rose-950/30 space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="inline-flex items-center gap-1.5 font-bold text-rose-700 dark:text-rose-300">
                        <Swords className="w-4 h-4" aria-hidden="true" />
                        <span>
                          {currentBossStage.name} ({currentBossStage.title})
                        </span>
                      </span>
                      <span className="font-mono tabular-nums font-bold text-rose-700 dark:text-rose-300">
                        HP: {bossHp} / {currentBossStage.maxHp}
                      </span>
                    </div>
                    <div className="h-3 rounded-full bg-rose-200/70 dark:bg-slate-800 overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-rose-600 to-amber-500 transition-all duration-200"
                        style={{
                          width: `${Math.round((bossHp / currentBossStage.maxHp) * 100)}%`,
                        }}
                      />
                    </div>
                    <div className="space-y-1">
                      <div className="flex items-center justify-between text-[11px] font-mono tabular-nums text-slate-600 dark:text-slate-400">
                        <span>Boss Attack Charge (-{currentBossStage.attackDamage} HP)</span>
                        <span>{Math.min(100, Math.round(bossAttackProgress))}%</span>
                      </div>
                      <div className="h-1.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                        <div
                          className="h-full bg-amber-500 transition-all duration-100"
                          style={{ width: `${Math.min(100, bossAttackProgress)}%` }}
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* Battle Log Banner */}
                <div className="px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800/80 text-xs font-medium text-slate-800 dark:text-slate-200 flex items-center justify-between gap-3">
                  <span>{battleLog}</span>
                  <span className="font-mono tabular-nums text-indigo-700 dark:text-indigo-300 font-semibold shrink-0">
                    96%+ Accuracy = Critical Hit
                  </span>
                </div>

                {/* Code Spell Target */}
                <div
                  onClick={() => textInputRef.current?.focus()}
                  className="p-5 rounded-2xl bg-slate-950 border border-slate-800 font-mono text-base sm:text-lg leading-relaxed cursor-text"
                >
                  {currentBossPrompt.split('').map((ch, idx) => {
                    const isTyped = idx < bossTyped.length;
                    const isCurrent = idx === bossTyped.length;
                    const isCorrect = isTyped && bossTyped[idx] === ch;
                    const cls = isTyped
                      ? isCorrect
                        ? 'text-emerald-400'
                        : 'bg-rose-500/30 text-rose-300 underline decoration-rose-400'
                      : isCurrent
                        ? 'bg-amber-400 text-slate-950 rounded-xs px-0.5'
                        : 'text-slate-300';
                    return (
                      <span key={idx} className={cls}>
                        {ch}
                      </span>
                    );
                  })}
                </div>

                <input
                  ref={textInputRef}
                  type="text"
                  value={bossTyped}
                  onChange={(e) => handleBossInputChange(e.target.value)}
                  autoComplete="off"
                  autoCorrect="off"
                  autoCapitalize="off"
                  spellCheck={false}
                  placeholder="Type the exact code spell to unleash your attack..."
                  aria-label="Syntax Boss Rush code spell input"
                  className="w-full px-4 py-3 rounded-xl border-2 border-rose-400/70 dark:border-rose-500/60 bg-white dark:bg-slate-950 font-mono text-sm text-slate-950 dark:text-white focus:outline-none focus:border-rose-500"
                />
              </div>
            )}

            {/* GAME OVER / VICTORY SUMMARY */}
            {phase === 'GAME_OVER' && (
              <div className="p-6 sm:p-8 space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <p className="text-xs font-semibold text-indigo-700 dark:text-indigo-300">
                      {MODE_LABEL[selectedMode]} ·{' '}
                      {lastResult?.outcome === 'victory'
                        ? 'Victory'
                        : lastResult?.outcome === 'defeated'
                          ? 'Defeated'
                          : 'Run Completed'}
                    </p>
                    <h3 className="font-display text-2xl font-extrabold text-slate-950 dark:text-white">
                      {lastResult?.headline || 'Session Complete'}
                    </h3>
                    <p className="text-sm text-slate-600 dark:text-slate-300">
                      {lastResult?.subline || 'Your score has been recorded on the Campus Leaderboard.'}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => startSelectedGame()}
                      className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold whitespace-nowrap"
                    >
                      <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Play Again</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setArenaTab('leaderboard')}
                      className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-semibold whitespace-nowrap"
                    >
                      <Trophy className="w-3.5 h-3.5 text-amber-500" aria-hidden="true" />
                      <span>View Leaderboard</span>
                    </button>
                  </div>
                </div>

                {savingResult ? (
                  <p className="text-xs text-slate-500">Saving run and calculating server XP...</p>
                ) : (
                  lastResult && (
                    <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                      <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                        <p className="text-xs text-slate-500">Net WPM</p>
                        <p className="font-mono tabular-nums text-2xl font-extrabold text-indigo-700 dark:text-indigo-300 mt-1">
                          {lastResult.wpm}
                        </p>
                      </div>
                      <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                        <p className="text-xs text-slate-500">Accuracy</p>
                        <p className="font-mono tabular-nums text-2xl font-extrabold text-emerald-700 dark:text-emerald-400 mt-1">
                          {lastResult.accuracyPercent}%
                        </p>
                      </div>
                      <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                        <p className="text-xs text-slate-500">Score</p>
                        <p className="font-mono tabular-nums text-2xl font-extrabold text-slate-900 dark:text-white mt-1">
                          {lastResult.score}
                        </p>
                      </div>
                      <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                        <p className="text-xs text-slate-500">Max Streak</p>
                        <p className="font-mono tabular-nums text-2xl font-extrabold text-amber-600 dark:text-amber-400 mt-1">
                          {lastResult.maxCombo}
                        </p>
                      </div>
                      <div className="p-4 rounded-xl bg-indigo-50/80 dark:bg-indigo-950/50 border border-indigo-200 dark:border-indigo-900">
                        <p className="text-xs text-indigo-700 dark:text-indigo-300">XP Earned</p>
                        <p className="font-mono tabular-nums text-2xl font-extrabold text-indigo-700 dark:text-indigo-300 mt-1">
                          +{lastResult.xpEarned}
                        </p>
                      </div>
                    </div>
                  )
                )}
              </div>
            )}
          </section>
        </div>
      )}

      {/* CAMPUS TYPING LEADERBOARD */}
      {arenaTab === 'leaderboard' && (
        <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-x-auto">
          {loadingSummary ? (
            <div className="p-10 text-center text-sm text-slate-500">
              Loading Campus WPM Leaderboard...
            </div>
          ) : (summary?.leaderboard.length ?? 0) === 0 ? (
            <div className="p-10 text-center space-y-2">
              <Trophy className="w-8 h-8 text-amber-500 mx-auto" aria-hidden="true" />
              <p className="text-sm font-semibold text-slate-900 dark:text-white">
                Claim the #1 spot on the Campus Typing Leaderboard!
              </p>
              <p className="text-xs text-slate-500">
                Complete a Speed Sprint, Code Rain, Boss Rush, or Ghost Racer run to rank here.
              </p>
            </div>
          ) : (
            <table className="w-full text-left border-collapse text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                  <th className="py-3 px-4 font-semibold">Rank</th>
                  <th className="py-3 px-4 font-semibold">Student</th>
                  <th className="py-3 px-4 font-semibold">College</th>
                  <th className="py-3 px-4 font-semibold">Track</th>
                  <th className="py-3 px-4 font-semibold text-right">Best WPM</th>
                  <th className="py-3 px-4 font-semibold text-right">Avg Acc</th>
                  <th className="py-3 px-4 font-semibold text-right">Runs</th>
                  <th className="py-3 px-4 font-semibold text-right">Typing XP</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {summary?.leaderboard.map((row, idx) => {
                  const isMe = currentUserId !== undefined && row.userId === currentUserId;
                  return (
                    <tr
                      key={row.userId}
                      className={
                        isMe
                          ? 'bg-indigo-50/70 dark:bg-indigo-950/35 font-semibold'
                          : 'hover:bg-slate-50/70 dark:hover:bg-slate-800/40'
                      }
                    >
                      <td className="py-3 px-4 font-mono tabular-nums font-bold text-slate-700 dark:text-slate-200">
                        #{idx + 1}
                      </td>
                      <td className="py-3 px-4 text-slate-950 dark:text-white">
                        {row.displayName} {isMe ? '(You)' : ''}
                      </td>
                      <td className="py-3 px-4 text-slate-600 dark:text-slate-300">
                        {row.college}
                      </td>
                      <td className="py-3 px-4 text-slate-600 dark:text-slate-300">
                        Year {row.btechYear} · {row.branch}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums font-bold text-indigo-700 dark:text-indigo-300">
                        {row.bestWpm} WPM
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-emerald-700 dark:text-emerald-400">
                        {row.avgAccuracy}%
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-700 dark:text-slate-300">
                        {row.sessionsCount}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums font-bold text-amber-600 dark:text-amber-400">
                        {row.totalXp} XP
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </section>
      )}

      {/* PERSONAL TYPING HISTORY */}
      {arenaTab === 'history' && (
        <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-x-auto">
          {(summary?.sessions.length ?? 0) === 0 ? (
            <div className="p-10 text-center space-y-2">
              <Gauge className="w-8 h-8 text-indigo-500 mx-auto" aria-hidden="true" />
              <p className="text-sm font-semibold text-slate-900 dark:text-white">
                No typing runs recorded yet
              </p>
              <p className="text-xs text-slate-500">
                Play any mode in the Game Arena to track your WPM growth over time.
              </p>
            </div>
          ) : (
            <table className="w-full text-left border-collapse text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                  <th className="py-3 px-4 font-semibold">Game Mode</th>
                  <th className="py-3 px-4 font-semibold">Outcome</th>
                  <th className="py-3 px-4 font-semibold text-right">WPM</th>
                  <th className="py-3 px-4 font-semibold text-right">Accuracy</th>
                  <th className="py-3 px-4 font-semibold text-right">Score</th>
                  <th className="py-3 px-4 font-semibold text-right">XP</th>
                  <th className="py-3 px-4 font-semibold text-right">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {summary?.sessions.map((s) => (
                  <tr key={s.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                    <td className="py-3 px-4 font-semibold text-slate-900 dark:text-white">
                      {MODE_LABEL[s.mode] || s.mode}
                    </td>
                    <td className="py-3 px-4 capitalize text-slate-600 dark:text-slate-300">
                      {s.outcome}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums font-bold text-indigo-700 dark:text-indigo-300">
                      {s.wpm}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-emerald-700 dark:text-emerald-400">
                      {s.accuracyPercent}%
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-700 dark:text-slate-300">
                      {s.score}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums font-bold text-amber-600 dark:text-amber-400">
                      +{s.xpEarned}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-500 dark:text-slate-400">
                      {new Date(s.createdAt).toLocaleDateString('en-IN', {
                        day: '2-digit',
                        month: 'short',
                      })}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>
      )}

      <TopRatedResourcesSection featureKey="typing" onShowToast={onShowToast} />
    </div>
  );
}
