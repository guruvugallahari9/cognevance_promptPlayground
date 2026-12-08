import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  BookmarkPlus,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Download,
  Eraser,
  Maximize2,
  Play,
  Plus,
  RefreshCw,
  RotateCcw,
  ShieldAlert,
  SlidersHorizontal,
  Square,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import { MarkdownRenderer } from '../components/MarkdownRenderer.tsx';
import { ClientApiError, executeGenerate, type GenerateApiResponse } from '../services/apiClient.ts';
import type {
  AppSettings,
  HealthStatus,
  PlaygroundDraft,
  PromptHistoryEntry,
  PromptTechnique,
  ResponseFormat,
  SupportedModel,
  ThinkingLevelName,
} from '../types/index.ts';
import { detectClientSensitivePatterns } from '../utils/clientSafety.ts';
import { downloadTextFile, toSafeExportFilename } from '../utils/exportUtils.ts';

interface PlaygroundPageProps {
  draft: PlaygroundDraft;
  onChangeDraft: (next: PlaygroundDraft) => void;
  onResetDraft: () => void;
  models: SupportedModel[];
  health: HealthStatus | null;
  settings: AppSettings;
  onToggleDemoMode: (enabled: boolean) => void;
  onRecordHistory: (entry: PromptHistoryEntry) => void;
  onRateHistoryEntry: (id: string, rating: number) => void;
  onSaveAsTemplate: (draft: PlaygroundDraft) => void;
  onNotify: (type: 'success' | 'error' | 'info' | 'warning', message: string) => void;
}

const ROLE_PRESETS = [
  'Software Engineer',
  'Data Analyst',
  'Teacher',
  'Career Coach',
  'Content Writer',
  'Technical Interviewer',
];

const TECHNIQUE_OPTIONS: Array<{ id: PromptTechnique; label: string }> = [
  { id: 'zero-shot', label: 'Zero-Shot' },
  { id: 'one-shot', label: 'One-Shot' },
  { id: 'few-shot', label: 'Few-Shot' },
  { id: 'role-based', label: 'Role-Based' },
  { id: 'step-by-step', label: 'Step-by-Step' },
];

export function PlaygroundPage({
  draft,
  onChangeDraft,
  onResetDraft,
  models,
  health,
  settings,
  onToggleDemoMode,
  onRecordHistory,
  onRateHistoryEntry,
  onSaveAsTemplate,
  onNotify,
}: PlaygroundPageProps) {
  const [isRunning, setIsRunning] = useState(false);
  const [result, setResult] = useState<GenerateApiResponse | null>(null);
  const [lastEntryId, setLastEntryId] = useState<string | null>(null);
  const [rating, setRating] = useState<number>(0);
  const [errorBanner, setErrorBanner] = useState<{ code: string; message: string } | null>(null);
  const [copied, setCopied] = useState(false);
  const [showConfig, setShowConfig] = useState(true);
  const [fullscreenOpen, setFullscreenOpen] = useState(false);

  const abortRef = useRef<AbortController | null>(null);
  const inFlightRef = useRef(false);
  const copyTimerRef = useRef<number | null>(null);

  const selectedModel = useMemo(
    () => models.find((m) => m.id === draft.model) || models[0],
    [models, draft.model]
  );

  const clientPiiWarnings = useMemo(
    () => detectClientSensitivePatterns(`${draft.prompt}\n${draft.systemInstruction}`),
    [draft.prompt, draft.systemInstruction]
  );

  // Abort in-flight request and clear timers on unmount
  useEffect(() => {
    return () => {
      abortRef.current?.abort();
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  // Close fullscreen modal with Escape key
  useEffect(() => {
    if (!fullscreenOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setFullscreenOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [fullscreenOpen]);

  // Keep thinkingLevel valid when switching models
  useEffect(() => {
    if (selectedModel && !selectedModel.thinkingLevels.includes(draft.thinkingLevel)) {
      onChangeDraft({
        ...draft,
        thinkingLevel: selectedModel.defaultThinkingLevel,
      });
    }
  }, [selectedModel, draft, onChangeDraft]);

  const validateBeforeRun = (): string | null => {
    if (!draft.prompt.trim()) {
      return 'Enter a prompt before running.';
    }
    if (draft.maxOutputTokens < 1 || draft.maxOutputTokens > 8192) {
      return 'Maximum output tokens must be between 1 and 8,192.';
    }
    if (selectedModel?.supportsTemperature && (draft.temperature < 0 || draft.temperature > 2)) {
      return 'Temperature must be between 0.0 and 2.0.';
    }
    if (selectedModel?.supportsTopP && (draft.topP < 0 || draft.topP > 1)) {
      return 'Top-P must be between 0.0 and 1.0.';
    }
    return null;
  };

  const handleRun = async () => {
    if (inFlightRef.current) return;

    const validationErr = validateBeforeRun();
    if (validationErr) {
      setErrorBanner({ code: 'VALIDATION_ERROR', message: validationErr });
      onNotify('warning', validationErr);
      return;
    }

    inFlightRef.current = true;
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setIsRunning(true);
    setErrorBanner(null);
    setRating(0);

    const activeExamples =
      draft.technique === 'one-shot'
        ? draft.examples.slice(0, 1).filter((e) => e.input.trim() && e.output.trim())
        : draft.technique === 'few-shot'
          ? draft.examples.filter((e) => e.input.trim() && e.output.trim())
          : [];

    const startedAt = Date.now();

    try {
      const data = await executeGenerate(
        {
          prompt: draft.prompt,
          systemInstruction: draft.systemInstruction,
          technique: draft.technique,
          examples: activeExamples,
          role: draft.technique === 'role-based' ? draft.role : undefined,
          model: selectedModel?.id || draft.model,
          temperature: selectedModel?.supportsTemperature ? draft.temperature : undefined,
          topP: selectedModel?.supportsTopP ? draft.topP : undefined,
          maxOutputTokens: draft.maxOutputTokens,
          thinkingLevel: selectedModel?.supportsThinkingLevel ? draft.thinkingLevel : undefined,
          responseFormat: draft.responseFormat,
          demoMode: settings.demoMode,
        },
        controller.signal
      );

      setResult(data);

      const entryId = `hist_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      setLastEntryId(entryId);

      onRecordHistory({
        id: entryId,
        requestId: data.requestId,
        title: draft.title.trim() || draft.prompt.trim().slice(0, 48),
        category: draft.category || 'Custom Experiment',
        prompt: draft.prompt,
        systemInstruction: draft.systemInstruction,
        technique: draft.technique,
        examples: activeExamples,
        role: draft.technique === 'role-based' ? draft.role : undefined,
        model: data.model,
        requestedModel: data.requestedModel,
        fallbackUsed: data.fallbackUsed,
        fallbackReason: data.fallbackReason,
        temperature: data.appliedConfig.temperature,
        topP: data.appliedConfig.topP,
        maxOutputTokens: draft.maxOutputTokens,
        thinkingLevel: draft.thinkingLevel,
        responseFormat: draft.responseFormat,
        response: data.response,
        status: 'success',
        latencyMs: data.latencyMs,
        usage: data.usage,
        timestamp: data.timestamp,
        isFavorite: false,
        isSimulated: data.isSimulated,
        templateId: draft.templateId,
      });

      onNotify(
        data.isSimulated ? 'info' : 'success',
        data.isSimulated
          ? 'Simulated demo response generated.'
          : `Response received from ${data.model} in ${data.latencyMs} ms.`
      );
    } catch (err) {
      if ((err as Error).name === 'AbortError') {
        setErrorBanner({ code: 'REQUEST_CANCELLED', message: 'Request was stopped by the user.' });
        onNotify('info', 'Generation request stopped.');
      } else {
        const apiErr =
          err instanceof ClientApiError
            ? err
            : new ClientApiError(500, 'NETWORK_ERROR', (err as Error).message || 'Request failed.');

        setErrorBanner({ code: apiErr.code, message: apiErr.message });

        const entryId = `hist_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
        onRecordHistory({
          id: entryId,
          requestId: apiErr.requestId || 'failed',
          title: draft.title.trim() || draft.prompt.trim().slice(0, 48),
          category: draft.category || 'Custom Experiment',
          prompt: draft.prompt,
          systemInstruction: draft.systemInstruction,
          technique: draft.technique,
          examples: activeExamples,
          role: draft.technique === 'role-based' ? draft.role : undefined,
          model: selectedModel?.id || draft.model,
          temperature: selectedModel?.supportsTemperature ? draft.temperature : undefined,
          topP: selectedModel?.supportsTopP ? draft.topP : undefined,
          maxOutputTokens: draft.maxOutputTokens,
          thinkingLevel: draft.thinkingLevel,
          responseFormat: draft.responseFormat,
          response: '',
          status: 'error',
          errorMessage: apiErr.message,
          latencyMs: Math.max(1, Date.now() - startedAt),
          usage: { inputTokens: null, outputTokens: null, totalTokens: null, available: false },
          timestamp: new Date().toISOString(),
          isFavorite: false,
          isSimulated: settings.demoMode,
          templateId: draft.templateId,
        });

        onNotify('error', apiErr.message);
      }
    } finally {
      inFlightRef.current = false;
      setIsRunning(false);
    }
  };

  const handleStop = () => {
    abortRef.current?.abort();
    inFlightRef.current = false;
    setIsRunning(false);
  };

  const handleCopy = async () => {
    if (!result?.response) return;
    try {
      await navigator.clipboard.writeText(result.response);
      setCopied(true);
      onNotify('success', 'Response copied to clipboard.');
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
      copyTimerRef.current = window.setTimeout(() => setCopied(false), 1800);
    } catch {
      onNotify('error', 'Clipboard copy is unavailable in this browser context.');
    }
  };

  const handleDownload = () => {
    if (!result?.response) return;
    const ext = draft.responseFormat === 'json' ? 'json' : 'md';
    const mime = draft.responseFormat === 'json' ? 'application/json' : 'text/markdown';
    const safeName = toSafeExportFilename(draft.title || draft.prompt.slice(0, 48), 'prompt-response');
    downloadTextFile(`${safeName}.${ext}`, result.response, mime);
    onNotify('success', `Downloaded ${safeName}.${ext}`);
  };

  const handleClearPrompt = () => {
    onChangeDraft({ ...draft, prompt: '' });
    setErrorBanner(null);
  };

  const handleAddExample = () => {
    onChangeDraft({
      ...draft,
      examples: [...draft.examples, { input: '', output: '' }],
    });
  };

  const handleUpdateExample = (index: number, field: 'input' | 'output', value: string) => {
    const next = draft.examples.map((ex, idx) => (idx === index ? { ...ex, [field]: value } : ex));
    onChangeDraft({ ...draft, examples: next });
  };

  const handleRemoveExample = (index: number) => {
    onChangeDraft({
      ...draft,
      examples: draft.examples.filter((_, idx) => idx !== index),
    });
  };

  const handleRate = (value: number) => {
    setRating(value);
    if (lastEntryId) {
      onRateHistoryEntry(lastEntryId, value);
      onNotify('success', `Saved ${value}/5 rating to Prompt History.`);
    }
  };

  const showApiKeyMissingWarning = health && !health.apiKeyConfigured && !settings.demoMode;

  return (
    <div className="space-y-5">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-display font-bold tracking-tight text-[#0F172A] dark:text-[#F8FAFC]">
            Prompt Engineering Playground
          </h1>
          <p className="mt-1 text-sm text-[#64748B] dark:text-slate-400">
            Craft prompts, configure prompting techniques and Gemini model controls, and inspect real generation output and token telemetry.
          </p>
        </div>

        <label className="inline-flex items-center gap-2.5 px-3 py-1.5 rounded-lg border border-[#E2E8F0] dark:border-[#253247] bg-white dark:bg-[#111827] text-xs font-medium text-[#0F172A] dark:text-slate-200 cursor-pointer select-none whitespace-nowrap shrink-0">
          <input
            type="checkbox"
            checked={settings.demoMode}
            onChange={(e) => onToggleDemoMode(e.target.checked)}
            className="w-4 h-4 rounded border-slate-300 dark:border-slate-700 accent-[#4F46E5]"
          />
          <span>Demo Mode (Simulated Output)</span>
        </label>
      </div>

      {showApiKeyMissingWarning && (
        <div
          role="alert"
          className="flex items-start gap-3 p-4 rounded-xl border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 text-sm text-amber-900 dark:text-amber-200"
        >
          <AlertTriangle className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold">Server GEMINI_API_KEY configuration required</p>
            <p className="mt-0.5 text-xs leading-relaxed opacity-90">
              Live Gemini requests require <code className="font-mono">GEMINI_API_KEY</code> in your server environment secrets. You can also explicitly enable Demo Mode above to test request formatting with clearly labeled simulated responses.
            </p>
          </div>
        </div>
      )}

      {clientPiiWarnings.length > 0 && (
        <div
          role="alert"
          className="flex items-start gap-3 p-3.5 rounded-xl border border-amber-300 dark:border-amber-800 bg-amber-50/70 dark:bg-amber-950/30 text-xs text-amber-900 dark:text-amber-200"
        >
          <ShieldAlert className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
          <div>
            <span className="font-semibold">Sensitive data notice:</span>{' '}
            {clientPiiWarnings.join(' · ')}. Avoid submitting passwords, private keys, or personal data to external AI APIs.
          </div>
        </div>
      )}

      {/* Split-Screen Workspace */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left Panel: Prompt Composer + Configuration */}
        <div className="xl:col-span-7 space-y-5">
          <div className="rounded-xl border border-[#E2E8F0] dark:border-[#253247] bg-white dark:bg-[#111827] p-5 space-y-4 shadow-2xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="prompt-title"
                  className="block text-xs font-medium text-[#0F172A] dark:text-slate-300 mb-1.5"
                >
                  Prompt Title
                </label>
                <input
                  id="prompt-title"
                  type="text"
                  value={draft.title}
                  onChange={(e) => onChangeDraft({ ...draft, title: e.target.value })}
                  placeholder="e.g., Technical Article Summarizer"
                  className="w-full px-3 py-2 text-sm rounded-lg border border-[#E2E8F0] dark:border-[#253247] bg-[#F8FAFC] dark:bg-[#0B1120] text-[#0F172A] dark:text-[#F8FAFC]"
                />
              </div>

              <div>
                <label
                  htmlFor="prompt-category"
                  className="block text-xs font-medium text-[#0F172A] dark:text-slate-300 mb-1.5"
                >
                  Category
                </label>
                <select
                  id="prompt-category"
                  value={draft.category}
                  onChange={(e) => onChangeDraft({ ...draft, category: e.target.value })}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-[#E2E8F0] dark:border-[#253247] bg-[#F8FAFC] dark:bg-[#0B1120] text-[#0F172A] dark:text-[#F8FAFC]"
                >
                  <option value="Custom Experiment">Custom Experiment</option>
                  <option value="Summarization">Summarization</option>
                  <option value="Translation">Translation</option>
                  <option value="Code Generation">Code Generation</option>
                  <option value="Question and Answer">Question and Answer</option>
                </select>
              </div>
            </div>

            {/* Technique Selector */}
            <div>
              <span className="block text-xs font-medium text-[#0F172A] dark:text-slate-300 mb-1.5">
                Prompting Technique
              </span>
              <div className="flex flex-wrap gap-1.5 p-1 rounded-lg bg-[#F8FAFC] dark:bg-[#0B1120] border border-[#E2E8F0] dark:border-[#253247]">
                {TECHNIQUE_OPTIONS.map((opt) => {
                  const active = draft.technique === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        let nextExamples = draft.examples;
                        if (opt.id === 'one-shot' && nextExamples.length === 0) {
                          nextExamples = [{ input: '', output: '' }];
                        } else if (opt.id === 'few-shot' && nextExamples.length < 2) {
                          nextExamples = [
                            ...(nextExamples.length ? nextExamples : [{ input: '', output: '' }]),
                            { input: '', output: '' },
                          ];
                        }
                        onChangeDraft({ ...draft, technique: opt.id, examples: nextExamples });
                      }}
                      className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                        active
                          ? 'bg-white dark:bg-[#111827] text-[#4F46E5] dark:text-[#818CF8] shadow-xs border border-[#E2E8F0] dark:border-[#253247]'
                          : 'text-[#64748B] dark:text-slate-400 hover:text-[#0F172A] dark:hover:text-[#F8FAFC]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Role selector for Role-Based */}
            {draft.technique === 'role-based' && (
              <div className="pt-3 border-t border-[#E2E8F0] dark:border-[#253247] space-y-2.5">
                <label
                  htmlFor="role-select"
                  className="block text-xs font-medium text-[#0F172A] dark:text-slate-300"
                >
                  AI Persona
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {ROLE_PRESETS.map((persona) => (
                    <button
                      key={persona}
                      type="button"
                      onClick={() => onChangeDraft({ ...draft, role: persona })}
                      className={`px-2.5 py-1.5 rounded-md text-xs font-medium border transition-colors whitespace-nowrap shrink-0 ${
                        draft.role === persona
                          ? 'border-[#4F46E5] dark:border-[#818CF8] bg-[#4F46E5]/10 dark:bg-[#818CF8]/15 text-[#4F46E5] dark:text-[#818CF8]'
                          : 'border-[#E2E8F0] dark:border-[#253247] text-[#64748B] dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                      }`}
                    >
                      {persona}
                    </button>
                  ))}
                </div>
                <input
                  id="role-select"
                  type="text"
                  value={draft.role}
                  onChange={(e) => onChangeDraft({ ...draft, role: e.target.value })}
                  placeholder="Or type a custom persona..."
                  className="w-full px-3 py-2 text-sm rounded-lg border border-[#E2E8F0] dark:border-[#253247] bg-[#F8FAFC] dark:bg-[#0B1120] text-[#0F172A] dark:text-[#F8FAFC]"
                />
              </div>
            )}

            {/* Dynamic Examples Builder */}
            {(draft.technique === 'one-shot' || draft.technique === 'few-shot') && (
              <div className="pt-3 border-t border-[#E2E8F0] dark:border-[#253247] space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-[#0F172A] dark:text-slate-300">
                    {draft.technique === 'one-shot'
                      ? 'One-Shot Demonstration Example'
                      : `Few-Shot Examples (${draft.examples.length})`}
                  </span>
                  {draft.technique === 'few-shot' && draft.examples.length < 10 && (
                    <button
                      type="button"
                      onClick={handleAddExample}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium text-[#4F46E5] dark:text-[#818CF8] hover:bg-[#4F46E5]/10 transition-colors whitespace-nowrap"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add Example</span>
                    </button>
                  )}
                </div>

                {(draft.technique === 'one-shot' ? draft.examples.slice(0, 1) : draft.examples).map(
                  (example, idx) => (
                    <div
                      key={idx}
                      className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pb-3 border-b border-[#E2E8F0]/70 dark:border-[#253247]/70 last:border-b-0 last:pb-0"
                    >
                      <div>
                        <label className="block text-[11px] text-[#64748B] dark:text-slate-400 mb-1">
                          Example {idx + 1} Input
                        </label>
                        <textarea
                          rows={2}
                          value={example.input}
                          onChange={(e) => handleUpdateExample(idx, 'input', e.target.value)}
                          placeholder="Sample input..."
                          className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[#E2E8F0] dark:border-[#253247] bg-[#F8FAFC] dark:bg-[#0B1120] text-[#0F172A] dark:text-[#F8FAFC]"
                        />
                      </div>
                      <div className="relative">
                        <div className="flex items-center justify-between mb-1">
                          <label className="block text-[11px] text-[#64748B] dark:text-slate-400">
                            Example {idx + 1} Output
                          </label>
                          {draft.technique === 'few-shot' && draft.examples.length > 1 && (
                            <button
                              type="button"
                              onClick={() => handleRemoveExample(idx)}
                              aria-label={`Remove example ${idx + 1}`}
                              className="text-[#64748B] hover:text-rose-600 transition-colors"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                        <textarea
                          rows={2}
                          value={example.output}
                          onChange={(e) => handleUpdateExample(idx, 'output', e.target.value)}
                          placeholder="Desired output..."
                          className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[#E2E8F0] dark:border-[#253247] bg-[#F8FAFC] dark:bg-[#0B1120] text-[#0F172A] dark:text-[#F8FAFC]"
                        />
                      </div>
                    </div>
                  )
                )}
              </div>
            )}

            {draft.technique === 'step-by-step' && (
              <p className="text-xs text-[#64748B] dark:text-slate-400 pt-2.5 border-t border-[#E2E8F0] dark:border-[#253247]">
                Chain-of-Thought-Inspired mode asks the model to present concise Assumptions, Step-by-Step Analysis, and a Final Answer without requesting private internal reasoning.
              </p>
            )}

            {/* System Instructions */}
            <div>
              <label
                htmlFor="system-instructions"
                className="block text-xs font-medium text-[#0F172A] dark:text-slate-300 mb-1.5"
              >
                System Instructions
              </label>
              <textarea
                id="system-instructions"
                rows={3}
                value={draft.systemInstruction}
                onChange={(e) => onChangeDraft({ ...draft, systemInstruction: e.target.value })}
                placeholder="Define persona, tone, formatting rules, or safety boundaries..."
                className="w-full px-3 py-2 text-sm rounded-lg border border-[#E2E8F0] dark:border-[#253247] bg-[#F8FAFC] dark:bg-[#0B1120] text-[#0F172A] dark:text-[#F8FAFC]"
              />
            </div>

            {/* User Prompt Editor */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label
                  htmlFor="user-prompt"
                  className="block text-xs font-medium text-[#0F172A] dark:text-slate-300"
                >
                  User Prompt
                </label>
                <div className="flex items-center gap-3 text-xs text-[#64748B] dark:text-slate-400">
                  <span className="hidden sm:inline">Ctrl/Cmd + Enter to run</span>
                  <span className="font-mono tabular-nums">
                    {draft.prompt.length.toLocaleString()} / 16,000 chars
                  </span>
                </div>
              </div>
              <textarea
                id="user-prompt"
                rows={7}
                value={draft.prompt}
                onChange={(e) => onChangeDraft({ ...draft, prompt: e.target.value })}
                onKeyDown={(e) => {
                  if ((e.metaKey || e.ctrlKey) && e.key === 'Enter' && !isRunning) {
                    e.preventDefault();
                    void handleRun();
                  }
                }}
                placeholder="Write your prompt instruction here..."
                className="w-full px-3.5 py-2.5 text-sm font-mono leading-relaxed rounded-lg border border-[#E2E8F0] dark:border-[#253247] bg-[#F8FAFC] dark:bg-[#0B1120] text-[#0F172A] dark:text-[#F8FAFC]"
              />
            </div>

            {/* Action Toolbar */}
            <div className="pt-3 border-t border-[#E2E8F0] dark:border-[#253247] flex flex-wrap items-center justify-between gap-2.5">
              <div className="flex flex-wrap items-center gap-2">
                {!isRunning ? (
                  <button
                    type="button"
                    onClick={handleRun}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#4F46E5] hover:bg-[#4338CA] dark:bg-[#6366F1] dark:hover:bg-[#4F46E5] text-white text-sm font-medium shadow-xs transition-colors whitespace-nowrap shrink-0"
                  >
                    <Play className="w-4 h-4" />
                    <span>Run Prompt</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleStop}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-sm font-medium transition-colors whitespace-nowrap shrink-0"
                  >
                    <Square className="w-4 h-4" />
                    <span>Stop Request</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={handleRun}
                  disabled={isRunning || !draft.prompt.trim()}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#E2E8F0] dark:border-[#253247] bg-white dark:bg-[#0B1120] text-[#0F172A] dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-medium disabled:opacity-40 transition-colors whitespace-nowrap shrink-0"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Regenerate</span>
                </button>

                <button
                  type="button"
                  onClick={() => onSaveAsTemplate(draft)}
                  disabled={!draft.prompt.trim()}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#E2E8F0] dark:border-[#253247] bg-white dark:bg-[#0B1120] text-[#0F172A] dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-medium disabled:opacity-40 transition-colors whitespace-nowrap shrink-0"
                >
                  <BookmarkPlus className="w-3.5 h-3.5" />
                  <span>Save Prompt</span>
                </button>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleClearPrompt}
                  disabled={!draft.prompt}
                  className="inline-flex items-center gap-1.5 px-2.5 py-2 rounded-lg border border-[#E2E8F0] dark:border-[#253247] text-[#64748B] dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-medium disabled:opacity-40 transition-colors whitespace-nowrap shrink-0"
                >
                  <Eraser className="w-3.5 h-3.5" />
                  <span>Clear</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onResetDraft();
                    setResult(null);
                    setErrorBanner(null);
                    setRating(0);
                  }}
                  className="inline-flex items-center gap-1.5 px-2.5 py-2 rounded-lg border border-[#E2E8F0] dark:border-[#253247] text-[#64748B] dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-medium transition-colors whitespace-nowrap shrink-0"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reset</span>
                </button>
              </div>
            </div>
          </div>

          {/* Model & Generation Configuration Panel */}
          <div className="rounded-xl border border-[#E2E8F0] dark:border-[#253247] bg-white dark:bg-[#111827] shadow-2xs overflow-hidden">
            <button
              type="button"
              onClick={() => setShowConfig((v) => !v)}
              aria-expanded={showConfig}
              className="w-full flex items-center justify-between px-5 py-3.5 text-left hover:bg-[#F8FAFC] dark:hover:bg-slate-800/40 transition-colors"
            >
              <div className="flex items-center gap-2">
                <SlidersHorizontal className="w-4 h-4 text-[#4F46E5] dark:text-[#818CF8]" />
                <span className="font-display font-semibold text-sm text-[#0F172A] dark:text-[#F8FAFC]">
                  Model & Generation Configuration
                </span>
                <span className="hidden sm:inline text-xs font-mono text-[#64748B] dark:text-slate-400">
                  · {draft.model} · {draft.responseFormat}
                </span>
              </div>
              {showConfig ? (
                <ChevronUp className="w-4 h-4 text-[#64748B]" />
              ) : (
                <ChevronDown className="w-4 h-4 text-[#64748B]" />
              )}
            </button>

            {showConfig && (
              <div className="px-5 pb-5 pt-2 border-t border-[#E2E8F0] dark:border-[#253247] space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label
                      htmlFor="model-select"
                      className="block text-xs font-medium text-[#0F172A] dark:text-slate-300 mb-1.5"
                    >
                      Model
                    </label>
                    <select
                      id="model-select"
                      value={draft.model}
                      onChange={(e) => onChangeDraft({ ...draft, model: e.target.value })}
                      className="w-full px-3 py-2 text-sm rounded-lg border border-[#E2E8F0] dark:border-[#253247] bg-[#F8FAFC] dark:bg-[#0B1120] text-[#0F172A] dark:text-[#F8FAFC]"
                    >
                      {models.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.label} ({m.id})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="format-select"
                      className="block text-xs font-medium text-[#0F172A] dark:text-slate-300 mb-1.5"
                    >
                      Response Format
                    </label>
                    <select
                      id="format-select"
                      value={draft.responseFormat}
                      onChange={(e) =>
                        onChangeDraft({ ...draft, responseFormat: e.target.value as ResponseFormat })
                      }
                      className="w-full px-3 py-2 text-sm rounded-lg border border-[#E2E8F0] dark:border-[#253247] bg-[#F8FAFC] dark:bg-[#0B1120] text-[#0F172A] dark:text-[#F8FAFC]"
                    >
                      <option value="markdown">Markdown</option>
                      <option value="text">Plain Text</option>
                      <option value="json">Structured JSON</option>
                      <option value="bullet-points">Bullet Points</option>
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="thinking-select"
                      className="block text-xs font-medium text-[#0F172A] dark:text-slate-300 mb-1.5"
                    >
                      Thinking Level
                    </label>
                    <select
                      id="thinking-select"
                      value={draft.thinkingLevel}
                      onChange={(e) =>
                        onChangeDraft({
                          ...draft,
                          thinkingLevel: e.target.value as ThinkingLevelName,
                        })
                      }
                      className="w-full px-3 py-2 text-sm rounded-lg border border-[#E2E8F0] dark:border-[#253247] bg-[#F8FAFC] dark:bg-[#0B1120] text-[#0F172A] dark:text-[#F8FAFC]"
                    >
                      {(selectedModel?.thinkingLevels || ['LOW', 'MEDIUM', 'HIGH']).map((lvl) => (
                        <option key={lvl} value={lvl}>
                          {lvl}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <div className="flex items-center justify-between text-xs mb-1">
                      <label
                        htmlFor="temp-range"
                        className="font-medium text-[#0F172A] dark:text-slate-300"
                      >
                        Temperature
                      </label>
                      <span className="font-mono tabular-nums text-[#64748B] dark:text-slate-400">
                        {selectedModel?.supportsTemperature ? draft.temperature.toFixed(2) : 'Auto'}
                      </span>
                    </div>
                    <input
                      id="temp-range"
                      type="range"
                      min={0}
                      max={2}
                      step={0.05}
                      disabled={!selectedModel?.supportsTemperature}
                      value={draft.temperature}
                      onChange={(e) =>
                        onChangeDraft({ ...draft, temperature: Number(e.target.value) })
                      }
                      className="w-full accent-[#4F46E5] disabled:opacity-40"
                    />
                  </div>

                  <div>
                    <div className="flex items-center justify-between text-xs mb-1">
                      <label
                        htmlFor="topp-range"
                        className="font-medium text-[#0F172A] dark:text-slate-300"
                      >
                        Top-P
                      </label>
                      <span className="font-mono tabular-nums text-[#64748B] dark:text-slate-400">
                        {selectedModel?.supportsTopP ? draft.topP.toFixed(2) : 'Auto'}
                      </span>
                    </div>
                    <input
                      id="topp-range"
                      type="range"
                      min={0}
                      max={1}
                      step={0.05}
                      disabled={!selectedModel?.supportsTopP}
                      value={draft.topP}
                      onChange={(e) => onChangeDraft({ ...draft, topP: Number(e.target.value) })}
                      className="w-full accent-[#4F46E5] disabled:opacity-40"
                    />
                  </div>

                  <div>
                    <div className="flex items-center justify-between text-xs mb-1">
                      <label
                        htmlFor="max-tokens"
                        className="font-medium text-[#0F172A] dark:text-slate-300"
                      >
                        Max Output Tokens
                      </label>
                      <span className="font-mono tabular-nums text-[#64748B] dark:text-slate-400">
                        {draft.maxOutputTokens}
                      </span>
                    </div>
                    <input
                      id="max-tokens"
                      type="number"
                      min={1}
                      max={8192}
                      step={64}
                      value={draft.maxOutputTokens}
                      onChange={(e) =>
                        onChangeDraft({
                          ...draft,
                          maxOutputTokens: Math.max(1, Math.min(8192, Number(e.target.value) || 1)),
                        })
                      }
                      className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums rounded-lg border border-[#E2E8F0] dark:border-[#253247] bg-[#F8FAFC] dark:bg-[#0B1120] text-[#0F172A] dark:text-[#F8FAFC]"
                    />
                  </div>
                </div>

                {selectedModel?.parameterNote && (
                  <p className="text-xs text-[#64748B] dark:text-slate-400 bg-[#F8FAFC] dark:bg-[#0B1120] rounded-lg px-3 py-2 border border-[#E2E8F0] dark:border-[#253247]">
                    <span className="font-medium text-[#0F172A] dark:text-slate-200">
                      Model compatibility note:
                    </span>{' '}
                    {selectedModel.parameterNote}
                  </p>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Right Panel: Response Output & Real Telemetry */}
        <div className="xl:col-span-5">
          <div className="rounded-xl border border-[#E2E8F0] dark:border-[#253247] bg-white dark:bg-[#111827] flex flex-col min-h-[560px] shadow-2xs overflow-hidden">
            <div className="flex items-center justify-between gap-2 px-5 py-3.5 border-b border-[#E2E8F0] dark:border-[#253247]">
              <div className="min-w-0">
                <h2 className="font-display font-semibold text-sm text-[#0F172A] dark:text-[#F8FAFC]">
                  Model Response
                </h2>
                <p className="text-xs text-[#64748B] dark:text-slate-400 truncate">
                  {result
                    ? `${result.model}${result.fallbackUsed ? ` (fallback)` : ''} · ${result.technique} · ${result.isSimulated ? 'Simulated' : 'Live Gemini API'}`
                    : 'Ready to execute'}
                </p>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={handleCopy}
                  disabled={!result?.response}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#E2E8F0] dark:border-[#253247] text-xs font-medium text-[#0F172A] dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40 transition-colors whitespace-nowrap"
                >
                  {copied ? (
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                  <span>{copied ? 'Copied' : 'Copy'}</span>
                </button>
                <button
                  type="button"
                  onClick={handleDownload}
                  disabled={!result?.response}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#E2E8F0] dark:border-[#253247] text-xs font-medium text-[#0F172A] dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40 transition-colors whitespace-nowrap"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Download</span>
                </button>
                <button
                  type="button"
                  onClick={() => setFullscreenOpen(true)}
                  disabled={!result?.response}
                  aria-label="Open response in fullscreen view"
                  title="Fullscreen view"
                  className="p-1.5 rounded-lg border border-[#E2E8F0] dark:border-[#253247] text-[#64748B] dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40 transition-colors"
                >
                  <Maximize2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Output Body */}
            <div className="flex-1 p-5 overflow-y-auto max-h-[620px]">
              {isRunning && (
                <div className="space-y-3 animate-pulse" aria-label="Generating response">
                  <div className="h-4 bg-slate-200 dark:bg-slate-800 rounded w-3/4" />
                  <div className="h-4 bg-slate-200 dark:bg-slate-800 rounded w-full" />
                  <div className="h-4 bg-slate-200 dark:bg-slate-800 rounded w-5/6" />
                  <div className="h-28 bg-slate-100 dark:bg-slate-800/70 rounded-lg w-full mt-4" />
                </div>
              )}

              {!isRunning && errorBanner && (
                <div
                  role="alert"
                  className="p-4 rounded-xl border border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/40 text-sm text-rose-900 dark:text-rose-200 space-y-1"
                >
                  <p className="font-semibold">Request Failed ({errorBanner.code})</p>
                  <p className="text-xs leading-relaxed">{errorBanner.message}</p>
                </div>
              )}

              {!isRunning && !errorBanner && !result && (
                <div className="h-full min-h-[340px] flex flex-col items-center justify-center text-center px-6">
                  <p className="font-display font-semibold text-base text-[#0F172A] dark:text-slate-200">
                    No response yet
                  </p>
                  <p className="mt-1.5 text-xs text-[#64748B] dark:text-slate-400 max-w-xs leading-relaxed">
                    Write a prompt on the left or load one from the Prompt Library, then click Run Prompt (or press Ctrl/Cmd+Enter) to receive a real Gemini response.
                  </p>
                </div>
              )}

              {!isRunning && result && (
                <div className="space-y-4">
                  {result.isSimulated && (
                    <div className="p-3 rounded-lg border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 text-xs text-amber-900 dark:text-amber-200">
                      Simulated Demo Response — Demo Mode is enabled and no live Gemini API call was executed.
                    </div>
                  )}

                  {result.fallbackUsed && result.fallbackReason && (
                    <div className="p-3 rounded-lg border border-[#4F46E5]/30 dark:border-[#818CF8]/30 bg-[#4F46E5]/5 dark:bg-[#818CF8]/10 text-xs text-[#0F172A] dark:text-slate-200">
                      <span className="font-semibold text-[#4F46E5] dark:text-[#818CF8]">
                        Model Fallback Applied:
                      </span>{' '}
                      Requested <code className="font-mono">{result.requestedModel}</code>, generated by{' '}
                      <code className="font-mono">{result.model}</code>. {result.fallbackReason}
                    </div>
                  )}

                  {result.warnings.filter((w) => w !== result.fallbackReason).length > 0 &&
                    !result.isSimulated && (
                      <div className="p-3 rounded-lg border border-amber-200 dark:border-amber-900 bg-amber-50/70 dark:bg-amber-950/30 text-xs text-amber-900 dark:text-amber-200">
                        <span className="font-medium">Privacy Warning:</span>{' '}
                        {result.warnings.filter((w) => w !== result.fallbackReason).join(' · ')}
                      </div>
                    )}

                  {draft.responseFormat === 'json' ? (
                    <pre className="p-4 rounded-xl border border-[#253247] bg-[#0B1120] text-slate-100 text-xs font-mono overflow-x-auto leading-relaxed">
                      <code>{result.response}</code>
                    </pre>
                  ) : (
                    <MarkdownRenderer content={result.response} />
                  )}
                </div>
              )}
            </div>

            {/* Execution Metrics Footer */}
            {result && (
              <div className="px-5 py-3.5 border-t border-[#E2E8F0] dark:border-[#253247] bg-[#F8FAFC] dark:bg-[#0B1120] space-y-3">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                  <div>
                    <span className="block text-[#64748B] dark:text-slate-400">Latency</span>
                    <span className="font-mono tabular-nums font-medium text-[#0F172A] dark:text-[#F8FAFC]">
                      {result.latencyMs} ms
                    </span>
                  </div>
                  <div>
                    <span className="block text-[#64748B] dark:text-slate-400">Input Tokens</span>
                    <span className="font-mono tabular-nums font-medium text-[#0F172A] dark:text-[#F8FAFC]">
                      {result.usage.inputTokens !== null
                        ? result.usage.inputTokens.toLocaleString()
                        : 'Unavailable'}
                    </span>
                  </div>
                  <div>
                    <span className="block text-[#64748B] dark:text-slate-400">Output Tokens</span>
                    <span className="font-mono tabular-nums font-medium text-[#0F172A] dark:text-[#F8FAFC]">
                      {result.usage.outputTokens !== null
                        ? result.usage.outputTokens.toLocaleString()
                        : 'Unavailable'}
                    </span>
                  </div>
                  <div>
                    <span className="block text-[#64748B] dark:text-slate-400">Total Tokens</span>
                    <span className="font-mono tabular-nums font-medium text-[#0F172A] dark:text-[#F8FAFC]">
                      {result.usage.totalTokens !== null
                        ? result.usage.totalTokens.toLocaleString()
                        : 'Unavailable'}
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#E2E8F0] dark:border-[#253247] text-xs text-[#64748B] dark:text-slate-400">
                  <div className="flex flex-wrap items-center gap-2 font-mono tabular-nums">
                    <span className="text-emerald-700 dark:text-emerald-400 font-medium">
                      Status: Success
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{new Date(result.timestamp).toLocaleTimeString()}</span>
                  </div>

                  <div className="flex items-center gap-1" aria-label="Rate response quality">
                    <span className="mr-1">Rate:</span>
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => handleRate(star)}
                        aria-label={`Rate ${star} out of 5`}
                        className="p-0.5 text-slate-400 hover:text-amber-500 transition-colors"
                      >
                        <Star
                          className={`w-3.5 h-3.5 ${
                            star <= rating ? 'fill-amber-500 text-amber-500' : ''
                          }`}
                        />
                      </button>
                    ))}
                  </div>
                </div>

                <p className="text-[11px] text-[#64748B] dark:text-slate-400 leading-relaxed">
                  AI-generated output may contain inaccuracies. Independently verify factual, legal, or code claims before relying on them in production.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Fullscreen Response Modal */}
      {fullscreenOpen && result && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="fullscreen-response-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-[#0B1120]/70 backdrop-blur-[2px]"
        >
          <div className="w-full max-w-5xl h-[88vh] rounded-xl border border-[#E2E8F0] dark:border-[#253247] bg-white dark:bg-[#111827] shadow-2xl flex flex-col overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 border-b border-[#E2E8F0] dark:border-[#253247]">
              <div className="min-w-0">
                <h2
                  id="fullscreen-response-title"
                  className="font-display font-semibold text-base text-[#0F172A] dark:text-[#F8FAFC] truncate"
                >
                  {draft.title.trim() || 'Model Response'}
                </h2>
                <p className="text-xs font-mono text-[#64748B] dark:text-slate-400">
                  {result.model} · {result.technique} · {result.latencyMs} ms · Tokens:{' '}
                  {result.usage.totalTokens ?? 'Unavailable'}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={handleCopy}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E2E8F0] dark:border-[#253247] text-xs font-medium text-[#0F172A] dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
                >
                  {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copied ? 'Copied' : 'Copy'}</span>
                </button>
                <button
                  type="button"
                  onClick={handleDownload}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E2E8F0] dark:border-[#253247] text-xs font-medium text-[#0F172A] dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download</span>
                </button>
                <button
                  type="button"
                  onClick={() => setFullscreenOpen(false)}
                  aria-label="Close fullscreen view"
                  className="p-1.5 rounded-lg text-[#64748B] hover:bg-slate-100 dark:hover:bg-slate-800 dark:text-slate-300"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
            <div className="flex-1 overflow-y-auto p-6">
              {draft.responseFormat === 'json' ? (
                <pre className="p-4 rounded-xl border border-[#253247] bg-[#0B1120] text-slate-100 text-xs font-mono overflow-x-auto leading-relaxed">
                  <code>{result.response}</code>
                </pre>
              ) : (
                <MarkdownRenderer content={result.response} />
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
