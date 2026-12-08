export interface SupportedModelConfig {
  id: string;
  label: string;
  family: string;
  description: string;
  recommendedFor: string;
  supportsTemperature: boolean;
  temperatureRange?: { min: number; max: number; default: number };
  supportsTopP: boolean;
  topPRange?: { min: number; max: number; default: number };
  supportsMaxOutputTokens: boolean;
  maxOutputTokensRange: { min: number; max: number; default: number };
  supportsThinkingLevel: boolean;
  thinkingLevels: Array<'MINIMAL' | 'LOW' | 'MEDIUM' | 'HIGH' | 'XHIGH'>;
  defaultThinkingLevel: 'MINIMAL' | 'LOW' | 'MEDIUM' | 'HIGH';
  parameterNote: string;
}

export const DEPRECATED_MODELS = new Set([
  'gemini-1.5-flash',
  'gemini-1.5-pro',
  'gemini-pro',
  'gemini-2.0-flash',
  'gemini-2.0-pro',
  'gemini-2.0-flash-thinking',
  'gemini-2.5-flash',
  'gemini-2.5-flash-lite',
]);

export const SUPPORTED_MODELS: SupportedModelConfig[] = [
  {
    id: 'gemini-4-hydrogen',
    label: 'Gemini 4 Hydrogen',
    family: 'Gemini 4',
    description:
      'Balanced Gemini 4 model for general prompting, summarization, translation, Q&A, and coding. Automatically falls back to Gemini 3.6 Flash if experiencing temporary 503 high demand.',
    recommendedFor: 'General prompt experimentation & structured outputs',
    supportsTemperature: false,
    supportsTopP: false,
    supportsMaxOutputTokens: true,
    maxOutputTokensRange: { min: 1, max: 8192, default: 1024 },
    supportsThinkingLevel: true,
    thinkingLevels: ['LOW', 'MEDIUM', 'HIGH', 'XHIGH'],
    defaultThinkingLevel: 'LOW',
    parameterNote:
      'Gemini 4 models manage sampling automatically; temperature and top-P are omitted per SDK guidelines and output length is guided via system instructions.',
  },
  {
    id: 'gemini-3.6-flash',
    label: 'Gemini 3.6 Flash',
    family: 'Gemini 3.6',
    description:
      'High-availability, low-latency Flash model verified against live credentials with full temperature, top-P, max output token, JSON mode, and thinking-level support.',
    recommendedFor: 'Reliable low-latency production runs & side-by-side comparisons',
    supportsTemperature: true,
    temperatureRange: { min: 0, max: 2, default: 0.7 },
    supportsTopP: true,
    topPRange: { min: 0, max: 1, default: 0.95 },
    supportsMaxOutputTokens: true,
    maxOutputTokensRange: { min: 1, max: 8192, default: 1024 },
    supportsThinkingLevel: true,
    thinkingLevels: ['MINIMAL', 'LOW', 'MEDIUM', 'HIGH'],
    defaultThinkingLevel: 'MINIMAL',
    parameterNote:
      'Supports temperature (0.0–2.0), top-P (0.0–1.0), max output tokens (1–8,192), JSON output mode, and thinking levels MINIMAL to HIGH.',
  },
  {
    id: 'gemini-3.5-flash-lite',
    label: 'Gemini 3.5 Flash-Lite',
    family: 'Gemini 3.5',
    description:
      'Ultra-fast lightweight Flash-Lite model ideal for rapid iterations, high-throughput template testing, and sampling experiments.',
    recommendedFor: 'Ultra-fast iterations, template testing & sampling sweeps',
    supportsTemperature: true,
    temperatureRange: { min: 0, max: 2, default: 0.7 },
    supportsTopP: true,
    topPRange: { min: 0, max: 1, default: 0.95 },
    supportsMaxOutputTokens: true,
    maxOutputTokensRange: { min: 1, max: 8192, default: 1024 },
    supportsThinkingLevel: true,
    thinkingLevels: ['MINIMAL', 'LOW', 'MEDIUM', 'HIGH'],
    defaultThinkingLevel: 'MINIMAL',
    parameterNote:
      'Supports temperature (0.0–2.0), top-P (0.0–1.0), max output tokens (1–8,192), and thinking levels MINIMAL to HIGH.',
  },
  {
    id: 'gemini-3.5-flash',
    label: 'Gemini 3.5 Flash',
    family: 'Gemini 3.5',
    description:
      'Balanced Gemini 3.5 Flash model verified against live credentials with temperature, top-P, max output tokens, JSON mode, and thinking controls.',
    recommendedFor: 'Balanced fallback and multi-technique comparisons',
    supportsTemperature: true,
    temperatureRange: { min: 0, max: 2, default: 0.7 },
    supportsTopP: true,
    topPRange: { min: 0, max: 1, default: 0.95 },
    supportsMaxOutputTokens: true,
    maxOutputTokensRange: { min: 1, max: 8192, default: 1024 },
    supportsThinkingLevel: true,
    thinkingLevels: ['MINIMAL', 'LOW', 'MEDIUM', 'HIGH'],
    defaultThinkingLevel: 'MINIMAL',
    parameterNote:
      'Supports temperature (0.0–2.0), top-P (0.0–1.0), max output tokens (1–8,192), JSON output mode, and thinking levels MINIMAL to HIGH.',
  },
  {
    id: 'gemini-3.1-flash-lite',
    label: 'Gemini 3.1 Flash-Lite',
    family: 'Gemini 3.1',
    description:
      'Lightweight Flash-Lite model with temperature, top-P, and token controls. Falls back automatically on temporary 503 unavailability.',
    recommendedFor: 'Lightweight prompt experiments',
    supportsTemperature: true,
    temperatureRange: { min: 0, max: 2, default: 0.7 },
    supportsTopP: true,
    topPRange: { min: 0, max: 1, default: 0.95 },
    supportsMaxOutputTokens: true,
    maxOutputTokensRange: { min: 1, max: 8192, default: 1024 },
    supportsThinkingLevel: true,
    thinkingLevels: ['MINIMAL', 'LOW', 'MEDIUM', 'HIGH'],
    defaultThinkingLevel: 'MINIMAL',
    parameterNote:
      'Supports temperature (0.0–2.0), top-P (0.0–1.0), max output tokens, and thinking levels MINIMAL to HIGH.',
  },
];

export function getDefaultModelId(): string {
  const configured = (process.env.GEMINI_MODEL || '').trim();
  if (
    configured &&
    !DEPRECATED_MODELS.has(configured) &&
    SUPPORTED_MODELS.some((m) => m.id === configured)
  ) {
    return configured;
  }
  return SUPPORTED_MODELS[0].id;
}

export function getDefaultFallbackModelId(): string {
  const configured = (process.env.GEMINI_FALLBACK_MODEL || '').trim();
  if (
    configured &&
    !DEPRECATED_MODELS.has(configured) &&
    SUPPORTED_MODELS.some((m) => m.id === configured)
  ) {
    return configured;
  }
  return 'gemini-3.6-flash';
}

export function findSupportedModel(modelId?: string): SupportedModelConfig | undefined {
  const target = (modelId || getDefaultModelId()).trim();
  if (DEPRECATED_MODELS.has(target)) {
    return undefined;
  }
  return SUPPORTED_MODELS.find((m) => m.id === target);
}

export function getFallbackModelsFor(primaryModelId: string): SupportedModelConfig[] {
  const orderedIds = [
    getDefaultFallbackModelId(),
    'gemini-3.6-flash',
    'gemini-3.5-flash-lite',
    'gemini-3.5-flash',
  ];
  const seen = new Set<string>([primaryModelId]);
  const fallbacks: SupportedModelConfig[] = [];

  for (const id of orderedIds) {
    if (seen.has(id)) continue;
    const cfg = findSupportedModel(id);
    if (cfg) {
      seen.add(id);
      fallbacks.push(cfg);
    }
  }

  return fallbacks;
}

export function isGemini4Series(modelId: string): boolean {
  return modelId.startsWith('gemini-4-');
}
