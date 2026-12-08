import type {
  ComparisonExperimentPreset,
  ComparisonResultItem,
  HealthStatus,
  PromptExample,
  PromptTechnique,
  PromptTemplate,
  ResponseFormat,
  SupportedModel,
  TechniqueGuide,
  TestCaseItem,
  ThinkingLevelName,
  UsageMetrics,
} from '../types/index.ts';

export interface ApiErrorResponse {
  success: false;
  error: {
    code: string;
    message: string;
    details?: unknown;
  };
  requestId?: string;
  timestamp?: string;
}

export class ClientApiError extends Error {
  public readonly status: number;
  public readonly code: string;
  public readonly details?: unknown;
  public readonly requestId?: string;

  constructor(status: number, code: string, message: string, details?: unknown, requestId?: string) {
    super(message);
    this.name = 'ClientApiError';
    this.status = status;
    this.code = code;
    this.details = details;
    this.requestId = requestId;
  }
}

async function requestJson<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers || {}),
    },
  });

  const contentType = res.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) {
    throw new ClientApiError(
      res.status,
      'NON_JSON_RESPONSE',
      `Unexpected non-JSON response (HTTP ${res.status}). Check that backend /api routes are running.`
    );
  }

  const data = (await res.json()) as T & ApiErrorResponse;
  if (!res.ok || data.success === false) {
    throw new ClientApiError(
      res.status,
      data.error?.code || `HTTP_${res.status}`,
      data.error?.message || `Request failed with status ${res.status}.`,
      data.error?.details,
      data.requestId
    );
  }

  return data;
}

export async function fetchHealth(): Promise<HealthStatus> {
  return requestJson<HealthStatus>('/api/health');
}

export async function fetchModels(): Promise<{
  defaultModel: string;
  fallbackModel?: string;
  models: SupportedModel[];
}> {
  return requestJson<{
    defaultModel: string;
    fallbackModel?: string;
    models: SupportedModel[];
  }>('/api/models');
}

export async function fetchTemplates(): Promise<{ count: number; templates: PromptTemplate[] }> {
  return requestJson<{ count: number; templates: PromptTemplate[] }>('/api/templates');
}

export async function fetchTechniques(): Promise<{ count: number; techniques: TechniqueGuide[] }> {
  return requestJson<{ count: number; techniques: TechniqueGuide[] }>('/api/techniques');
}

export async function fetchComparisonExperiments(): Promise<{
  count: number;
  experiments: ComparisonExperimentPreset[];
}> {
  return requestJson<{ count: number; experiments: ComparisonExperimentPreset[] }>(
    '/api/comparison-experiments'
  );
}

export async function fetchTestCases(): Promise<{ count: number; testCases: TestCaseItem[] }> {
  return requestJson<{ count: number; testCases: TestCaseItem[] }>('/api/test-cases');
}

export interface GeneratePayload {
  prompt: string;
  systemInstruction?: string;
  technique: PromptTechnique;
  examples?: PromptExample[];
  role?: string;
  model?: string;
  temperature?: number;
  maxOutputTokens?: number;
  topP?: number;
  thinkingLevel?: ThinkingLevelName;
  responseFormat?: ResponseFormat;
  demoMode?: boolean;
}

export interface GenerateApiResponse {
  success: true;
  requestId: string;
  response: string;
  model: string;
  requestedModel?: string;
  fallbackUsed?: boolean;
  fallbackReason?: string;
  technique: PromptTechnique;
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

export async function executeGenerate(
  payload: GeneratePayload,
  signal?: AbortSignal
): Promise<GenerateApiResponse> {
  return requestJson<GenerateApiResponse>('/api/generate', {
    method: 'POST',
    body: JSON.stringify(payload),
    signal,
  });
}

export interface ComparePayload {
  task: string;
  systemInstruction?: string;
  techniques: PromptTechnique[];
  examples?: PromptExample[];
  role?: string;
  model?: string;
  temperature?: number;
  maxOutputTokens?: number;
  topP?: number;
  thinkingLevel?: ThinkingLevelName;
  responseFormat?: ResponseFormat;
  demoMode?: boolean;
}

export interface CompareApiResponse {
  success: true;
  requestId: string;
  model: string;
  requestedModel?: string;
  actualModels?: string[];
  fallbackUsed?: boolean;
  totalLatencyMs: number;
  results: ComparisonResultItem[];
  timestamp: string;
}

export async function executeCompare(
  payload: ComparePayload,
  signal?: AbortSignal
): Promise<CompareApiResponse> {
  return requestJson<CompareApiResponse>('/api/compare', {
    method: 'POST',
    body: JSON.stringify(payload),
    signal,
  });
}

export interface EvaluatePayload {
  task: string;
  model?: string;
  demoMode?: boolean;
  results: Array<{
    technique: PromptTechnique;
    output: string;
    latencyMs?: number;
  }>;
}

export interface EvaluateApiResponse {
  success: true;
  requestId: string;
  model: string;
  requestedModel?: string;
  fallbackUsed?: boolean;
  fallbackReason?: string;
  latencyMs: number;
  usage: UsageMetrics;
  isSimulated: boolean;
  automatedAssessmentNotice: string;
  evaluation: {
    summary?: string;
    recommendedTechnique?: string;
    assessments?: Array<{
      technique: string;
      relevanceScore: number;
      clarityScore: number;
      formatScore: number;
      strengths: string;
      weaknesses: string;
    }>;
    rawText?: string;
  };
  timestamp: string;
}

export async function executeEvaluate(payload: EvaluatePayload): Promise<EvaluateApiResponse> {
  return requestJson<EvaluateApiResponse>('/api/evaluate', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}
