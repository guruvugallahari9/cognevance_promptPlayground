import { GoogleGenAI, ThinkingLevel, type GenerateContentResponse } from '@google/genai';
import crypto from 'node:crypto';
import {
  DEPRECATED_MODELS,
  SUPPORTED_MODELS,
  findSupportedModel,
  getDefaultModelId,
  getFallbackModelsFor,
  isGemini4Series,
  type SupportedModelConfig,
} from '../config/models.ts';
import type { GenerateRequestInput, ThinkingLevelName } from '../schemas/promptSchemas.ts';
import { buildPromptPayload } from './promptBuilder.ts';
import { analyzePromptSafety, GUARDRAIL_DISCLAIMER } from './safetyService.ts';

export interface UsageMetrics {
  inputTokens: number | null;
  outputTokens: number | null;
  totalTokens: number | null;
  available: boolean;
}

export interface GenerationResult {
  success: true;
  requestId: string;
  response: string;
  model: string;
  requestedModel: string;
  fallbackUsed: boolean;
  fallbackReason?: string;
  technique: GenerateRequestInput['technique'];
  usage: UsageMetrics;
  latencyMs: number;
  timestamp: string;
  isSimulated: boolean;
  warnings: string[];
  appliedConfig: {
    responseFormat: string;
    thinkingLevel?: string;
    temperature?: number;
    topP?: number;
    maxOutputTokens?: number;
    parameterNote: string;
  };
  disclaimer: string;
}

export class ApiError extends Error {
  public readonly statusCode: number;
  public readonly code: string;
  public readonly details?: unknown;
  public readonly retryable: boolean;

  constructor(
    statusCode: number,
    code: string,
    message: string,
    options?: { details?: unknown; retryable?: boolean }
  ) {
    super(message);
    this.name = 'ApiError';
    this.statusCode = statusCode;
    this.code = code;
    this.details = options?.details;
    this.retryable = options?.retryable ?? false;
  }
}

export interface GeminiClientLike {
  generateContent: (params: Record<string, unknown>) => Promise<GenerateContentResponse>;
}

const DEFAULT_TIMEOUT_MS = 45_000;
const MAX_RETRIES = 2;

const AVAILABILITY_FALLBACK_CODES = new Set([
  'SERVICE_UNAVAILABLE',
  'RATE_LIMITED',
  'REQUEST_TIMEOUT',
  'NETWORK_ERROR',
]);

function toThinkingLevelEnum(level?: ThinkingLevelName): ThinkingLevel | undefined {
  if (!level) return undefined;
  switch (level) {
    case 'MINIMAL':
      return ThinkingLevel.MINIMAL;
    case 'LOW':
      return ThinkingLevel.LOW;
    case 'MEDIUM':
      return ThinkingLevel.MEDIUM;
    case 'HIGH':
      return ThinkingLevel.HIGH;
    case 'XHIGH':
      return (ThinkingLevel as Record<string, ThinkingLevel>).XHIGH ?? ('XHIGH' as ThinkingLevel);
    default:
      return undefined;
  }
}

function createDefaultGeminiClient(apiKey: string): GeminiClientLike {
  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });

  return {
    generateContent: (params: Record<string, unknown>) =>
      ai.models.generateContent(params as unknown as Parameters<typeof ai.models.generateContent>[0]),
  };
}

export function mapUpstreamGeminiError(error: unknown): ApiError {
  if (error instanceof ApiError) {
    return error;
  }

  const errObj = (error && typeof error === 'object' ? error : {}) as {
    status?: number;
    code?: number | string;
    message?: string;
    name?: string;
  };

  const status = typeof errObj.status === 'number' ? errObj.status : undefined;
  const rawMessage =
    typeof errObj.message === 'string' ? errObj.message : 'Unexpected Gemini API error.';
  const lower = rawMessage.toLowerCase();

  if (errObj.name === 'AbortError' || lower.includes('timeout') || lower.includes('timed out')) {
    return new ApiError(
      504,
      'REQUEST_TIMEOUT',
      'The Gemini API request timed out before returning a response. Please retry or reduce output size.',
      { retryable: true }
    );
  }

  if (
    status === 401 ||
    status === 403 ||
    lower.includes('api_key_invalid') ||
    lower.includes('api key not valid') ||
    lower.includes('permission_denied')
  ) {
    return new ApiError(
      401,
      'INVALID_API_KEY',
      'The configured GEMINI_API_KEY was rejected by Google Gemini API. Verify your server-side API key in Settings > Secrets or your deployment environment.',
      { retryable: false }
    );
  }

  if (
    status === 429 ||
    lower.includes('resource_exhausted') ||
    lower.includes('quota') ||
    lower.includes('rate limit')
  ) {
    return new ApiError(
      429,
      'RATE_LIMITED',
      'Gemini API rate limit or quota exceeded (HTTP 429). Wait briefly before retrying, or check your API quota and billing tier.',
      { retryable: true }
    );
  }

  if (status === 404 || lower.includes('not_found') || lower.includes('model is not found')) {
    return new ApiError(
      400,
      'MODEL_NOT_FOUND',
      `Requested Gemini model was not found or is unavailable. Supported models: ${SUPPORTED_MODELS.map((m) => m.id).join(', ')}.`,
      { retryable: false }
    );
  }

  if (
    status === 503 ||
    status === 500 ||
    status === 502 ||
    lower.includes('unavailable') ||
    lower.includes('overloaded') ||
    lower.includes('high demand')
  ) {
    return new ApiError(
      503,
      'SERVICE_UNAVAILABLE',
      'The Gemini API service is temporarily unavailable (HTTP 503). Please try again shortly.',
      { retryable: true }
    );
  }

  if (
    lower.includes('fetch failed') ||
    lower.includes('econnreset') ||
    lower.includes('enotfound') ||
    lower.includes('network')
  ) {
    return new ApiError(
      503,
      'NETWORK_ERROR',
      'Network error while communicating with Google Gemini API. Check server connectivity and try again.',
      { retryable: true }
    );
  }

  return new ApiError(
    502,
    'UPSTREAM_API_ERROR',
    'Gemini API returned an unexpected error while processing your request.',
    { retryable: false }
  );
}

export async function withTimeout<T>(promise: Promise<T>, timeoutMs: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeoutPromise = new Promise<never>((_, reject) => {
    timer = setTimeout(() => {
      reject(
        new ApiError(
          504,
          'REQUEST_TIMEOUT',
          `Request exceeded the ${Math.round(timeoutMs / 1000)}s timeout limit.`,
          { retryable: true }
        )
      );
    }, timeoutMs);
  });

  try {
    return await Promise.race([promise, timeoutPromise]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

export async function runWithBackoff<T>(
  fn: () => Promise<T>,
  options?: { maxRetries?: number; baseDelayMs?: number }
): Promise<T> {
  const maxRetries = options?.maxRetries ?? MAX_RETRIES;
  const baseDelayMs = options?.baseDelayMs ?? 400;

  let lastError: ApiError | undefined;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (error) {
      const mapped = mapUpstreamGeminiError(error);
      lastError = mapped;

      if (!mapped.retryable || attempt === maxRetries) {
        throw mapped;
      }

      const jitter = Math.floor(Math.random() * 120);
      const delayMs = baseDelayMs * Math.pow(2, attempt) + jitter;
      await new Promise((resolve) => setTimeout(resolve, delayMs));
    }
  }

  throw lastError ?? new ApiError(500, 'UNKNOWN_ERROR', 'Unexpected retry termination.');
}

function buildModelCompliantRequest(
  input: GenerateRequestInput,
  modelConfig: SupportedModelConfig
) {
  const isGem4 = isGemini4Series(modelConfig.id);

  const built = buildPromptPayload({
    prompt: input.prompt,
    systemInstruction: input.systemInstruction,
    technique: input.technique,
    examples: input.examples,
    role: input.role,
    responseFormat: input.responseFormat,
    maxOutputTokens: input.maxOutputTokens,
    includeLengthGuidance: isGem4 && Boolean(input.maxOutputTokens),
  });

  const config: Record<string, unknown> = {
    systemInstruction: built.systemInstruction,
  };

  if (input.responseFormat === 'json') {
    config.responseMimeType = 'application/json';
  }

  // Clamp thinkingLevel cleanly if falling back to a model that does not support XHIGH or MINIMAL
  const requestedThinking = input.thinkingLevel;
  const selectedThinkingLevel: ThinkingLevelName =
    requestedThinking && modelConfig.thinkingLevels.includes(requestedThinking)
      ? requestedThinking
      : modelConfig.defaultThinkingLevel;

  const thinkingEnum = toThinkingLevelEnum(selectedThinkingLevel);
  if (modelConfig.supportsThinkingLevel && thinkingEnum) {
    config.thinkingConfig = { thinkingLevel: thinkingEnum };
  }

  // Never pass deprecated sampling params (temperature, topP, topK) to gemini-4-* models.
  if (!isGem4) {
    if (modelConfig.supportsTemperature && typeof input.temperature === 'number') {
      config.temperature = input.temperature;
    }
    if (modelConfig.supportsTopP && typeof input.topP === 'number') {
      config.topP = input.topP;
    }
    if (typeof input.maxOutputTokens === 'number') {
      // maxOutputTokens includes thinking tokens on Gemini 3.x; add headroom when thinking is enabled
      config.maxOutputTokens =
        selectedThinkingLevel === 'MINIMAL'
          ? input.maxOutputTokens
          : Math.min(modelConfig.maxOutputTokensRange.max, input.maxOutputTokens + 1536);
    }
  }

  return {
    contents: built.contents,
    config,
    selectedThinkingLevel,
    isGem4,
  };
}

function buildSimulatedDemoResponse(input: GenerateRequestInput, modelId: string): string {
  const snippet = input.prompt.slice(0, 140).replace(/\s+/g, ' ');
  if (input.responseFormat === 'json') {
    return JSON.stringify(
      {
        simulated: true,
        notice: 'SIMULATED DEMO RESPONSE — Live Gemini API was not called.',
        technique: input.technique,
        model: modelId,
        promptPreview: snippet,
      },
      null,
      2
    );
  }

  return [
    '> **[SIMULATED DEMO RESPONSE]** Demo Mode is explicitly enabled. No live Google Gemini API call was made.',
    '',
    `### Simulated Output (${input.technique})`,
    `- **Selected Model:** \`${modelId}\``,
    `- **Prompt Preview:** "${snippet}${input.prompt.length > 140 ? '...' : ''}"`,
    input.technique === 'role-based' && input.role ? `- **Persona:** ${input.role}` : null,
    input.technique === 'step-by-step'
      ? '\n1. **Assumptions:** Demo mode illustrates request formatting without live inference.\n2. **Steps:** Disable Demo Mode in the Playground toolbar to invoke the real server-side Gemini API.\n3. **Summary:** Output verified as simulated.'
      : '\nDisable **Demo Mode** to execute a real server-side Google Gemini API request with live token usage and latency.',
  ]
    .filter(Boolean)
    .join('\n');
}

export async function generatePromptResponse(
  input: GenerateRequestInput,
  options?: {
    client?: GeminiClientLike;
    apiKey?: string;
    timeoutMs?: number;
    maxRetries?: number;
    baseDelayMs?: number;
    disableFallback?: boolean;
  }
): Promise<GenerationResult> {
  const startedAt = Date.now();
  const requestId = `req_${crypto.randomUUID().slice(0, 12)}`;

  // 1. Validate model support strictly
  const requestedModelId = (input.model || getDefaultModelId()).trim();
  if (DEPRECATED_MODELS.has(requestedModelId)) {
    throw new ApiError(
      400,
      'UNSUPPORTED_MODEL',
      `Model "${requestedModelId}" is deprecated or retired. Choose one of: ${SUPPORTED_MODELS.map((m) => m.id).join(', ')}.`
    );
  }

  const primaryModelConfig = findSupportedModel(requestedModelId);
  if (!primaryModelConfig) {
    throw new ApiError(
      400,
      'UNSUPPORTED_MODEL',
      `Model "${requestedModelId}" is not in the supported model list (${SUPPORTED_MODELS.map((m) => m.id).join(', ')}).`
    );
  }

  // 2. Validate thinking level against primary model capabilities
  if (input.thinkingLevel && !primaryModelConfig.thinkingLevels.includes(input.thinkingLevel)) {
    throw new ApiError(
      400,
      'INVALID_MODEL_PARAMETER',
      `Thinking level "${input.thinkingLevel}" is not supported by ${primaryModelConfig.id}. Allowed values: ${primaryModelConfig.thinkingLevels.join(', ')}.`
    );
  }

  // 3. Responsible AI input guardrails
  const safety = analyzePromptSafety(input.prompt, input.systemInstruction);
  if (safety.blocked) {
    throw new ApiError(
      400,
      safety.blockCode || 'SAFETY_BLOCKED',
      safety.blockReason || 'Input blocked by safety guardrail.',
      {
        details: {
          injectionMatches: safety.injectionMatches,
          disclaimer: safety.disclaimer,
        },
      }
    );
  }

  // 4. Optional explicit demo mode (never silent fallback)
  if (input.demoMode) {
    const simulatedText = buildSimulatedDemoResponse(input, primaryModelConfig.id);
    return {
      success: true,
      requestId,
      response: simulatedText,
      model: primaryModelConfig.id,
      requestedModel: primaryModelConfig.id,
      fallbackUsed: false,
      technique: input.technique,
      usage: {
        inputTokens: null,
        outputTokens: null,
        totalTokens: null,
        available: false,
      },
      latencyMs: Math.max(1, Date.now() - startedAt),
      timestamp: new Date().toISOString(),
      isSimulated: true,
      warnings: [
        ...safety.sensitiveDataWarnings,
        'Demo Mode is active: this response is simulated and was not generated by Gemini.',
      ],
      appliedConfig: {
        responseFormat: input.responseFormat,
        thinkingLevel: input.thinkingLevel ?? primaryModelConfig.defaultThinkingLevel,
        temperature: primaryModelConfig.supportsTemperature ? input.temperature : undefined,
        topP: primaryModelConfig.supportsTopP ? input.topP : undefined,
        maxOutputTokens: input.maxOutputTokens,
        parameterNote: primaryModelConfig.parameterNote,
      },
      disclaimer: GUARDRAIL_DISCLAIMER,
    };
  }

  // 5. Require server-side GEMINI_API_KEY
  const apiKey = (
    options?.apiKey !== undefined ? options.apiKey : process.env.GEMINI_API_KEY || ''
  ).trim();
  if (!apiKey && !options?.client) {
    throw new ApiError(
      503,
      'API_KEY_MISSING',
      'GEMINI_API_KEY is not configured on the server. Configure GEMINI_API_KEY in server environment secrets (or explicitly enable Demo Mode for simulated previews).'
    );
  }

  const client = options?.client ?? createDefaultGeminiClient(apiKey);
  const timeoutMs = options?.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  const fallbackChain = options?.disableFallback ? [] : getFallbackModelsFor(primaryModelConfig.id);
  const candidateModels: SupportedModelConfig[] = [primaryModelConfig, ...fallbackChain];

  let activeModelConfig = primaryModelConfig;
  let activeSelectedThinking: ThinkingLevelName = primaryModelConfig.defaultThinkingLevel;
  let activeIsGem4 = isGemini4Series(primaryModelConfig.id);
  let rawResponse: GenerateContentResponse | undefined;
  let fallbackUsed = false;
  let fallbackReason: string | undefined;
  let lastError: ApiError | undefined;

  for (let i = 0; i < candidateModels.length; i++) {
    const candidate = candidateModels[i];
    const hasMoreFallbacks = i < candidateModels.length - 1;
    const builtReq = buildModelCompliantRequest(input, candidate);

    try {
      rawResponse = await runWithBackoff(
        () =>
          withTimeout(
            client.generateContent({
              model: candidate.id,
              contents: builtReq.contents,
              config: builtReq.config,
            }),
            timeoutMs
          ),
        {
          // Use 1 retry when a fallback model is waiting next so failover stays fast;
          // use full MAX_RETRIES on the last candidate model.
          maxRetries: options?.maxRetries ?? (hasMoreFallbacks ? 1 : MAX_RETRIES),
          baseDelayMs: options?.baseDelayMs ?? 350,
        }
      );

      activeModelConfig = candidate;
      activeSelectedThinking = builtReq.selectedThinkingLevel;
      activeIsGem4 = builtReq.isGem4;
      if (i > 0) {
        fallbackUsed = true;
        fallbackReason = `Primary model "${primaryModelConfig.id}" was temporarily unavailable (${lastError?.code || 'SERVICE_UNAVAILABLE'}); response generated by fallback model "${candidate.id}".`;
      }
      break;
    } catch (error) {
      const mapped = mapUpstreamGeminiError(error);
      lastError = mapped;

      // Only fail over on retryable availability errors (503/504/network), never on auth/validation/safety
      if (hasMoreFallbacks && AVAILABILITY_FALLBACK_CODES.has(mapped.code)) {
        continue;
      }

      throw mapped;
    }
  }

  if (!rawResponse) {
    throw lastError ?? new ApiError(503, 'SERVICE_UNAVAILABLE', 'All configured Gemini models are currently unavailable.');
  }

  const outputText = typeof rawResponse.text === 'string' ? rawResponse.text.trim() : '';
  if (!outputText) {
    throw new ApiError(
      502,
      'EMPTY_MODEL_RESPONSE',
      'The model returned an empty response (it may have been filtered by upstream output safety policies). Try adjusting your prompt.'
    );
  }

  const meta = rawResponse.usageMetadata;
  const inputTokens = typeof meta?.promptTokenCount === 'number' ? meta.promptTokenCount : null;
  const outputTokens =
    typeof meta?.candidatesTokenCount === 'number' ? meta.candidatesTokenCount : null;
  const totalTokens = typeof meta?.totalTokenCount === 'number' ? meta.totalTokenCount : null;

  const warnings = [...safety.sensitiveDataWarnings];
  if (fallbackUsed && fallbackReason) {
    warnings.push(fallbackReason);
  }

  return {
    success: true,
    requestId,
    response: outputText,
    model: activeModelConfig.id,
    requestedModel: primaryModelConfig.id,
    fallbackUsed,
    fallbackReason,
    technique: input.technique,
    usage: {
      inputTokens,
      outputTokens,
      totalTokens,
      available: inputTokens !== null || outputTokens !== null || totalTokens !== null,
    },
    latencyMs: Math.max(1, Date.now() - startedAt),
    timestamp: new Date().toISOString(),
    isSimulated: false,
    warnings,
    appliedConfig: {
      responseFormat: input.responseFormat,
      thinkingLevel: activeSelectedThinking,
      temperature:
        !activeIsGem4 && activeModelConfig.supportsTemperature ? input.temperature : undefined,
      topP: !activeIsGem4 && activeModelConfig.supportsTopP ? input.topP : undefined,
      maxOutputTokens: input.maxOutputTokens,
      parameterNote: activeModelConfig.parameterNote,
    },
    disclaimer: GUARDRAIL_DISCLAIMER,
  };
}
