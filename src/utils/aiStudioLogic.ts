export type LlmProviderId = 'gemini' | 'openai' | 'anthropic' | 'groq';
export type StudioBuildCategory = 'auto' | 'game' | 'website' | 'tool';

export interface LlmModelSpec {
  id: string;
  upstreamModelId?: string;
  fallbackModelIds?: readonly string[];
  label: string;
  provider: LlmProviderId;
  providerName: string;
  tagline: string;
  chatTokenCost: number;
  appTokenCost: number;
  contextLimitTokens: number;
  maxOutputTokens: number;
  buildMaxOutputTokens: number;
  supportsWebGrounding: boolean;
}

export interface ProviderConsoleLink {
  provider: Exclude<LlmProviderId, 'gemini'>;
  name: string;
  envVarName: string;
  keysUrl: string;
  modelsSummary: string;
}

export const SIGNUP_BONUS_UTSARANG_TOKENS = 1_000_000;
export const AI_STUDIO_BUILD_TOKEN_BOOST = 10_000;
// Native full-capacity limits (no artificial ask/build token paywall or low cutoff)
export const AI_STUDIO_OUTPUT_TOKEN_LIMIT = 65_536;
export const AI_STUDIO_BUILD_OUTPUT_TOKEN_LIMIT = 65_536;
export const GEMINI_CONTEXT_TOKEN_LIMIT = 1_000_000;
export const UNLIMITED_STUDIO_TOKENS = true;
export const SIGNUP_BONUS_NOTIFICATION_TITLE = '1,000,000 Tokens Signup Bonus Credited!';

export function normalizeTokenDisplayBalance(tokens?: number | null): number {
  if (typeof tokens !== 'number' || !Number.isFinite(tokens) || tokens < 0) {
    return SIGNUP_BONUS_UTSARANG_TOKENS;
  }
  // Normalize legacy temporary boost balance to clean 1,000,000 display
  if (tokens === 1_026_000) {
    return SIGNUP_BONUS_UTSARANG_TOKENS;
  }
  return Math.round(tokens);
}

export function calculateStudioTokensSpent(params: {
  action: 'chat' | 'app';
  inputChars: number;
  outputChars: number;
}): number {
  const safeInput = Math.max(0, Math.floor(Number(params.inputChars) || 0));
  const safeOutput = Math.max(0, Math.floor(Number(params.outputChars) || 0));
  const estimatedRaw = Math.ceil((safeInput + safeOutput) / 4);
  if (params.action === 'app') {
    return Math.min(25_000, Math.max(450, estimatedRaw));
  }
  return Math.min(12_000, Math.max(120, estimatedRaw));
}

export function shouldShowSignupBonusModal(params: {
  isNewAccount?: boolean;
  notifications?: Array<{ title: string; isRead: boolean; createdAt: string }>;
  alreadySeen: boolean;
  nowMs?: number;
}): boolean {
  if (params.alreadySeen) return false;
  if (params.isNewAccount) return true;
  const now = params.nowMs ?? Date.now();
  const list = params.notifications ?? [];
  return list.some((n) => {
    if (n.isRead || n.title !== SIGNUP_BONUS_NOTIFICATION_TITLE) return false;
    const ts = new Date(n.createdAt).getTime();
    return Number.isFinite(ts) && now - ts <= 5 * 60 * 1000;
  });
}

export const PROVIDER_KEY_CONSOLES: readonly ProviderConsoleLink[] = [
  {
    provider: 'anthropic',
    name: 'Anthropic Claude',
    envVarName: 'ANTHROPIC_API_KEY',
    keysUrl: 'https://console.anthropic.com/settings/keys',
    modelsSummary: 'Claude 3.5 Haiku & Claude 3.7 Sonnet',
  },
  {
    provider: 'openai',
    name: 'UTSARANG · OpenAI',
    envVarName: 'OPENAI_API_KEY',
    keysUrl: 'https://platform.openai.com/api-keys',
    modelsSummary: 'UTSARANG Model, GPT-6.3 Astra, GPT-6.2 Sol, GPT-5.5, GPT-5.4, o3 & GPT-4o',
  },
  {
    provider: 'groq',
    name: 'Groq Cloud',
    envVarName: 'GROQ_API_KEY',
    keysUrl: 'https://console.groq.com/keys',
    modelsSummary: 'Llama 3.3 70B & DeepSeek R1 Distill',
  },
] as const;

export const UTSARANG_LLM_MODELS: readonly LlmModelSpec[] = [
  {
    id: 'gemini-4-hydrogen',
    label: 'Gemini 4 Hydrogen',
    provider: 'gemini',
    providerName: 'Google Gemini',
    tagline: '1M context multimodal reasoning & live web search',
    chatTokenCost: 0,
    appTokenCost: 0,
    contextLimitTokens: 1_000_000,
    maxOutputTokens: 65_536,
    buildMaxOutputTokens: 65_536,
    supportsWebGrounding: true,
  },
  {
    id: 'gemini-3.5-flash-lite',
    label: 'Gemini 3.5 Flash Lite',
    provider: 'gemini',
    providerName: 'Google Gemini',
    tagline: 'Ultra-low latency 1M context & unlimited native output',
    chatTokenCost: 0,
    appTokenCost: 0,
    contextLimitTokens: 1_000_000,
    maxOutputTokens: 65_536,
    buildMaxOutputTokens: 65_536,
    supportsWebGrounding: true,
  },
  {
    id: 'utsarang-model',
    upstreamModelId: 'gpt-6.3-astra',
    fallbackModelIds: ['gpt-5.4', 'gpt-4o', 'gpt-6-luna'],
    label: 'UTSARANG Model',
    provider: 'openai',
    providerName: 'UTSARANG · OpenAI',
    tagline: 'Flagship UTSARANG engine powered by OpenAI (auto-uses active ChatGPT)',
    chatTokenCost: 0,
    appTokenCost: 0,
    contextLimitTokens: 1_000_000,
    maxOutputTokens: 32_768,
    buildMaxOutputTokens: 32_768,
    supportsWebGrounding: false,
  },
  {
    id: 'gpt-6.3-astra',
    label: 'GPT-6.3 Astra',
    provider: 'openai',
    providerName: 'OpenAI · Flagship',
    tagline: 'Newest OpenAI flagship for complex reasoning, system design & coding',
    chatTokenCost: 0,
    appTokenCost: 0,
    contextLimitTokens: 1_000_000,
    maxOutputTokens: 32_768,
    buildMaxOutputTokens: 32_768,
    supportsWebGrounding: false,
  },
  {
    id: 'gpt-6.2-sol',
    label: 'GPT-6.2 Sol',
    provider: 'openai',
    providerName: 'OpenAI · Flagship',
    tagline: 'Balanced GPT-6 intelligence for fast coding, study help & agent workflows',
    chatTokenCost: 0,
    appTokenCost: 0,
    contextLimitTokens: 1_000_000,
    maxOutputTokens: 32_768,
    buildMaxOutputTokens: 32_768,
    supportsWebGrounding: false,
  },
  {
    id: 'gpt-6-luna',
    label: 'GPT-6 Luna',
    provider: 'openai',
    providerName: 'OpenAI',
    tagline: 'High-speed, cost-efficient GPT-6 generation for rapid chat & builds',
    chatTokenCost: 0,
    appTokenCost: 0,
    contextLimitTokens: 400_000,
    maxOutputTokens: 16_384,
    buildMaxOutputTokens: 16_384,
    supportsWebGrounding: false,
  },
  {
    id: 'gpt-5.5',
    label: 'GPT-5.5',
    provider: 'openai',
    providerName: 'OpenAI',
    tagline: '1M+ context GPT-5.5 synthesis for multi-file code & deep docs',
    chatTokenCost: 0,
    appTokenCost: 0,
    contextLimitTokens: 1_050_000,
    maxOutputTokens: 32_768,
    buildMaxOutputTokens: 32_768,
    supportsWebGrounding: false,
  },
  {
    id: 'gpt-5.4',
    label: 'GPT-5.4',
    provider: 'openai',
    providerName: 'OpenAI',
    tagline: 'Precision GPT-5.4 reasoning, technical writing & web engineering',
    chatTokenCost: 0,
    appTokenCost: 0,
    contextLimitTokens: 400_000,
    maxOutputTokens: 32_768,
    buildMaxOutputTokens: 32_768,
    supportsWebGrounding: false,
  },
  {
    id: 'gpt-5.4-mini',
    label: 'GPT-5.4 Mini',
    provider: 'openai',
    providerName: 'OpenAI',
    tagline: 'Lightweight GPT-5.4 variant for snappy Q&A and iterations',
    chatTokenCost: 0,
    appTokenCost: 0,
    contextLimitTokens: 400_000,
    maxOutputTokens: 16_384,
    buildMaxOutputTokens: 16_384,
    supportsWebGrounding: false,
  },
  {
    id: 'gpt-5.3-codex',
    label: 'GPT-5.3 Codex',
    provider: 'openai',
    providerName: 'OpenAI · Codex',
    tagline: 'Code-specialized GPT-5 model for debugging, DSA & full-stack apps',
    chatTokenCost: 0,
    appTokenCost: 0,
    contextLimitTokens: 400_000,
    maxOutputTokens: 32_768,
    buildMaxOutputTokens: 32_768,
    supportsWebGrounding: false,
  },
  {
    id: 'gpt-6.1-terra',
    label: 'GPT-6.1 Terra',
    provider: 'openai',
    providerName: 'OpenAI · Reasoning',
    tagline: 'Efficient GPT-6 model optimized for reasoning, coding & visual workflows',
    chatTokenCost: 0,
    appTokenCost: 0,
    contextLimitTokens: 400_000,
    maxOutputTokens: 32_768,
    buildMaxOutputTokens: 32_768,
    supportsWebGrounding: false,
  },
  {
    id: 'gpt-4.1',
    label: 'GPT-4.1',
    provider: 'openai',
    providerName: 'OpenAI',
    tagline: '1M context long-document coder & instruction follower',
    chatTokenCost: 0,
    appTokenCost: 0,
    contextLimitTokens: 1_000_000,
    maxOutputTokens: 32_768,
    buildMaxOutputTokens: 32_768,
    supportsWebGrounding: false,
  },
  {
    id: 'gpt-4o-mini',
    label: 'GPT-4o Mini',
    provider: 'openai',
    providerName: 'OpenAI',
    tagline: 'Fast all-purpose coding & general reasoning',
    chatTokenCost: 0,
    appTokenCost: 0,
    contextLimitTokens: 128_000,
    maxOutputTokens: 16_384,
    buildMaxOutputTokens: 16_384,
    supportsWebGrounding: false,
  },
  {
    id: 'gpt-4o',
    label: 'GPT-4o',
    provider: 'openai',
    providerName: 'OpenAI',
    tagline: 'Classic multimodal OpenAI omni model',
    chatTokenCost: 0,
    appTokenCost: 0,
    contextLimitTokens: 128_000,
    maxOutputTokens: 16_384,
    buildMaxOutputTokens: 16_384,
    supportsWebGrounding: false,
  },
  {
    id: 'claude-3-5-haiku-latest',
    label: 'Claude 3.5 Haiku',
    provider: 'anthropic',
    providerName: 'Anthropic',
    tagline: 'Crisp writing, structured code & UI design',
    chatTokenCost: 0,
    appTokenCost: 0,
    contextLimitTokens: 200_000,
    maxOutputTokens: 8_192,
    buildMaxOutputTokens: 8_192,
    supportsWebGrounding: false,
  },
  {
    id: 'claude-3-7-sonnet-latest',
    label: 'Claude 3.7 Sonnet',
    provider: 'anthropic',
    providerName: 'Anthropic',
    tagline: 'Deep code synthesis & multi-component web apps',
    chatTokenCost: 0,
    appTokenCost: 0,
    contextLimitTokens: 200_000,
    maxOutputTokens: 64_000,
    buildMaxOutputTokens: 64_000,
    supportsWebGrounding: false,
  },
  {
    id: 'llama-3.3-70b-versatile',
    label: 'Llama 3.3 70B',
    provider: 'groq',
    providerName: 'Groq Cloud',
    tagline: 'High-speed open-weights inference',
    chatTokenCost: 0,
    appTokenCost: 0,
    contextLimitTokens: 128_000,
    maxOutputTokens: 32_768,
    buildMaxOutputTokens: 32_768,
    supportsWebGrounding: false,
  },
  {
    id: 'deepseek-r1-distill-llama-70b',
    label: 'DeepSeek R1 70B',
    provider: 'groq',
    providerName: 'Groq Cloud',
    tagline: 'Step-by-step math, DSA & logic reasoning on Groq',
    chatTokenCost: 0,
    appTokenCost: 0,
    contextLimitTokens: 128_000,
    maxOutputTokens: 32_768,
    buildMaxOutputTokens: 32_768,
    supportsWebGrounding: false,
  },
] as const;

export function getLlmModelSpec(modelId: string): LlmModelSpec {
  const found = UTSARANG_LLM_MODELS.find((m) => m.id === modelId);
  return found ?? UTSARANG_LLM_MODELS[0];
}

export function resolveUpstreamModelId(modelId: string): string {
  const spec = getLlmModelSpec(modelId);
  return spec.upstreamModelId ?? spec.id;
}

export function resolveOpenAiCandidateModels(modelId: string): string[] {
  const spec = getLlmModelSpec(modelId);
  const primary = spec.upstreamModelId ?? spec.id;
  const list = [primary, ...(spec.fallbackModelIds ?? [])];
  return Array.from(new Set(list));
}

export function usesMaxCompletionTokens(openAiModelId: string): boolean {
  const lower = String(openAiModelId || '').toLowerCase();
  return (
    lower.startsWith('o1') ||
    lower.startsWith('o3') ||
    lower.startsWith('o4') ||
    lower.startsWith('gpt-5') ||
    lower.startsWith('gpt-6')
  );
}

export function usesOpenAiResponsesApi(openAiModelId: string): boolean {
  const lower = String(openAiModelId || '').toLowerCase();
  return lower.includes('codex') || lower.endsWith('-pro');
}

export function isOpenAiCreditsError(status: number, message: string): boolean {
  const lower = String(message || '').toLowerCase();
  return (
    status === 402 ||
    status === 429 ||
    lower.includes('no credits remaining') ||
    lower.includes('insufficient_quota') ||
    lower.includes('billing') ||
    lower.includes('exceeded your current quota')
  );
}

export function formatOpenAiFriendlyError(modelLabel: string, status: number, rawMessage: string): string {
  if (isOpenAiCreditsError(status, rawMessage)) {
    return `${modelLabel} requires OpenAI API billing credits — the current OPENAI_API_KEY in Settings → Secrets has $0 credits left. Add billing credits at https://platform.openai.com/settings/organization/billing/ or update OPENAI_API_KEY in Settings → Secrets, or switch to GPT-6 Luna / UTSARANG Model / Active Gemini right now.`;
  }
  if (status === 401 || /incorrect api key|invalid_api_key/i.test(rawMessage)) {
    return `${modelLabel}: Invalid OPENAI_API_KEY in Settings → Secrets. Update OPENAI_API_KEY with a valid key from https://platform.openai.com/api-keys and click Apply.`;
  }
  return rawMessage || `OpenAI API returned HTTP ${status}.`;
}

export function getModelTokenCost(modelId: string, action: 'chat' | 'app'): number {
  const spec = getLlmModelSpec(modelId);
  return action === 'app' ? spec.appTokenCost : spec.chatTokenCost;
}

export function calculateTokenBalanceAfter(currentBalance: number, delta: number): number {
  const safeCurrent = Math.max(0, Math.floor(Number(currentBalance) || 0));
  return Math.max(0, safeCurrent + Math.trunc(delta));
}

export function hasSufficientTokens(balance: number, cost: number): boolean {
  const cleanCost = Math.max(0, Math.floor(Number(cost) || 0));
  if (cleanCost === 0) return true;
  return Math.floor(Number(balance) || 0) >= cleanCost;
}

/**
 * Formats compact token window label (e.g. "1M ctx" or "200K ctx").
 */
export function formatContextWindowLabel(contextTokens: number): string {
  if (contextTokens >= 1_000_000) {
    return `${(contextTokens / 1_000_000).toFixed(contextTokens % 1_000_000 === 0 ? 0 : 1)}M ctx`;
  }
  return `${Math.round(contextTokens / 1000)}K ctx`;
}

/**
 * Splits a Google AI Studio Build response into a conversational assistant reply (notes/instructions)
 * and clean standalone HTML5 code for sandboxed preview.
 */
export function parseBuildAssistantResponse(rawResponse: string): {
  assistantNote: string;
  htmlCode: string;
} {
  const trimmed = String(rawResponse || '').trim();
  if (!trimmed) return { assistantNote: '', htmlCode: '' };

  const fenceStart = trimmed.search(/```(?:html|htm)?\s*\r?\n?/i);
  const proseBefore = fenceStart > 0 ? trimmed.slice(0, fenceStart).trim() : '';

  const htmlCode = extractMiniAppHtml(trimmed);
  const cleanNote = proseBefore
    .replace(/```[\s\S]*$/g, '')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
    .trim()
    .slice(0, 600);

  return {
    assistantNote: cleanNote,
    htmlCode,
  };
}

/**
 * Extracts a clean standalone HTML document from an LLM response (fenced ```html block or raw HTML)
 * and ensures a safe baseline doctype for sandboxed iframe rendering.
 */
export function extractMiniAppHtml(rawResponse: string): string {
  const trimmed = String(rawResponse || '').trim();
  if (!trimmed) return '';

  let candidate = trimmed;

  // If JSON-wrapped { htmlCode | html | code }, unwrap first
  if (candidate.startsWith('{')) {
    try {
      const parsed = JSON.parse(candidate) as { htmlCode?: string; html?: string; code?: string };
      const inner = parsed.htmlCode || parsed.html || parsed.code;
      if (typeof inner === 'string' && inner.trim()) {
        candidate = inner.trim();
      }
    } catch {
      // Keep original candidate
    }
  }

  const fenceIdx = candidate.search(/```(?:html|htm)?\s*\r?\n?/i);
  if (fenceIdx >= 0) {
    candidate = candidate.slice(fenceIdx).replace(/^```(?:html|htm)?\s*\r?\n?/i, '').trim();
  }
  // Strip trailing ``` fence if present
  candidate = candidate.replace(/\r?\n?```\s*[\s\S]*$/i, '').trim();

  // If conversational prose precedes <!DOCTYPE html> or <html>, extract from document start
  const docStart = candidate.search(/<!doctype\s+html|<html[\s>]/i);
  if (docStart > 0) {
    candidate = candidate.slice(docStart).trim();
  }
  const htmlEnd = candidate.toLowerCase().lastIndexOf('</html>');
  if (htmlEnd !== -1) {
    candidate = candidate.slice(0, htmlEnd + '</html>'.length).trim();
  }

  if (!/<html[\s>]/i.test(candidate) && !/<!doctype\s+html>/i.test(candidate)) {
    candidate = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>UTSARANG Mini App</title>
</head>
<body style="font-family: system-ui, -apple-system, sans-serif; margin: 0; padding: 16px;">
${candidate}
</body>
</html>`;
  }

  return candidate.slice(0, 240_000);
}

export type StudioBuildSpeed = 'fast' | 'quality';
export type StudioPreviewViewport = 'desktop' | 'tablet' | 'mobile';

export interface GeminiCandidatePlan {
  model: 'gemini-4-hydrogen' | 'gemini-3.5-flash-lite';
  timeoutMs: number;
  thinkingLevel: 'minimal' | 'low' | 'medium';
}

export interface StudioQuickRefineAction {
  id: string;
  label: string;
  prompt: string;
  categories: ReadonlyArray<StudioBuildCategory>;
}

export const STUDIO_QUICK_REFINE_ACTIONS: readonly StudioQuickRefineAction[] = [
  {
    id: 'sound-juice',
    label: 'Add Sound & Effects',
    prompt:
      'Add synthesized Web Audio API sound effects (with a Mute/Unmute toggle button), particle bursts, and crisp visual feedback without breaking sandbox execution.',
    categories: ['auto', 'game'],
  },
  {
    id: 'levels-highscore',
    label: 'Add Levels & Power-ups',
    prompt:
      'Add progressive difficulty levels, combo multipliers, and a collectible power-up system with clear HUD indicators.',
    categories: ['auto', 'game'],
  },
  {
    id: 'polish-ui',
    label: 'Polish Design & Motion',
    prompt:
      'Upgrade typography, spacing, micro-interactions, hover states, and responsive layout across desktop and mobile.',
    categories: ['auto', 'game', 'website', 'tool'],
  },
  {
    id: 'theme-toggle',
    label: 'Add Dark / Light Toggle',
    prompt:
      'Add a working Dark / Light theme toggle button in the top bar that cleanly updates all surfaces and text contrast.',
    categories: ['auto', 'website', 'tool'],
  },
  {
    id: 'mobile-controls',
    label: 'Mobile + Touch Ready',
    prompt:
      'Ensure the layout fits 390px mobile screens with zero horizontal overflow and add responsive touch-friendly controls.',
    categories: ['auto', 'game', 'website', 'tool'],
  },
  {
    id: 'export-save',
    label: 'Add Export / Reset',
    prompt:
      'Add useful quick presets, a one-click Reset button, and working Copy / Export summary output.',
    categories: ['auto', 'tool'],
  },
] as const;

export function resolveGeminiBuildCandidates(params: {
  requestedModelId: string;
  speedMode: StudioBuildSpeed;
  isHydrogenDegraded: boolean;
  action: 'chat' | 'build';
}): GeminiCandidatePlan[] {
  if (
    params.requestedModelId === 'gemini-3.5-flash-lite' ||
    params.speedMode === 'fast' ||
    params.isHydrogenDegraded
  ) {
    return [
      {
        model: 'gemini-3.5-flash-lite',
        timeoutMs: params.action === 'build' ? 45_000 : 35_000,
        thinkingLevel: 'minimal',
      },
    ];
  }

  return [
    {
      model: 'gemini-4-hydrogen',
      timeoutMs: params.action === 'build' ? 14_000 : 10_000,
      thinkingLevel: params.action === 'build' ? 'low' : 'medium',
    },
    {
      model: 'gemini-3.5-flash-lite',
      timeoutMs: 45_000,
      thinkingLevel: 'minimal',
    },
  ];
}

export function deriveStudioAppTitle(prompt: string, explicitTitle?: string): string {
  const cleanedExplicit = String(explicitTitle || '').trim().slice(0, 100);
  if (cleanedExplicit) return cleanedExplicit;
  const cleanedPrompt = String(prompt || '')
    .trim()
    .replace(/^(build|create|make|generate|update|fix|improve)\s+(a|an|me|the)?\s*/i, '')
    .replace(/\s+/g, ' ')
    .slice(0, 64)
    .trim();
  return cleanedPrompt || 'UTSARANG Studio App';
}

export function wrapPreviewHtmlWithErrorBridge(cleanHtml: string): string {
  const html = String(cleanHtml || '');
  if (!html) return '';
  const bridgeScript = `<script>
(function(){
  if (window.__utsarangBridgeInstalled) return;
  window.__utsarangBridgeInstalled = true;
  function sendErr(msg, line) {
    try {
      window.parent.postMessage({ source: 'utsarang-preview', type: 'runtime-error', message: String(msg || 'Runtime error'), line: typeof line === 'number' ? line : null }, '*');
    } catch (_) {}
  }
  window.addEventListener('error', function(e) {
    sendErr(e && e.message ? e.message : 'Script error', e && e.lineno ? e.lineno : null);
  });
  window.addEventListener('unhandledrejection', function(e) {
    var reason = e && e.reason ? (e.reason.message || String(e.reason)) : 'Unhandled promise rejection';
    sendErr(reason, null);
  });
})();
</script>`;

  if (/<head[\s>]/i.test(html)) {
    return html.replace(/<head([^>]*)>/i, `<head$1>\n${bridgeScript}`);
  }
  if (/<body[\s>]/i.test(html)) {
    return html.replace(/<body([^>]*)>/i, `<body$1>\n${bridgeScript}`);
  }
  return `${bridgeScript}\n${html}`;
}

