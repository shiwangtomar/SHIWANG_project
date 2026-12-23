import { Fragment, useCallback, useEffect, useRef, useState } from 'react';
import {
  Check,
  Copy,
  Globe,
  Loader2,
  Mic,
  MicOff,
  Radio,
  RotateCcw,
  Send,
  Sparkles,
  Square,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  streamAiAssistantMessage,
  type AiAssistantSource,
} from '../lib/api.ts';
import { stripSpeechMarkdown } from '../utils/careerToolsLogic.ts';

export type SiriUiActionType = 'set_dark' | 'set_light' | 'toggle_theme' | 'search';

interface ChatItem {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  streaming?: boolean;
  actionBadge?: string | null;
  sources?: AiAssistantSource[];
  isError?: boolean;
}

interface AiAssistantDrawerProps {
  onNavigateTab: (tab: string) => void;
  onUiAction?: (action: SiriUiActionType, query?: string | null) => void;
  onShowToast: (msg: string) => void;
}

interface SpeechRecognitionResultEvent {
  resultIndex?: number;
  results: ArrayLike<
    ArrayLike<{ transcript: string }> & { isFinal?: boolean }
  >;
}

interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: SpeechRecognitionResultEvent) => void) | null;
  onerror: ((event: { error?: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

type VoicePhase = 'idle' | 'listening' | 'recording' | 'thinking' | 'speaking';

const QUICK_PROMPTS = [
  'Explain Dijkstra vs BFS simply',
  'Open Coding Contests',
  'Switch to dark mode',
  'Open Student Perks',
];

const INITIAL_MESSAGE: ChatItem = {
  id: 'welcome',
  role: 'assistant',
  text: 'Hey! I am utsarang_sirii — your voice-first AI assistant inside UTSARANG. Ask anything or try "Explain dynamic programming in 30 seconds", "Open Coding Contests", or "Switch to dark mode".',
};

function renderFormattedLines(text: string) {
  const blocks = text.split(/(```[\s\S]*?```)/g);
  return blocks.map((block, bIdx) => {
    if (block.startsWith('```') && block.endsWith('```')) {
      const code = block.replace(/^```[a-zA-Z0-9_-]*\n?/, '').replace(/```$/, '').trim();
      return (
        <pre
          key={bIdx}
          className="my-2 p-3 rounded-xl bg-neutral-950 text-neutral-100 text-[11px] font-mono overflow-x-auto border border-neutral-800"
        >
          <code>{code}</code>
        </pre>
      );
    }

    const lines = block.split('\n');
    return (
      <Fragment key={bIdx}>
        {lines.map((line, lIdx) => {
          const tokens = line.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
          const renderedLine = tokens.map((tok, tIdx) => {
            if (tok.startsWith('**') && tok.endsWith('**')) {
              return (
                <strong key={tIdx} className="font-semibold text-neutral-950 dark:text-white">
                  {tok.slice(2, -2)}
                </strong>
              );
            }
            if (tok.startsWith('`') && tok.endsWith('`')) {
              return (
                <code
                  key={tIdx}
                  className="px-1.5 py-0.5 rounded bg-neutral-200/80 dark:bg-neutral-800 font-mono text-[11px]"
                >
                  {tok.slice(1, -1)}
                </code>
              );
            }
            return <Fragment key={tIdx}>{tok}</Fragment>;
          });
          return (
            <Fragment key={lIdx}>
              {renderedLine}
              {lIdx < lines.length - 1 && <br />}
            </Fragment>
          );
        })}
      </Fragment>
    );
  });
}

function selectPreferredSiriVoice(): SpeechSynthesisVoice | null {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return null;
  const voices = window.speechSynthesis.getVoices();
  if (!voices.length) return null;

  const preferredKeywords = ['Neerja', 'Rishi', 'Samantha', 'Google हिन्दी', 'Google UK English Female', 'Google US English', 'Natural', 'en-IN', 'en-US'];
  for (const kw of preferredKeywords) {
    const match = voices.find((v) => v.name.includes(kw) || v.lang.includes(kw));
    if (match) return match;
  }
  return voices.find((v) => v.lang.startsWith('en')) || voices[0];
}

export function AiAssistantDrawer({
  onNavigateTab,
  onUiAction,
  onShowToast,
}: AiAssistantDrawerProps) {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<ChatItem[]>([INITIAL_MESSAGE]);
  const [input, setInput] = useState('');
  const [mode, setMode] = useState<'siri' | 'gemini'>('siri');
  const [webGrounding, setWebGrounding] = useState(false);
  const [voiceOutputOn, setVoiceOutputOn] = useState(true);
  const [autoFollowUp, setAutoFollowUp] = useState(false);
  const [speechRate, setSpeechRate] = useState<1 | 1.15 | 1.3>(1.15);

  const [phase, setPhase] = useState<VoicePhase>('idle');
  const [interimTranscript, setInterimTranscript] = useState('');
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const [speechSupported, setSpeechSupported] = useState(false);
  const [audioClipSupported, setAudioClipSupported] = useState(false);

  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const abortControllerRef = useRef<AbortController | null>(null);
  const endRef = useRef<HTMLDivElement | null>(null);
  const autoFollowUpRef = useRef(autoFollowUp);
  const openRef = useRef(open);
  const startSpeechListeningRef = useRef<() => void>(() => {});

  useEffect(() => {
    autoFollowUpRef.current = autoFollowUp;
  }, [autoFollowUp]);

  useEffect(() => {
    openRef.current = open;
  }, [open]);

  useEffect(() => {
    const w = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    };
    setSpeechSupported(Boolean(w.SpeechRecognition || w.webkitSpeechRecognition));
    setAudioClipSupported(
      typeof navigator !== 'undefined' &&
        Boolean(navigator.mediaDevices?.getUserMedia) &&
        typeof MediaRecorder !== 'undefined'
    );

    const handleHotkey = (e: KeyboardEvent) => {
      if (e.altKey && e.key.toLowerCase() === 'a') {
        e.preventDefault();
        setOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleHotkey);

    return () => {
      window.removeEventListener('keydown', handleHotkey);
      try {
        recognitionRef.current?.stop();
      } catch {
        // ignore
      }
      try {
        mediaRecorderRef.current?.stop();
      } catch {
        // ignore
      }
      abortControllerRef.current?.abort();
      try {
        if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
          window.speechSynthesis.cancel();
        }
      } catch {
        // ignore
      }
    };
  }, []);

  useEffect(() => {
    if (open) {
      endRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, open, interimTranscript]);

  useEffect(() => {
    if (phase !== 'recording') {
      setRecordingSeconds(0);
      return;
    }
    const timer = window.setInterval(() => {
      setRecordingSeconds((s) => s + 1);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [phase]);

  const stopSpeaking = useCallback(() => {
    try {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    } catch {
      // ignore
    }
    setPhase((prev) => (prev === 'speaking' ? 'idle' : prev));
  }, []);

  const speakText = useCallback(
    (text: string, allowAutoFollowUp = false) => {
      if (!voiceOutputOn || typeof window === 'undefined' || !('speechSynthesis' in window)) {
        return;
      }
      const clean = stripSpeechMarkdown(text);
      if (!clean) return;

      try {
        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(clean.slice(0, 750));
        const chosenVoice = selectPreferredSiriVoice();
        if (chosenVoice) {
          utterance.voice = chosenVoice;
          utterance.lang = chosenVoice.lang;
        } else {
          utterance.lang = 'en-IN';
        }
        utterance.rate = speechRate;
        utterance.pitch = 1.02;

        setPhase('speaking');
        utterance.onend = () => {
          setPhase('idle');
          if (allowAutoFollowUp && autoFollowUpRef.current && openRef.current) {
            window.setTimeout(() => {
              startSpeechListeningRef.current();
            }, 280);
          }
        };
        utterance.onerror = () => {
          setPhase('idle');
        };
        window.speechSynthesis.speak(utterance);
      } catch {
        setPhase('idle');
      }
    },
    [speechRate, voiceOutputOn]
  );

  const sendMessageToAssistant = useCallback(
    async (opts: {
      rawText: string;
      audioBase64?: string;
      audioMimeType?: string;
      userLabel?: string;
    }) => {
      const trimmed = opts.rawText.trim();
      if ((!trimmed && !opts.audioBase64) || phase === 'thinking') return;

      stopSpeaking();
      const userId = `u-${Date.now()}`;
      const assistantId = `a-${Date.now() + 1}`;

      const displayUserText = opts.userLabel || trimmed || 'Voice clip sent';
      const historyPayload = messages
        .filter((m) => !m.isError && m.id !== 'welcome')
        .slice(-8)
        .map((m) => ({ role: m.role, text: m.text }));

      setMessages((prev) => [
        ...prev,
        { id: userId, role: 'user', text: displayUserText },
        { id: assistantId, role: 'assistant', text: '', streaming: true },
      ]);
      setInput('');
      setInterimTranscript('');
      setPhase('thinking');

      const controller = new AbortController();
      abortControllerRef.current = controller;

      try {
        const result = await streamAiAssistantMessage(
          {
            message: trimmed,
            history: historyPayload,
            mode,
            webGrounding,
            audioBase64: opts.audioBase64,
            audioMimeType: opts.audioMimeType,
          },
          {
            signal: controller.signal,
            onDelta: (chunk) => {
              setMessages((prev) =>
                prev.map((m) =>
                  m.id === assistantId ? { ...m, text: m.text + chunk } : m
                )
              );
            },
          }
        );

        let actionBadge: string | null = null;
        if (result.uiAction === 'set_dark') actionBadge = 'Switched to Dark Mode';
        else if (result.uiAction === 'set_light') actionBadge = 'Switched to Light Mode';
        else if (result.uiAction === 'toggle_theme') actionBadge = 'Toggled Theme';
        else if (result.uiAction === 'search' && result.actionQuery) {
          actionBadge = `Searched "${result.actionQuery}"`;
        } else if (result.navigateTab) {
          actionBadge = `Opened ${result.navigationLabel || result.navigateTab}`;
        }

        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantId
              ? {
                  ...m,
                  text: result.reply,
                  streaming: false,
                  actionBadge,
                  sources: result.sources,
                }
              : m
          )
        );

        setPhase('idle');

        if (result.uiAction && onUiAction) {
          onUiAction(result.uiAction, result.actionQuery);
        }
        if (result.navigateTab) {
          onNavigateTab(result.navigateTab);
          onShowToast(actionBadge || `Opened ${result.navigateTab}.`);
        } else if (actionBadge) {
          onShowToast(actionBadge);
        }

        speakText(result.reply, true);
      } catch (err) {
        if ((err as { name?: string }).name === 'AbortError') {
          setMessages((prev) =>
            prev.map((m) =>
              m.id === assistantId
                ? {
                    ...m,
                    text: m.text || 'Response stopped.',
                    streaming: false,
                  }
                : m
            )
          );
          setPhase('idle');
          return;
        }
        const msg =
          err instanceof Error
            ? err.message
            : 'Unable to reach Gemini Assistant right now.';
        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantId
              ? { ...m, text: msg, streaming: false, isError: true }
              : m
          )
        );
        setPhase('idle');
      } finally {
        abortControllerRef.current = null;
      }
    },
    [messages, mode, onNavigateTab, onShowToast, onUiAction, phase, speakText, stopSpeaking, webGrounding]
  );

  const startSpeechListening = useCallback(() => {
    if (phase === 'listening') {
      recognitionRef.current?.stop();
      setPhase('idle');
      setInterimTranscript('');
      return;
    }

    stopSpeaking();

    const w = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    };
    const SpeechRec = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!SpeechRec) {
      onShowToast('Live dictation is unavailable here — use Voice Clip Record or type below.');
      return;
    }

    try {
      const recognition = new SpeechRec();
      recognition.lang = 'en-IN';
      recognition.continuous = false;
      recognition.interimResults = true;

      let finalCaptured = '';

      recognition.onresult = (event) => {
        let interim = '';
        for (let i = event.resultIndex ?? 0; i < event.results.length; i++) {
          const seg = event.results[i];
          const text = seg?.[0]?.transcript || '';
          if (seg?.isFinal) {
            finalCaptured += text + ' ';
          } else {
            interim += text;
          }
        }
        setInterimTranscript((finalCaptured + interim).trim());

        if (finalCaptured.trim()) {
          const readyPrompt = finalCaptured.trim();
          finalCaptured = '';
          try {
            recognition.stop();
          } catch {
            // ignore
          }
          setPhase('idle');
          setInterimTranscript('');
          void sendMessageToAssistant({ rawText: readyPrompt });
        }
      };

      recognition.onerror = (evt) => {
        setPhase('idle');
        setInterimTranscript('');
        if (evt.error !== 'no-speech' && evt.error !== 'aborted') {
          onShowToast('Microphone unavailable — try Voice Clip Record or type your question.');
        }
      };

      recognition.onend = () => {
        setPhase((prev) => (prev === 'listening' ? 'idle' : prev));
      };

      recognitionRef.current = recognition;
      setInterimTranscript('');
      setPhase('listening');
      recognition.start();
    } catch {
      setPhase('idle');
      onShowToast('Voice dictation could not start. Type or use Voice Clip Record.');
    }
  }, [onShowToast, phase, sendMessageToAssistant, stopSpeaking]);

  useEffect(() => {
    startSpeechListeningRef.current = startSpeechListening;
  }, [startSpeechListening]);

  const toggleVoiceClipRecording = async () => {
    if (phase === 'recording') {
      mediaRecorderRef.current?.stop();
      return;
    }
    if (!audioClipSupported) {
      onShowToast('Microphone recording is not supported in this browser.');
      return;
    }

    stopSpeaking();
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mimeType = MediaRecorder.isTypeSupported('audio/webm')
        ? 'audio/webm'
        : 'audio/mp4';
      const recorder = new MediaRecorder(stream, { mimeType });
      audioChunksRef.current = [];

      recorder.ondataavailable = (evt) => {
        if (evt.data.size > 0) {
          audioChunksRef.current.push(evt.data);
        }
      };

      recorder.onstop = () => {
        for (const track of stream.getTracks()) track.stop();
        const blob = new Blob(audioChunksRef.current, { type: mimeType });
        setPhase('idle');

        if (blob.size < 400) {
          onShowToast('Voice clip was too short.');
          return;
        }

        const reader = new FileReader();
        reader.onloadend = () => {
          const dataUrl = typeof reader.result === 'string' ? reader.result : '';
          const base64 = dataUrl.split(',')[1] || '';
          if (base64) {
            void sendMessageToAssistant({
              rawText: '',
              audioBase64: base64,
              audioMimeType: mimeType,
              userLabel: `Voice message (${recordingSeconds || 1}s)`,
            });
          }
        };
        reader.readAsDataURL(blob);
      };

      mediaRecorderRef.current = recorder;
      setPhase('recording');
      recorder.start();
    } catch {
      setPhase('idle');
      onShowToast('Please allow microphone access to record a voice clip.');
    }
  };

  const handleCopyMessage = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      window.setTimeout(() => {
        setCopiedId((cur) => (cur === id ? null : cur));
      }, 1800);
    } catch {
      onShowToast('Could not copy message.');
    }
  };

  const orbStatusLabel =
    phase === 'listening'
      ? 'Listening live…'
      : phase === 'recording'
        ? `Recording voice clip · ${recordingSeconds}s`
        : phase === 'thinking'
          ? mode === 'siri'
            ? 'utsarang_sirii thinking…'
            : 'utsarang_sirii generating…'
          : phase === 'speaking'
            ? 'Speaking reply aloud…'
            : `${mode === 'siri' ? 'Voice Mode' : 'Deep Mode'} · Ready`;

  return (
    <>
      {/* Compact Floating Assistant Trigger */}
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Open utsarang_sirii Voice AI Assistant"
        title="Ask utsarang_sirii (Alt + A)"
        className="fixed bottom-5 right-5 z-40 inline-flex items-center gap-2.5 px-4 py-2.5 rounded-xl bg-neutral-950 hover:bg-neutral-800 text-white dark:bg-white dark:text-neutral-950 dark:hover:bg-neutral-200 text-xs sm:text-sm font-semibold shadow-lg border border-neutral-800 dark:border-neutral-200 transition-transform hover:-translate-y-0.5"
      >
        <Sparkles className="w-4 h-4 shrink-0" aria-hidden="true" />
        <span className="whitespace-nowrap font-mono">utsarang_sirii</span>
      </button>

      {/* utsarang_sirii Conversational Drawer */}
      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="utsarang_sirii Voice AI Assistant"
          className="fixed inset-0 z-50 flex justify-end bg-black/45 backdrop-blur-[2px]"
        >
          <div className="w-full max-w-md h-full bg-white dark:bg-[#0e0e10] border-l border-neutral-200 dark:border-neutral-800 shadow-2xl flex flex-col">
            {/* Top Bar */}
            <div className="px-4 py-3.5 bg-neutral-50 dark:bg-[#111113] border-b border-neutral-200 dark:border-neutral-800 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="relative w-9 h-9 rounded-full bg-neutral-950 dark:bg-white text-white dark:text-neutral-950 flex items-center justify-center shrink-0">
                  {phase !== 'idle' && (
                    <span
                      aria-hidden="true"
                      className="absolute inset-0 rounded-full border-2 border-sky-500/70 animate-ping"
                    />
                  )}
                  <Sparkles className="w-4 h-4 relative" aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <h2 className="font-mono text-sm font-bold text-neutral-950 dark:text-white truncate">
                    utsarang_sirii
                  </h2>
                  <p className="text-[11px] font-mono text-neutral-500 dark:text-neutral-400 truncate">
                    {orbStatusLabel}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    stopSpeaking();
                    setMessages([INITIAL_MESSAGE]);
                  }}
                  aria-label="Clear conversation"
                  title="Reset chat"
                  className="p-2 rounded-lg text-neutral-600 dark:text-neutral-300 hover:bg-neutral-200/70 dark:hover:bg-neutral-800"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const next = !voiceOutputOn;
                    setVoiceOutputOn(next);
                    if (!next) stopSpeaking();
                  }}
                  aria-label={voiceOutputOn ? 'Mute spoken replies' : 'Enable spoken replies'}
                  title={voiceOutputOn ? 'Voice replies on' : 'Voice replies muted'}
                  className="p-2 rounded-lg text-neutral-600 dark:text-neutral-300 hover:bg-neutral-200/70 dark:hover:bg-neutral-800"
                >
                  {voiceOutputOn ? (
                    <Volume2 className="w-4 h-4 text-neutral-950 dark:text-white" />
                  ) : (
                    <VolumeX className="w-4 h-4 text-neutral-400" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    recognitionRef.current?.stop();
                    stopSpeaking();
                    abortControllerRef.current?.abort();
                    setPhase('idle');
                    setOpen(false);
                  }}
                  aria-label="Close AI assistant"
                  className="p-2 rounded-lg text-neutral-600 dark:text-neutral-300 hover:bg-neutral-200/70 dark:hover:bg-neutral-800"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Siri / Gemini Mode & Voice Tuning Strip */}
            <div className="px-4 py-2.5 border-b border-neutral-200/80 dark:border-neutral-800 bg-white dark:bg-[#0e0e10] flex items-center justify-between gap-2 flex-wrap">
              <div
                role="group"
                aria-label="Assistant Personality Mode"
                className="inline-flex rounded-lg bg-neutral-100 dark:bg-neutral-900 p-0.5 border border-neutral-200 dark:border-neutral-800"
              >
                <button
                  type="button"
                  onClick={() => setMode('siri')}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors whitespace-nowrap ${
                    mode === 'siri'
                      ? 'bg-neutral-950 text-white dark:bg-white dark:text-neutral-950'
                      : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-950 dark:hover:text-white'
                  }`}
                >
                  Voice Concise
                </button>
                <button
                  type="button"
                  onClick={() => setMode('gemini')}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors whitespace-nowrap ${
                    mode === 'gemini'
                      ? 'bg-neutral-950 text-white dark:bg-white dark:text-neutral-950'
                      : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-950 dark:hover:text-white'
                  }`}
                >
                  Deep Answer
                </button>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setWebGrounding((w) => !w)}
                  aria-pressed={webGrounding}
                  title="Ground replies in live Google Search results"
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border text-[11px] font-medium transition-colors whitespace-nowrap ${
                    webGrounding
                      ? 'bg-neutral-950 text-white border-neutral-950 dark:bg-white dark:text-neutral-950 dark:border-white'
                      : 'bg-neutral-50 dark:bg-neutral-900 border-neutral-200 dark:border-neutral-800 text-neutral-600 dark:text-neutral-300'
                  }`}
                >
                  <Globe className="w-3 h-3" aria-hidden="true" />
                  <span>Live Web</span>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    setSpeechRate((r) => (r === 1 ? 1.15 : r === 1.15 ? 1.3 : 1))
                  }
                  title="Cycle utsarang_sirii voice playback speed"
                  className="px-2 py-1 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-900 text-[11px] font-mono text-neutral-700 dark:text-neutral-300 whitespace-nowrap"
                >
                  {speechRate}x
                </button>

                {speechSupported && (
                  <button
                    type="button"
                    onClick={() => setAutoFollowUp((v) => !v)}
                    aria-pressed={autoFollowUp}
                    title="Auto-listen for follow-up after speaking"
                    className={`px-2 py-1 rounded-lg border text-[11px] font-medium transition-colors whitespace-nowrap ${
                      autoFollowUp
                        ? 'bg-neutral-950 text-white border-neutral-950 dark:bg-white dark:text-neutral-950 dark:border-white'
                        : 'bg-neutral-50 dark:bg-neutral-900 border-neutral-200 dark:border-neutral-800 text-neutral-600 dark:text-neutral-300'
                    }`}
                  >
                    Auto-Mic
                  </button>
                )}
              </div>
            </div>

            {/* Siri / Gemini Orb Voice Stage */}
            <div className="px-4 py-3 bg-neutral-50/70 dark:bg-[#121215] border-b border-neutral-200/80 dark:border-neutral-800 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div
                  className={`relative w-12 h-12 rounded-full flex items-center justify-center shrink-0 border transition-transform ${
                    phase === 'listening'
                      ? 'bg-neutral-950 dark:bg-white text-white dark:text-neutral-950 border-sky-500 scale-105'
                      : phase === 'recording'
                        ? 'bg-red-600 text-white border-red-500 scale-105'
                        : phase === 'thinking'
                          ? 'bg-neutral-900 dark:bg-neutral-100 text-white dark:text-neutral-950 border-indigo-500'
                          : phase === 'speaking'
                            ? 'bg-neutral-950 dark:bg-white text-white dark:text-neutral-950 border-emerald-500'
                            : 'bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 border-neutral-300 dark:border-neutral-700'
                  }`}
                >
                  {phase === 'thinking' ? (
                    <Loader2 className="w-5 h-5 animate-spin" aria-hidden="true" />
                  ) : phase === 'speaking' ? (
                    <Radio className="w-5 h-5 animate-pulse" aria-hidden="true" />
                  ) : (
                    <Mic className="w-5 h-5" aria-hidden="true" />
                  )}
                </div>

                <div className="min-w-0">
                  <p className="text-xs font-semibold text-neutral-950 dark:text-white truncate">
                    {phase === 'listening'
                      ? interimTranscript || 'Speak now — listening live…'
                      : phase === 'recording'
                        ? 'Recording audio for utsarang_sirii… tap Stop'
                        : phase === 'speaking'
                          ? 'Reading response aloud…'
                          : 'Tap Speak or ask utsarang_sirii'}
                  </p>
                  <p className="text-[11px] text-neutral-500 dark:text-neutral-400 truncate">
                    {phase === 'idle'
                      ? 'Supports voice dictation, audio clips & workspace commands'
                      : 'Press Stop anytime to interrupt'}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                {phase === 'speaking' ? (
                  <button
                    type="button"
                    onClick={stopSpeaking}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-neutral-950 dark:bg-white text-white dark:text-neutral-950 text-xs font-semibold whitespace-nowrap"
                  >
                    <Square className="w-3 h-3 fill-current" aria-hidden="true" />
                    <span>Stop Voice</span>
                  </button>
                ) : phase === 'thinking' ? (
                  <button
                    type="button"
                    onClick={() => abortControllerRef.current?.abort()}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-neutral-300 dark:border-neutral-700 text-xs font-semibold text-neutral-700 dark:text-neutral-200 whitespace-nowrap"
                  >
                    <Square className="w-3 h-3 fill-current" aria-hidden="true" />
                    <span>Stop</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={
                      speechSupported ? startSpeechListening : () => void toggleVoiceClipRecording()
                    }
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                      phase === 'listening' || phase === 'recording'
                        ? 'bg-red-600 hover:bg-red-700 text-white'
                        : 'bg-neutral-950 hover:bg-neutral-800 dark:bg-white dark:text-neutral-950 dark:hover:bg-neutral-200 text-white'
                    }`}
                  >
                    {phase === 'listening' || phase === 'recording' ? (
                      <>
                        <MicOff className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Done</span>
                      </>
                    ) : (
                      <>
                        <Mic className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Speak</span>
                      </>
                    )}
                  </button>
                )}
              </div>
            </div>

            {/* Quick Voice & Question Chips */}
            <div className="px-4 py-2 border-b border-neutral-100 dark:border-neutral-800 bg-neutral-50/50 dark:bg-neutral-950/60 flex flex-wrap items-center gap-1.5">
              {QUICK_PROMPTS.map((cmd) => (
                <button
                  key={cmd}
                  type="button"
                  onClick={() => void sendMessageToAssistant({ rawText: cmd })}
                  className="px-2.5 py-1 rounded-lg bg-white dark:bg-[#111113] border border-neutral-200 dark:border-neutral-800 hover:border-neutral-400 dark:hover:border-neutral-600 text-[11px] font-medium text-neutral-700 dark:text-neutral-300 transition-colors whitespace-nowrap"
                >
                  {cmd}
                </button>
              ))}
            </div>

            {/* Conversation Feed */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {messages.map((m) => (
                <div
                  key={m.id}
                  className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[88%] rounded-2xl px-4 py-3 text-xs sm:text-sm leading-relaxed ${
                      m.role === 'user'
                        ? 'bg-neutral-950 text-white dark:bg-white dark:text-neutral-950'
                        : m.isError
                          ? 'bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-300 border border-red-200 dark:border-red-900'
                          : 'bg-neutral-100 dark:bg-neutral-900 text-neutral-800 dark:text-neutral-100 border border-neutral-200/80 dark:border-neutral-800'
                    }`}
                  >
                    <div className="break-words">
                      {m.role === 'assistant' ? renderFormattedLines(m.text) : m.text}
                      {m.streaming && (
                        <span className="inline-block w-1.5 h-3.5 ml-1 bg-neutral-500 dark:bg-neutral-400 align-middle animate-pulse" />
                      )}
                    </div>

                    {m.actionBadge && (
                      <div className="mt-2 pt-2 border-t border-neutral-200 dark:border-neutral-700 text-[11px] font-semibold text-neutral-700 dark:text-neutral-300 flex items-center gap-1.5">
                        <Sparkles className="w-3 h-3 shrink-0" aria-hidden="true" />
                        <span>{m.actionBadge}</span>
                      </div>
                    )}

                    {m.sources && m.sources.length > 0 && (
                      <div className="mt-2.5 pt-2 border-t border-neutral-200 dark:border-neutral-700 flex flex-wrap gap-1.5">
                        {m.sources.map((src) => (
                          <a
                            key={src.url}
                            href={src.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-white dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 text-[10px] font-medium text-neutral-700 dark:text-neutral-300 hover:underline max-w-full truncate"
                          >
                            <Globe className="w-2.5 h-2.5 shrink-0" aria-hidden="true" />
                            <span className="truncate">{src.title || src.url}</span>
                          </a>
                        ))}
                      </div>
                    )}

                    {m.role === 'assistant' && !m.streaming && m.text && (
                      <div className="mt-2 pt-1.5 border-t border-neutral-200/60 dark:border-neutral-800 flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => speakText(m.text, false)}
                          className="inline-flex items-center gap-1 text-[10px] font-medium text-neutral-500 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-white"
                        >
                          <Volume2 className="w-3 h-3" aria-hidden="true" />
                          <span>Listen</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleCopyMessage(m.id, m.text)}
                          className="inline-flex items-center gap-1 text-[10px] font-medium text-neutral-500 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-white"
                        >
                          {copiedId === m.id ? (
                            <>
                              <Check className="w-3 h-3" aria-hidden="true" />
                              <span>Copied</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3 h-3" aria-hidden="true" />
                              <span>Copy</span>
                            </>
                          )}
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              ))}
              <div ref={endRef} />
            </div>

            {/* Composer Bar */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void sendMessageToAssistant({ rawText: input });
              }}
              className="p-3.5 border-t border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0e0e10] space-y-2"
            >
              <div className="flex items-center gap-2">
                {audioClipSupported && (
                  <button
                    type="button"
                    onClick={() => void toggleVoiceClipRecording()}
                    aria-label={
                      phase === 'recording'
                        ? 'Stop recording voice clip'
                        : 'Record voice clip for utsarang_sirii'
                    }
                    title={
                      phase === 'recording'
                        ? 'Tap to stop and send voice clip'
                        : 'Record direct audio clip for utsarang_sirii'
                    }
                    className={`p-2.5 rounded-lg border transition-colors shrink-0 ${
                      phase === 'recording'
                        ? 'bg-red-600 border-red-600 text-white'
                        : 'bg-neutral-100 hover:bg-neutral-200 dark:bg-neutral-900 border-neutral-200 dark:border-neutral-700 text-neutral-800 dark:text-neutral-200'
                    }`}
                  >
                    {phase === 'recording' ? (
                      <Square className="w-4 h-4 fill-current" />
                    ) : (
                      <Mic className="w-4 h-4" />
                    )}
                  </button>
                )}

                <input
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder='Ask utsarang_sirii anything or say "Open Resume Analyzer"...'
                  maxLength={1600}
                  className="flex-1 px-3.5 py-2.5 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-950 text-xs sm:text-sm text-neutral-900 dark:text-neutral-100 focus:outline-none focus:ring-2 focus:ring-neutral-900 dark:focus:ring-neutral-200"
                />

                <button
                  type="submit"
                  disabled={phase === 'thinking' || !input.trim()}
                  aria-label="Send message to AI assistant"
                  className="p-2.5 rounded-lg bg-neutral-950 hover:bg-neutral-800 dark:bg-white dark:text-neutral-950 dark:hover:bg-neutral-200 disabled:opacity-50 text-white shrink-0 transition-colors"
                >
                  <Send className="w-4 h-4" />
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
