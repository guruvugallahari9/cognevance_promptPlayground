export type NavRoute =
  | 'dashboard'
  | 'playground'
  | 'techniques'
  | 'library'
  | 'compare'
  | 'history'
  | 'testing'
  | 'analytics'
  | 'documentation'
  | 'settings'
  | 'about';

export type PromptTechnique =
  | 'zero-shot'
  | 'one-shot'
  | 'few-shot'
  | 'role-based'
  | 'step-by-step';

export type ResponseFormat = 'text' | 'markdown' | 'json' | 'bullet-points';
export type ThinkingLevelName = 'MINIMAL' | 'LOW' | 'MEDIUM' | 'HIGH' | 'XHIGH';

export interface PromptExample {
  input: string;
  output: string;
}

export interface SupportedModel {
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
  thinkingLevels: ThinkingLevelName[];
  defaultThinkingLevel: ThinkingLevelName;
  parameterNote: string;
}

export interface HealthStatus {
  status: string;
  service: string;
  apiKeyConfigured: boolean;
  defaultModel: string;
  fallbackModel?: string;
  environment: string;
  uptimeSeconds: number;
  timestamp: string;
}

export interface PromptTemplate {
  id: string;
  title: string;
  category: 'Summarization' | 'Translation' | 'Code Generation' | 'Question and Answer' | string;
  description: string;
  technique: PromptTechnique;
  systemInstruction: string;
  promptText: string;
  inputVariables: string[];
  exampleInput: string;
  expectedOutputCharacteristics: string;
  recommendedTemperature: number;
  maxOutputTokens: number;
  testStatus: 'Pending' | 'Passed' | 'Failed';
  isCustom?: boolean;
}

export interface TechniquePersona {
  id: string;
  label: string;
  instruction: string;
}

export interface TechniqueGuide {
  id: PromptTechnique;
  name: string;
  shortName: string;
  definition: string;
  howItWorks: string;
  examplePrompt: string;
  systemInstruction: string;
  examples: PromptExample[];
  personas?: TechniquePersona[];
  useCases: string[];
  advantages: string[];
  limitations: string[];
}

export interface UsageMetrics {
  inputTokens: number | null;
  outputTokens: number | null;
  totalTokens: number | null;
  available: boolean;
}

export interface PlaygroundDraft {
  title: string;
  prompt: string;
  systemInstruction: string;
  technique: PromptTechnique;
  examples: PromptExample[];
  role: string;
  model: string;
  temperature: number;
  maxOutputTokens: number;
  topP: number;
  thinkingLevel: ThinkingLevelName;
  responseFormat: ResponseFormat;
  category: string;
  templateId?: string;
}

export interface PromptHistoryEntry {
  id: string;
  requestId: string;
  title: string;
  category: string;
  prompt: string;
  systemInstruction: string;
  technique: PromptTechnique;
  examples: PromptExample[];
  role?: string;
  model: string;
  requestedModel?: string;
  fallbackUsed?: boolean;
  fallbackReason?: string;
  temperature?: number;
  topP?: number;
  maxOutputTokens?: number;
  thinkingLevel?: ThinkingLevelName;
  responseFormat: ResponseFormat;
  response: string;
  status: 'success' | 'error';
  errorMessage?: string;
  latencyMs: number;
  usage: UsageMetrics;
  timestamp: string;
  isFavorite: boolean;
  isSimulated: boolean;
  userRating?: number;
  templateId?: string;
}

export interface ComparisonExperimentPreset {
  id: string;
  title: string;
  category: string;
  description: string;
  task: string;
  systemInstruction: string;
  techniques: PromptTechnique[];
  responseFormat: ResponseFormat;
  examples?: PromptExample[];
}

export interface ComparisonResultItem {
  technique: PromptTechnique;
  success: boolean;
  response?: string;
  error?: { code: string; message: string };
  outputLength: number;
  wordCount: number;
  latencyMs: number;
  usage: UsageMetrics;
  model: string;
  requestedModel?: string;
  fallbackUsed?: boolean;
  fallbackReason?: string;
  isSimulated: boolean;
  warnings: string[];
  requestId?: string;
  userRating?: number;
  relevanceScore?: number;
  formattingScore?: number;
  observations?: string;
}

export interface ComparisonRecord {
  id: string;
  title: string;
  category: string;
  task: string;
  model: string;
  requestedModel?: string;
  fallbackUsed?: boolean;
  timestamp: string;
  totalLatencyMs: number;
  results: ComparisonResultItem[];
  aiEvaluation?: {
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
    notice: string;
  };
}

export interface TestCaseItem {
  id: string;
  category: string;
  type: 'unit' | 'integration' | 'manual';
  description: string;
  input: Record<string, unknown>;
  expectedBehavior: string;
  actualOutput: string;
  status: 'Pending' | 'Passed' | 'Failed' | 'Skipped';
  executionTimeMs: number | null;
  observations: string;
}

export interface AppSettings {
  theme: 'light' | 'dark' | 'system';
  defaultModel: string;
  defaultTemperature: number;
  defaultMaxOutputTokens: number;
  defaultTopP: number;
  defaultThinkingLevel: ThinkingLevelName;
  saveHistoryLocally: boolean;
  demoMode: boolean;
}

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info' | 'warning';
  message: string;
}
