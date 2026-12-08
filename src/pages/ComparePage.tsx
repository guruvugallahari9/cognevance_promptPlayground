import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckSquare,
  Download,
  Play,
  Scale,
  Square,
  Star,
} from 'lucide-react';
import { MarkdownRenderer } from '../components/MarkdownRenderer.tsx';
import { ClientApiError, executeCompare, executeEvaluate } from '../services/apiClient.ts';
import type {
  AppSettings,
  ComparisonExperimentPreset,
  ComparisonRecord,
  PromptExample,
  PromptTechnique,
  ResponseFormat,
  SupportedModel,
} from '../types/index.ts';
import {
  comparisonToCsv,
  comparisonToMarkdown,
  downloadTextFile,
  toSafeExportFilename,
} from '../utils/exportUtils.ts';

interface ComparePageProps {
  presets: ComparisonExperimentPreset[];
  models: SupportedModel[];
  settings: AppSettings;
  savedComparisons: ComparisonRecord[];
  onSaveComparison: (record: ComparisonRecord) => void;
  onUpdateComparison: (record: ComparisonRecord) => void;
  onNotify: (type: 'success' | 'error' | 'info' | 'warning', message: string) => void;
}

const ALL_TECHNIQUES: Array<{ id: PromptTechnique; label: string }> = [
  { id: 'zero-shot', label: 'Zero-Shot' },
  { id: 'one-shot', label: 'One-Shot' },
  { id: 'few-shot', label: 'Few-Shot' },
  { id: 'role-based', label: 'Role-Based' },
  { id: 'step-by-step', label: 'Step-by-Step' },
];

export function ComparePage({
  presets,
  models,
  settings,
  savedComparisons,
  onSaveComparison,
  onUpdateComparison,
  onNotify,
}: ComparePageProps) {
  const [title, setTitle] = useState(presets[0]?.title || 'Prompt Technique Comparison');
  const [category, setCategory] = useState(presets[0]?.category || 'Summarization');
  const [task, setTask] = useState(presets[0]?.task || '');
  const [systemInstruction, setSystemInstruction] = useState(presets[0]?.systemInstruction || '');
  const [selectedTechniques, setSelectedTechniques] = useState<PromptTechnique[]>(
    presets[0]?.techniques || ['zero-shot', 'role-based', 'step-by-step']
  );
  const [examples, setExamples] = useState<PromptExample[]>(presets[0]?.examples || []);
  const [role, setRole] = useState('Software Engineer');
  const [modelId, setModelId] = useState(settings.defaultModel || models[0]?.id || 'gemini-4-hydrogen');
  const [responseFormat, setResponseFormat] = useState<ResponseFormat>(
    presets[0]?.responseFormat || 'markdown'
  );
  const [temperature, setTemperature] = useState(settings.defaultTemperature);
  const [maxOutputTokens, setMaxOutputTokens] = useState(settings.defaultMaxOutputTokens);

  const [isRunning, setIsRunning] = useState(false);
  const [isEvaluating, setIsEvaluating] = useState(false);
  const [activeRecordId, setActiveRecordId] = useState<string | null>(
    savedComparisons[0]?.id || null
  );
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const inFlightRef = useRef(false);
  const evalInFlightRef = useRef(false);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const activeRecord = useMemo(
    () => savedComparisons.find((rec) => rec.id === activeRecordId) || savedComparisons[0] || null,
    [savedComparisons, activeRecordId]
  );

  const distinctModelsInActive = useMemo(() => {
    if (!activeRecord) return [];
    return Array.from(
      new Set(activeRecord.results.filter((r) => r.success).map((r) => r.model))
    );
  }, [activeRecord]);

  const hasModelMismatch = distinctModelsInActive.length > 1;

  const selectedModel = useMemo(
    () => models.find((m) => m.id === modelId) || models[0],
    [models, modelId]
  );

  const handleLoadPreset = (preset: ComparisonExperimentPreset) => {
    setTitle(preset.title);
    setCategory(preset.category);
    setTask(preset.task);
    setSystemInstruction(preset.systemInstruction);
    setSelectedTechniques(preset.techniques);
    setExamples(preset.examples || []);
    setResponseFormat(preset.responseFormat);
    onNotify('info', `Loaded experiment: ${preset.title}`);
  };

  const toggleTechnique = (tech: PromptTechnique) => {
    setSelectedTechniques((prev) =>
      prev.includes(tech) ? prev.filter((item) => item !== tech) : [...prev, tech]
    );
  };

  const handleRunComparison = async () => {
    if (inFlightRef.current) return;
    if (!task.trim()) {
      onNotify('warning', 'Enter a shared task before running a comparison.');
      return;
    }
    if (selectedTechniques.length < 2) {
      onNotify('warning', 'Select at least 2 prompting techniques to compare.');
      return;
    }

    inFlightRef.current = true;
    setIsRunning(true);
    setErrorMsg(null);

    try {
      const response = await executeCompare({
        task,
        systemInstruction,
        techniques: selectedTechniques,
        examples,
        role,
        model: modelId,
        temperature: selectedModel?.supportsTemperature ? temperature : undefined,
        maxOutputTokens,
        responseFormat,
        demoMode: settings.demoMode,
      });

      if (!mountedRef.current) return;

      const newRecord: ComparisonRecord = {
        id: `cmp_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        title: title.trim() || 'Untitled Comparison',
        category,
        task,
        model: response.model,
        requestedModel: response.requestedModel,
        fallbackUsed: response.fallbackUsed,
        timestamp: response.timestamp,
        totalLatencyMs: response.totalLatencyMs,
        results: response.results.map((r) => ({
          ...r,
          observations: '',
        })),
      };

      onSaveComparison(newRecord);
      setActiveRecordId(newRecord.id);
      onNotify(
        'success',
        `Comparison finished across ${response.results.length} techniques in ${response.totalLatencyMs} ms.`
      );
    } catch (err) {
      if (!mountedRef.current) return;
      const message =
        err instanceof ClientApiError ? err.message : (err as Error).message || 'Comparison failed.';
      setErrorMsg(message);
      onNotify('error', message);
    } finally {
      inFlightRef.current = false;
      if (mountedRef.current) setIsRunning(false);
    }
  };

  const handleUpdateResultField = (
    technique: PromptTechnique,
    patch: Partial<{
      userRating: number;
      relevanceScore: number;
      formattingScore: number;
      observations: string;
    }>
  ) => {
    if (!activeRecord) return;
    const updated: ComparisonRecord = {
      ...activeRecord,
      results: activeRecord.results.map((item) =>
        item.technique === technique ? { ...item, ...patch } : item
      ),
    };
    onUpdateComparison(updated);
  };

  const handleRunAiEvaluation = async () => {
    if (!activeRecord || evalInFlightRef.current) return;
    const successful = activeRecord.results.filter((r) => r.success && r.response);
    if (successful.length < 2) {
      onNotify('warning', 'At least 2 successful outputs are required for automated assessment.');
      return;
    }

    evalInFlightRef.current = true;
    setIsEvaluating(true);
    try {
      const evalRes = await executeEvaluate({
        task: activeRecord.task,
        model: activeRecord.model,
        demoMode: settings.demoMode,
        results: successful.map((r) => ({
          technique: r.technique,
          output: r.response || '',
          latencyMs: r.latencyMs,
        })),
      });

      if (!mountedRef.current) return;

      onUpdateComparison({
        ...activeRecord,
        aiEvaluation: {
          ...evalRes.evaluation,
          notice: evalRes.automatedAssessmentNotice,
        },
      });
      onNotify('success', 'Automated AI-assisted assessment completed.');
    } catch (err) {
      if (!mountedRef.current) return;
      const msg = err instanceof ClientApiError ? err.message : 'Automated evaluation failed.';
      onNotify('error', msg);
    } finally {
      evalInFlightRef.current = false;
      if (mountedRef.current) setIsEvaluating(false);
    }
  };

  const handleExport = (format: 'json' | 'csv' | 'md') => {
    if (!activeRecord) return;
    const baseName = toSafeExportFilename(activeRecord.title, 'comparison');
    if (format === 'json') {
      downloadTextFile(
        `${baseName}.json`,
        JSON.stringify(activeRecord, null, 2),
        'application/json'
      );
    } else if (format === 'csv') {
      downloadTextFile(`${baseName}.csv`, comparisonToCsv(activeRecord), 'text/csv;charset=utf-8');
    } else {
      downloadTextFile(`${baseName}.md`, comparisonToMarkdown(activeRecord), 'text/markdown');
    }
    onNotify('success', `Exported ${baseName}.${format}`);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-display font-bold tracking-tight text-[#0F172A] dark:text-[#F8FAFC]">
          Compare Responses
        </h1>
        <p className="mt-1 text-sm text-[#64748B] dark:text-slate-400">
          Run the same task and model across multiple prompting techniques side by side, inspect model fairness and latency, record human observations, and export reports.
        </p>
      </div>

      {/* 5 Predefined Comparison Experiments */}
      <div className="rounded-xl border border-[#E2E8F0] dark:border-[#253247] bg-white dark:bg-[#111827] p-4 space-y-2.5 shadow-2xs">
        <span className="text-xs font-semibold text-[#0F172A] dark:text-slate-200">
          Predefined Comparison Experiments ({presets.length})
        </span>
        <div className="flex flex-wrap gap-2">
          {presets.map((preset) => {
            const isSelected = title === preset.title;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => handleLoadPreset(preset)}
                className={`px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  isSelected
                    ? 'border-[#4F46E5] dark:border-[#818CF8] bg-[#4F46E5]/10 dark:bg-[#818CF8]/15 text-[#4F46E5] dark:text-[#818CF8]'
                    : 'border-[#E2E8F0] dark:border-[#253247] text-[#0F172A] dark:text-slate-200 hover:bg-[#F8FAFC] dark:hover:bg-slate-800'
                }`}
              >
                {preset.category}: {preset.title}
              </button>
            );
          })}
        </div>
      </div>

      {/* Experiment Configuration */}
      <div className="rounded-xl border border-[#E2E8F0] dark:border-[#253247] bg-white dark:bg-[#111827] p-5 space-y-4 shadow-2xs">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-medium text-[#0F172A] dark:text-slate-300 mb-1.5">
              Experiment Title
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-lg border border-[#E2E8F0] dark:border-[#253247] bg-[#F8FAFC] dark:bg-[#0B1120] text-[#0F172A] dark:text-[#F8FAFC]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#0F172A] dark:text-slate-300 mb-1.5">
              Shared Model
            </label>
            <select
              value={modelId}
              onChange={(e) => setModelId(e.target.value)}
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
            <label className="block text-xs font-medium text-[#0F172A] dark:text-slate-300 mb-1.5">
              Response Format
            </label>
            <select
              value={responseFormat}
              onChange={(e) => setResponseFormat(e.target.value as ResponseFormat)}
              className="w-full px-3 py-2 text-sm rounded-lg border border-[#E2E8F0] dark:border-[#253247] bg-[#F8FAFC] dark:bg-[#0B1120] text-[#0F172A] dark:text-[#F8FAFC]"
            >
              <option value="markdown">Markdown</option>
              <option value="text">Plain Text</option>
              <option value="json">Structured JSON</option>
              <option value="bullet-points">Bullet Points</option>
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-[#0F172A] dark:text-slate-300 mb-1.5">
            Shared Input Task
          </label>
          <textarea
            rows={4}
            value={task}
            onChange={(e) => setTask(e.target.value)}
            placeholder="Enter the exact task you want to evaluate across multiple prompting techniques..."
            className="w-full px-3 py-2 text-sm font-mono rounded-lg border border-[#E2E8F0] dark:border-[#253247] bg-[#F8FAFC] dark:bg-[#0B1120] text-[#0F172A] dark:text-[#F8FAFC]"
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-medium text-[#0F172A] dark:text-slate-300 mb-1.5">
              Shared System Instruction
            </label>
            <input
              type="text"
              value={systemInstruction}
              onChange={(e) => setSystemInstruction(e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-lg border border-[#E2E8F0] dark:border-[#253247] bg-[#F8FAFC] dark:bg-[#0B1120] text-[#0F172A] dark:text-[#F8FAFC]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#0F172A] dark:text-slate-300 mb-1.5">
              Persona (for Role-Based)
            </label>
            <input
              type="text"
              value={role}
              onChange={(e) => setRole(e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-lg border border-[#E2E8F0] dark:border-[#253247] bg-[#F8FAFC] dark:bg-[#0B1120] text-[#0F172A] dark:text-[#F8FAFC]"
            />
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block text-xs font-medium text-[#0F172A] dark:text-slate-300 mb-1.5">
                Temp {selectedModel?.supportsTemperature ? `(${temperature})` : '(Auto)'}
              </label>
              <input
                type="number"
                min={0}
                max={2}
                step={0.1}
                disabled={!selectedModel?.supportsTemperature}
                value={temperature}
                onChange={(e) => setTemperature(Number(e.target.value))}
                className="w-full px-2.5 py-2 text-sm font-mono rounded-lg border border-[#E2E8F0] dark:border-[#253247] bg-[#F8FAFC] dark:bg-[#0B1120] disabled:opacity-40"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#0F172A] dark:text-slate-300 mb-1.5">
                Max Tokens
              </label>
              <input
                type="number"
                min={64}
                max={8192}
                step={64}
                value={maxOutputTokens}
                onChange={(e) => setMaxOutputTokens(Math.max(64, Math.min(8192, Number(e.target.value) || 512)))}
                className="w-full px-2.5 py-2 text-sm font-mono rounded-lg border border-[#E2E8F0] dark:border-[#253247] bg-[#F8FAFC] dark:bg-[#0B1120]"
              />
            </div>
          </div>
        </div>

        {/* Technique Checkboxes */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-3 border-t border-[#E2E8F0] dark:border-[#253247]">
          <div className="flex flex-wrap items-center gap-2">
            {ALL_TECHNIQUES.map((item) => {
              const checked = selectedTechniques.includes(item.id);
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => toggleTechnique(item.id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    checked
                      ? 'border-[#4F46E5] dark:border-[#818CF8] bg-[#4F46E5]/10 dark:bg-[#818CF8]/15 text-[#4F46E5] dark:text-[#818CF8]'
                      : 'border-[#E2E8F0] dark:border-[#253247] text-[#64748B] dark:text-slate-400 hover:bg-[#F8FAFC] dark:hover:bg-slate-800'
                  }`}
                >
                  {checked ? <CheckSquare className="w-3.5 h-3.5" /> : <Square className="w-3.5 h-3.5" />}
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={handleRunComparison}
            disabled={isRunning || selectedTechniques.length < 2}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#4F46E5] hover:bg-[#4338CA] dark:bg-[#6366F1] dark:hover:bg-[#4F46E5] text-white text-sm font-medium disabled:opacity-40 shadow-xs transition-colors whitespace-nowrap shrink-0"
          >
            <Play className="w-4 h-4" />
            <span>
              {isRunning
                ? `Running ${selectedTechniques.length} Techniques...`
                : `Compare (${selectedTechniques.length})`}
            </span>
          </button>
        </div>

        {errorMsg && (
          <div
            role="alert"
            className="p-3.5 rounded-lg border border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/40 text-xs text-rose-800 dark:text-rose-200"
          >
            {errorMsg}
          </div>
        )}
      </div>

      {/* Saved Runs Switcher & Export Bar */}
      {activeRecord && (
        <div className="space-y-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <label
                htmlFor="saved-cmp-select"
                className="text-xs font-medium text-[#64748B] dark:text-slate-400"
              >
                Viewing Comparison:
              </label>
              <select
                id="saved-cmp-select"
                value={activeRecord.id}
                onChange={(e) => setActiveRecordId(e.target.value)}
                className="px-3 py-1.5 text-xs rounded-lg border border-[#E2E8F0] dark:border-[#253247] bg-white dark:bg-[#111827] text-[#0F172A] dark:text-[#F8FAFC]"
              >
                {savedComparisons.map((rec) => (
                  <option key={rec.id} value={rec.id}>
                    {rec.title} ({new Date(rec.timestamp).toLocaleTimeString()})
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleRunAiEvaluation}
                disabled={isEvaluating}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#4F46E5] dark:border-[#818CF8] text-[#4F46E5] dark:text-[#818CF8] hover:bg-[#4F46E5]/10 text-xs font-medium disabled:opacity-40 transition-colors whitespace-nowrap"
              >
                <Scale className="w-3.5 h-3.5" />
                <span>{isEvaluating ? 'Evaluating...' : 'AI-Assisted Assessment'}</span>
              </button>
              <button
                type="button"
                onClick={() => handleExport('json')}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#E2E8F0] dark:border-[#253247] bg-white dark:bg-[#111827] text-xs font-medium text-[#0F172A] dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" />
                <span>JSON</span>
              </button>
              <button
                type="button"
                onClick={() => handleExport('csv')}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#E2E8F0] dark:border-[#253247] bg-white dark:bg-[#111827] text-xs font-medium text-[#0F172A] dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" />
                <span>CSV</span>
              </button>
              <button
                type="button"
                onClick={() => handleExport('md')}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#E2E8F0] dark:border-[#253247] bg-white dark:bg-[#111827] text-xs font-medium text-[#0F172A] dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Markdown</span>
              </button>
            </div>
          </div>

          {/* Model Fallback Fairness Warning */}
          {hasModelMismatch && (
            <div
              role="alert"
              className="flex items-start gap-3 p-4 rounded-xl border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 text-xs text-amber-900 dark:text-amber-200"
            >
              <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
              <div className="space-y-0.5">
                <p className="font-semibold">
                  Comparison Fairness Notice: Mixed Models Detected Across Techniques
                </p>
                <p className="leading-relaxed opacity-95">
                  Due to automatic fallback during execution, techniques in this run were answered by different models ({distinctModelsInActive.join(', ')}). Check each card&apos;s model attribution before attributing quality or latency differences solely to the prompting technique.
                </p>
              </div>
            </div>
          )}

          {/* Optional AI-Assisted Assessment Panel */}
          {activeRecord.aiEvaluation && (
            <div className="rounded-xl border border-[#E2E8F0] dark:border-[#253247] bg-white dark:bg-[#111827] p-5 space-y-3 shadow-2xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-display font-semibold text-sm text-[#0F172A] dark:text-[#F8FAFC]">
                  Automated AI-Assisted Assessment
                </h2>
                <span className="text-xs text-amber-700 dark:text-amber-400 font-medium">
                  Automated Assessment — Not Verified Ground Truth
                </span>
              </div>
              <p className="text-xs text-[#64748B] dark:text-slate-400">
                {activeRecord.aiEvaluation.notice}
              </p>
              {activeRecord.aiEvaluation.summary && (
                <p className="text-sm text-[#0F172A] dark:text-slate-200">
                  {activeRecord.aiEvaluation.summary}
                </p>
              )}
              {activeRecord.aiEvaluation.recommendedTechnique && (
                <p className="text-xs font-medium text-[#4F46E5] dark:text-[#818CF8]">
                  Suggested Top Technique: {activeRecord.aiEvaluation.recommendedTechnique}
                </p>
              )}
              {activeRecord.aiEvaluation.assessments &&
                activeRecord.aiEvaluation.assessments.length > 0 && (
                  <div className="overflow-x-auto pt-2">
                    <table className="w-full text-xs text-left border-collapse">
                      <thead>
                        <tr className="border-b border-[#E2E8F0] dark:border-[#253247] text-[#64748B] dark:text-slate-400">
                          <th className="py-2 pr-3 font-medium">Technique</th>
                          <th className="py-2 px-3 font-medium text-right">Relevance</th>
                          <th className="py-2 px-3 font-medium text-right">Clarity</th>
                          <th className="py-2 px-3 font-medium text-right">Format</th>
                          <th className="py-2 pl-3 font-medium">Strengths / Weaknesses</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#E2E8F0]/70 dark:divide-[#253247]/70">
                        {activeRecord.aiEvaluation.assessments.map((a) => (
                          <tr key={a.technique}>
                            <td className="py-2 pr-3 font-medium text-[#0F172A] dark:text-[#F8FAFC]">
                              {a.technique}
                            </td>
                            <td className="py-2 px-3 text-right font-mono tabular-nums">
                              {a.relevanceScore}/5
                            </td>
                            <td className="py-2 px-3 text-right font-mono tabular-nums">
                              {a.clarityScore}/5
                            </td>
                            <td className="py-2 px-3 text-right font-mono tabular-nums">
                              {a.formatScore}/5
                            </td>
                            <td className="py-2 pl-3 text-[#64748B] dark:text-slate-300">
                              <span className="font-medium text-emerald-700 dark:text-emerald-400">
                                +
                              </span>{' '}
                              {a.strengths}{' '}
                              <span className="font-medium text-amber-700 dark:text-amber-400 ml-1">
                                -
                              </span>{' '}
                              {a.weaknesses}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
            </div>
          )}

          {/* Side-by-Side Comparison Panels */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {activeRecord.results.map((item) => (
              <div
                key={item.technique}
                className="rounded-xl border border-[#E2E8F0] dark:border-[#253247] bg-white dark:bg-[#111827] flex flex-col shadow-2xs overflow-hidden"
              >
                <div className="px-5 py-3.5 border-b border-[#E2E8F0] dark:border-[#253247] flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h3 className="font-display font-semibold text-sm text-[#0F172A] dark:text-[#F8FAFC] capitalize">
                      {item.technique.replace('-', ' ')}
                    </h3>
                    <div className="mt-0.5 text-xs text-[#64748B] dark:text-slate-400 font-mono tabular-nums break-words">
                      Model: <span className="text-[#0F172A] dark:text-slate-200">{item.model}</span>
                      {item.fallbackUsed && item.requestedModel
                        ? ` (fallback from ${item.requestedModel})`
                        : ''}{' '}
                      · {item.latencyMs} ms · {item.outputLength} chars · {item.wordCount} words ·{' '}
                      Tokens: {item.usage.totalTokens ?? 'Unavailable'}
                    </div>
                  </div>
                  <span
                    className={`text-xs font-medium shrink-0 ${
                      item.success
                        ? 'text-emerald-700 dark:text-emerald-400'
                        : 'text-rose-700 dark:text-rose-400'
                    }`}
                  >
                    {item.success ? (item.isSimulated ? 'Simulated' : 'Success') : 'Failed'}
                  </span>
                </div>

                <div className="p-5 flex-1 max-h-[380px] overflow-y-auto">
                  {item.success ? (
                    <MarkdownRenderer content={item.response || ''} />
                  ) : (
                    <p className="text-xs text-rose-700 dark:text-rose-300">
                      {item.error?.message || 'Generation failed.'}
                    </p>
                  )}
                </div>

                {/* Human Assessment & Observations */}
                <div className="p-4 border-t border-[#E2E8F0] dark:border-[#253247] bg-[#F8FAFC] dark:bg-[#0B1120] space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
                    <div>
                      <span className="block text-[#64748B] dark:text-slate-400 mb-1">
                        Overall Rating
                      </span>
                      <div className="flex items-center gap-0.5">
                        {[1, 2, 3, 4, 5].map((n) => (
                          <button
                            key={n}
                            type="button"
                            onClick={() =>
                              handleUpdateResultField(item.technique, { userRating: n })
                            }
                            aria-label={`Rate ${item.technique} ${n} stars`}
                            className="p-0.5 text-slate-400 hover:text-amber-500"
                          >
                            <Star
                              className={`w-3.5 h-3.5 ${
                                n <= (item.userRating || 0)
                                  ? 'fill-amber-500 text-amber-500'
                                  : ''
                              }`}
                            />
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <label className="block text-[#64748B] dark:text-slate-400 mb-1">
                        Relevance (1–5)
                      </label>
                      <select
                        value={item.relevanceScore || ''}
                        onChange={(e) =>
                          handleUpdateResultField(item.technique, {
                            relevanceScore: Number(e.target.value) || undefined,
                          })
                        }
                        className="w-full px-2 py-1 text-xs font-mono rounded-md border border-[#E2E8F0] dark:border-[#253247] bg-white dark:bg-[#111827]"
                      >
                        <option value="">--</option>
                        {[1, 2, 3, 4, 5].map((n) => (
                          <option key={n} value={n}>
                            {n} / 5
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-[#64748B] dark:text-slate-400 mb-1">
                        Formatting (1–5)
                      </label>
                      <select
                        value={item.formattingScore || ''}
                        onChange={(e) =>
                          handleUpdateResultField(item.technique, {
                            formattingScore: Number(e.target.value) || undefined,
                          })
                        }
                        className="w-full px-2 py-1 text-xs font-mono rounded-md border border-[#E2E8F0] dark:border-[#253247] bg-white dark:bg-[#111827]"
                      >
                        <option value="">--</option>
                        {[1, 2, 3, 4, 5].map((n) => (
                          <option key={n} value={n}>
                            {n} / 5
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs text-[#64748B] dark:text-slate-400 mb-1">
                      Observations
                    </label>
                    <input
                      type="text"
                      value={item.observations || ''}
                      onChange={(e) =>
                        handleUpdateResultField(item.technique, { observations: e.target.value })
                      }
                      placeholder="Record accuracy, formatting quality, or latency notes..."
                      className="w-full px-2.5 py-1.5 text-xs rounded-md border border-[#E2E8F0] dark:border-[#253247] bg-white dark:bg-[#111827] text-[#0F172A] dark:text-[#F8FAFC]"
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {!activeRecord && !isRunning && (
        <div className="rounded-xl border border-[#E2E8F0] dark:border-[#253247] bg-white dark:bg-[#111827] p-10 text-center space-y-2">
          <p className="font-display font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
            No comparison experiments executed yet
          </p>
          <p className="text-xs text-[#64748B] dark:text-slate-400 max-w-md mx-auto">
            Select one of the 5 predefined experiments above or enter your own task, pick at least 2 techniques, and click Compare.
          </p>
        </div>
      )}
    </div>
  );
}
