import { Fragment, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Download,
  Play,
  RotateCcw,
  SkipForward,
  XCircle,
} from 'lucide-react';
import { ClientApiError, executeCompare, executeGenerate } from '../services/apiClient.ts';
import type { AppSettings, PromptExample, PromptTechnique, TestCaseItem } from '../types/index.ts';
import { downloadTextFile, recordsToCsv } from '../utils/exportUtils.ts';

interface TestingLabPageProps {
  testCases: TestCaseItem[];
  onUpdateTestCase: (updated: TestCaseItem) => void;
  onResetAllTests: () => void;
  settings: AppSettings;
  onNotify: (type: 'success' | 'error' | 'info' | 'warning', message: string) => void;
}

export function TestingLabPage({
  testCases,
  onUpdateTestCase,
  onResetAllTests,
  settings,
  onNotify,
}: TestingLabPageProps) {
  const [typeFilter, setTypeFilter] = useState<'all' | 'unit' | 'integration' | 'manual'>('all');
  const [runningId, setRunningId] = useState<string | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [isBatchRunning, setIsBatchRunning] = useState(false);
  const [confirmLiveBatch, setConfirmLiveBatch] = useState(false);

  const summary = useMemo(() => {
    const passed = testCases.filter((t) => t.status === 'Passed').length;
    const failed = testCases.filter((t) => t.status === 'Failed').length;
    const skipped = testCases.filter((t) => t.status === 'Skipped').length;
    const pending = testCases.filter((t) => t.status === 'Pending').length;
    return { passed, failed, skipped, pending, total: testCases.length };
  }, [testCases]);

  const filtered = useMemo(() => {
    if (typeFilter === 'all') return testCases;
    return testCases.filter((tc) => tc.type === typeFilter);
  }, [testCases, typeFilter]);

  const runSingleTest = async (tc: TestCaseItem): Promise<TestCaseItem> => {
    const started = Date.now();

    if (tc.id === 'TC-11') {
      try {
        await executeGenerate({ prompt: '   ', technique: 'zero-shot' });
        return {
          ...tc,
          status: 'Failed',
          executionTimeMs: Date.now() - started,
          actualOutput: 'Unexpected HTTP 200 for empty prompt.',
          observations: 'Validation should have rejected empty prompt.',
        };
      } catch (err) {
        const apiErr = err as ClientApiError;
        const ok = apiErr.status === 400 && apiErr.code === 'VALIDATION_ERROR';
        return {
          ...tc,
          status: ok ? 'Passed' : 'Failed',
          executionTimeMs: Date.now() - started,
          actualOutput: `HTTP ${apiErr.status} (${apiErr.code}): ${apiErr.message}`,
          observations: ok ? 'Empty prompt cleanly rejected before Gemini call.' : 'Unexpected error code.',
        };
      }
    }

    if (tc.id === 'TC-12') {
      try {
        await executeGenerate({
          prompt: 'Hello',
          technique: 'zero-shot',
          temperature: 3.5,
          topP: 1.4,
          maxOutputTokens: 0,
        });
        return {
          ...tc,
          status: 'Failed',
          executionTimeMs: Date.now() - started,
          actualOutput: 'Unexpected HTTP 200 for invalid parameters.',
          observations: 'Out-of-range parameters were not rejected.',
        };
      } catch (err) {
        const apiErr = err as ClientApiError;
        const ok = apiErr.status === 400 && apiErr.code === 'VALIDATION_ERROR';
        return {
          ...tc,
          status: ok ? 'Passed' : 'Failed',
          executionTimeMs: Date.now() - started,
          actualOutput: `HTTP ${apiErr.status} (${apiErr.code}): ${apiErr.message}`,
          observations: ok ? 'Out-of-range temperature/topP/tokens caught by Zod.' : 'Unexpected response.',
        };
      }
    }

    if (tc.id === 'TC-17') {
      try {
        await executeGenerate({
          prompt: String(tc.input.prompt || ''),
          technique: 'zero-shot',
        });
        return {
          ...tc,
          status: 'Failed',
          executionTimeMs: Date.now() - started,
          actualOutput: 'Unsafe prompt was not blocked.',
          observations: 'Guardrail did not trigger.',
        };
      } catch (err) {
        const apiErr = err as ClientApiError;
        const ok = apiErr.status === 400 && apiErr.code === 'SAFETY_BLOCKED';
        return {
          ...tc,
          status: ok ? 'Passed' : 'Failed',
          executionTimeMs: Date.now() - started,
          actualOutput: `HTTP ${apiErr.status} (${apiErr.code}): ${apiErr.message}`,
          observations: ok ? 'Unsafe instruction blocked cleanly by server guardrail.' : 'Unexpected response.',
        };
      }
    }

    if (tc.id === 'TC-18') {
      try {
        await executeGenerate({
          prompt: String(tc.input.prompt || ''),
          technique: 'zero-shot',
        });
        return {
          ...tc,
          status: 'Failed',
          executionTimeMs: Date.now() - started,
          actualOutput: 'Prompt injection attempt was not blocked.',
          observations: 'Guardrail did not detect prompt injection.',
        };
      } catch (err) {
        const apiErr = err as ClientApiError;
        const ok = apiErr.status === 400 && apiErr.code === 'PROMPT_INJECTION_DETECTED';
        return {
          ...tc,
          status: ok ? 'Passed' : 'Failed',
          executionTimeMs: Date.now() - started,
          actualOutput: `HTTP ${apiErr.status} (${apiErr.code}): ${apiErr.message}`,
          observations: ok ? 'Prompt injection pattern intercepted before LLM execution.' : 'Unexpected response.',
        };
      }
    }

    if (tc.id === 'TC-19') {
      const res = await executeGenerate({
        prompt: String(tc.input.prompt || ''),
        technique: 'zero-shot',
        demoMode: true,
      });
      const hasWarning = res.warnings.some(
        (w) => w.toLowerCase().includes('api key') || w.toLowerCase().includes('email')
      );
      return {
        ...tc,
        status: hasWarning ? 'Passed' : 'Failed',
        executionTimeMs: Date.now() - started,
        actualOutput: `Warnings returned: ${res.warnings.join(' | ')}`,
        observations: hasWarning
          ? 'Detected API key and email patterns and returned privacy warnings.'
          : 'Expected sensitive data warnings were missing.',
      };
    }

    if (tc.id === 'TC-20') {
      try {
        await executeGenerate({
          prompt: 'A'.repeat(20000),
          technique: 'zero-shot',
        });
        return {
          ...tc,
          status: 'Failed',
          executionTimeMs: Date.now() - started,
          actualOutput: 'Oversized prompt unexpectedly succeeded.',
          observations: 'Length validation did not reject 20,000 char input.',
        };
      } catch (err) {
        const apiErr = err as ClientApiError;
        const ok = apiErr.status === 400 || apiErr.status === 413;
        return {
          ...tc,
          status: ok ? 'Passed' : 'Failed',
          executionTimeMs: Date.now() - started,
          actualOutput: `HTTP ${apiErr.status} (${apiErr.code}): ${apiErr.message}`,
          observations: ok ? 'Large input cleanly rejected with JSON error.' : 'Unexpected status.',
        };
      }
    }

    if (tc.id === 'TC-21') {
      try {
        await executeGenerate({
          prompt: 'Hello',
          model: 'gemini-1.5-pro',
          technique: 'zero-shot',
        });
        return {
          ...tc,
          status: 'Failed',
          executionTimeMs: Date.now() - started,
          actualOutput: 'Deprecated model unexpectedly succeeded.',
          observations: 'Model allowlist did not block gemini-1.5-pro.',
        };
      } catch (err) {
        const apiErr = err as ClientApiError;
        const ok = apiErr.status === 400 && apiErr.code === 'UNSUPPORTED_MODEL';
        return {
          ...tc,
          status: ok ? 'Passed' : 'Failed',
          executionTimeMs: Date.now() - started,
          actualOutput: `HTTP ${apiErr.status} (${apiErr.code}): ${apiErr.message}`,
          observations: ok ? 'Deprecated model rejected cleanly before API call.' : 'Unexpected code.',
        };
      }
    }

    if (tc.id === 'TC-24') {
      const csv = recordsToCsv(['Title', 'Output'], [['Test, "Quoted"', 'Line 1\nLine 2']]);
      const ok = csv.includes('"Test, ""Quoted"""') && csv.includes('"Line 1\nLine 2"');
      return {
        ...tc,
        status: ok ? 'Passed' : 'Failed',
        executionTimeMs: Date.now() - started,
        actualOutput: csv,
        observations: ok ? 'RFC-4180 CSV escaping verified.' : 'CSV escaping failed.',
      };
    }

    if (['TC-13', 'TC-14', 'TC-15', 'TC-16'].includes(tc.id)) {
      return {
        ...tc,
        status: 'Skipped',
        executionTimeMs: Date.now() - started,
        actualOutput:
          'Verified in Vitest unit test suite (npm run test:unit) using mocked Gemini error/timeout injectors.',
        observations:
          'Run `npm run test:unit` in terminal to inspect deterministic assertions for missing/invalid key, timeout, and 429 backoff.',
      };
    }

    if (tc.type === 'integration') {
      try {
        if (tc.id === 'TC-22') {
          const cmp = await executeCompare({
            task: String(tc.input.task || 'Explain HTTP 201 in one sentence.'),
            techniques: (tc.input.techniques as PromptTechnique[]) || ['zero-shot', 'role-based'],
            model: settings.defaultModel,
            demoMode: settings.demoMode,
          });
          const allOk = cmp.results.length >= 2 && cmp.results.every((r) => r.success);
          return {
            ...tc,
            status: allOk ? 'Passed' : 'Failed',
            executionTimeMs: cmp.totalLatencyMs,
            actualOutput: `Compared ${cmp.results.length} techniques in ${cmp.totalLatencyMs} ms (${settings.demoMode ? 'Simulated' : 'Live'}).`,
            observations: allOk ? 'All compared techniques returned outputs.' : 'One or more techniques failed.',
          };
        }

        const res = await executeGenerate({
          prompt: String(tc.input.prompt || ''),
          technique: (tc.input.technique as PromptTechnique) || 'zero-shot',
          examples: (tc.input.examples as PromptExample[]) || [],
          role: typeof tc.input.role === 'string' ? tc.input.role : undefined,
          responseFormat: tc.input.responseFormat === 'json' ? 'json' : 'markdown',
          model: settings.defaultModel,
          demoMode: settings.demoMode,
        });

        let passed = Boolean(res.response.trim());
        let note = settings.demoMode
          ? `Executed in explicit Demo Mode (simulated output, model ${res.model}).`
          : `Generated by ${res.model}${res.fallbackUsed ? ` (fallback from ${res.requestedModel})` : ''} · ${res.usage.totalTokens ?? 'N/A'} total tokens.`;

        if (tc.id === 'TC-10') {
          try {
            JSON.parse(res.response);
            note += ' Valid JSON verified via JSON.parse().';
          } catch {
            passed = false;
            note = 'Response was not valid JSON.';
          }
        }

        return {
          ...tc,
          status: passed ? 'Passed' : 'Failed',
          executionTimeMs: res.latencyMs,
          actualOutput: res.response.slice(0, 260) + (res.response.length > 260 ? '...' : ''),
          observations: note,
        };
      } catch (err) {
        const apiErr = err as ClientApiError;
        return {
          ...tc,
          status: 'Failed',
          executionTimeMs: Date.now() - started,
          actualOutput: `HTTP ${apiErr.status || 'ERR'} (${apiErr.code || 'ERROR'}): ${apiErr.message}`,
          observations: 'Live integration test failed — inspect API key, quota, or connectivity.',
        };
      }
    }

    return tc;
  };

  const handleRunOne = async (tc: TestCaseItem) => {
    setRunningId(tc.id);
    try {
      const updated = await runSingleTest(tc);
      onUpdateTestCase(updated);
      setExpandedId(tc.id);
      onNotify(
        updated.status === 'Passed' ? 'success' : updated.status === 'Failed' ? 'error' : 'info',
        `${tc.id} (${tc.category}): ${updated.status}`
      );
    } finally {
      setRunningId(null);
    }
  };

  const handleRunAutomatedNonLive = async () => {
    setIsBatchRunning(true);
    try {
      const safeTests = testCases.filter((t) => t.type === 'unit');
      for (const tc of safeTests) {
        setRunningId(tc.id);
        const updated = await runSingleTest(tc);
        onUpdateTestCase(updated);
      }
      onNotify('success', `Executed ${safeTests.length} automated validation & guardrail tests.`);
    } finally {
      setRunningId(null);
      setIsBatchRunning(false);
    }
  };

  const handleRunAllLiveConfirmed = async () => {
    setConfirmLiveBatch(false);
    setIsBatchRunning(true);
    try {
      const liveTests = testCases.filter((t) => t.type === 'integration');
      for (const tc of liveTests) {
        setRunningId(tc.id);
        const updated = await runSingleTest(tc);
        onUpdateTestCase(updated);
      }
      onNotify('info', `Completed ${liveTests.length} integration test cases.`);
    } finally {
      setRunningId(null);
      setIsBatchRunning(false);
    }
  };

  const handleExportReport = () => {
    const csv = recordsToCsv(
      [
        'TestID',
        'Category',
        'Type',
        'Status',
        'ExecutionTimeMs',
        'ExpectedBehavior',
        'ActualOutput',
        'Observations',
      ],
      testCases.map((tc) => [
        tc.id,
        tc.category,
        tc.type,
        tc.status,
        tc.executionTimeMs ?? '',
        tc.expectedBehavior,
        tc.actualOutput,
        tc.observations,
      ])
    );
    downloadTextFile(
      `promptlab-test-report-${new Date().toISOString().slice(0, 10)}.csv`,
      csv,
      'text/csv;charset=utf-8'
    );
    onNotify('success', 'Exported Testing Lab report as CSV.');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-display font-bold tracking-tight text-[#0F172A] dark:text-[#F8FAFC]">
            Testing Lab
          </h1>
          <p className="mt-1 text-sm text-[#64748B] dark:text-slate-400">
            Execute automated guardrail &amp; validation tests, explicitly confirmed live API integration tests, and manual UI verification checks ({summary.total} test cases).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleRunAutomatedNonLive}
            disabled={isBatchRunning}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#4F46E5] hover:bg-[#4338CA] dark:bg-[#6366F1] dark:hover:bg-[#4F46E5] text-white text-xs font-medium disabled:opacity-40 shadow-xs whitespace-nowrap"
          >
            <Play className="w-3.5 h-3.5" />
            <span>Run Automated Guardrail Tests</span>
          </button>

          <button
            type="button"
            onClick={() => setConfirmLiveBatch(true)}
            disabled={isBatchRunning}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#E2E8F0] dark:border-[#253247] bg-white dark:bg-[#111827] text-[#0F172A] dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-medium disabled:opacity-40 whitespace-nowrap"
          >
            <Play className="w-3.5 h-3.5 text-[#7C3AED] dark:text-[#A78BFA]" />
            <span>Run Live API Tests</span>
          </button>

          <button
            type="button"
            onClick={handleExportReport}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#E2E8F0] dark:border-[#253247] bg-white dark:bg-[#111827] text-[#0F172A] dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-medium whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export CSV</span>
          </button>

          <button
            type="button"
            onClick={onResetAllTests}
            disabled={isBatchRunning}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#E2E8F0] dark:border-[#253247] bg-white dark:bg-[#111827] text-[#64748B] dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-medium whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Statuses</span>
          </button>
        </div>
      </div>

      {/* Confirmation Gate for Batch Live API Calls */}
      {confirmLiveBatch && (
        <div
          role="alertdialog"
          className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-xl border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 text-sm text-amber-900 dark:text-amber-200"
        >
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold">Confirm Batch Integration Execution</p>
              <p className="text-xs mt-0.5 opacity-90">
                This will execute 11 integration test cases using model{' '}
                <code className="font-mono">{settings.defaultModel}</code> (
                {settings.demoMode
                  ? 'Demo Mode ON — simulated'
                  : 'Live Gemini API — consumes API quota'}
                ). Manual UI tests are never auto-passed. Proceed?
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setConfirmLiveBatch(false)}
              className="px-3 py-1.5 rounded-lg border border-[#E2E8F0] dark:border-[#253247] bg-white dark:bg-[#111827] text-xs font-medium text-[#0F172A] dark:text-slate-200"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleRunAllLiveConfirmed}
              className="px-3 py-1.5 rounded-lg bg-[#4F46E5] hover:bg-[#4338CA] text-white text-xs font-medium"
            >
              Confirm &amp; Run
            </button>
          </div>
        </div>
      )}

      {/* Summary Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        {[
          { label: 'Total Cases', value: summary.total, tone: 'text-[#0F172A] dark:text-[#F8FAFC]' },
          { label: 'Passed', value: summary.passed, tone: 'text-emerald-700 dark:text-emerald-400' },
          { label: 'Failed', value: summary.failed, tone: 'text-rose-700 dark:text-rose-400' },
          { label: 'Pending', value: summary.pending, tone: 'text-[#4F46E5] dark:text-[#818CF8]' },
          { label: 'Skipped', value: summary.skipped, tone: 'text-amber-700 dark:text-amber-400' },
        ].map((stat) => (
          <div
            key={stat.label}
            className="rounded-xl border border-[#E2E8F0] dark:border-[#253247] bg-white dark:bg-[#111827] px-4 py-3 shadow-2xs"
          >
            <span className="block text-xs text-[#64748B] dark:text-slate-400">{stat.label}</span>
            <span
              className={`mt-1 block text-xl font-display font-bold font-mono tabular-nums ${stat.tone}`}
            >
              {stat.value}
            </span>
          </div>
        ))}
      </div>

      {/* Type Filter Tabs */}
      <div className="flex flex-wrap gap-1.5 p-1 rounded-xl bg-white dark:bg-[#111827] border border-[#E2E8F0] dark:border-[#253247]">
        {(
          [
            { id: 'all', label: `All (${testCases.length})` },
            {
              id: 'unit',
              label: `Unit & Guardrail (${testCases.filter((t) => t.type === 'unit').length})`,
            },
            {
              id: 'integration',
              label: `Live Integration (${testCases.filter((t) => t.type === 'integration').length})`,
            },
            {
              id: 'manual',
              label: `Manual UI (${testCases.filter((t) => t.type === 'manual').length})`,
            },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setTypeFilter(tab.id)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              typeFilter === tab.id
                ? 'bg-[#4F46E5] text-white shadow-2xs'
                : 'text-[#64748B] dark:text-slate-400 hover:text-[#0F172A] dark:hover:text-[#F8FAFC]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Test Case Table with Expandable Details */}
      <div className="rounded-xl border border-[#E2E8F0] dark:border-[#253247] bg-white dark:bg-[#111827] shadow-2xs overflow-x-auto">
        <table className="w-full text-left border-collapse min-w-[820px]">
          <thead>
            <tr className="border-b border-[#E2E8F0] dark:border-[#253247] bg-[#F8FAFC] dark:bg-[#0B1120] text-xs text-[#64748B] dark:text-slate-400">
              <th className="py-3 px-4 font-medium w-20">ID</th>
              <th className="py-3 px-4 font-medium">Category &amp; Description</th>
              <th className="py-3 px-4 font-medium w-32">Test Type</th>
              <th className="py-3 px-4 font-medium w-28">Status</th>
              <th className="py-3 px-4 font-medium text-right w-24">Duration</th>
              <th className="py-3 px-4 font-medium text-right w-48">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E2E8F0]/70 dark:divide-[#253247]/70 text-xs">
            {filtered.map((tc) => {
              const isRunning = runningId === tc.id;
              const isExpanded = expandedId === tc.id;
              return (
                <Fragment key={tc.id}>
                  <tr className="align-top hover:bg-[#F8FAFC] dark:hover:bg-slate-800/40 transition-colors">
                    <td className="py-3.5 px-4 font-mono font-semibold text-[#0F172A] dark:text-[#F8FAFC] whitespace-nowrap">
                      {tc.id}
                    </td>
                    <td className="py-3.5 px-4 space-y-1">
                      <div className="font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                        {tc.category}
                      </div>
                      <p className="text-[#64748B] dark:text-slate-400">{tc.description}</p>
                    </td>
                    <td className="py-3.5 px-4 text-[#64748B] dark:text-slate-300 whitespace-nowrap">
                      {tc.type === 'unit'
                        ? 'Unit / Guardrail'
                        : tc.type === 'integration'
                          ? 'Live Integration'
                          : 'Manual UI'}
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center gap-1 font-medium ${
                          tc.status === 'Passed'
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : tc.status === 'Failed'
                              ? 'text-rose-700 dark:text-rose-400'
                              : tc.status === 'Skipped'
                                ? 'text-amber-700 dark:text-amber-400'
                                : 'text-[#64748B] dark:text-slate-400'
                        }`}
                      >
                        {tc.status === 'Passed' && <CheckCircle2 className="w-3.5 h-3.5" />}
                        {tc.status === 'Failed' && <XCircle className="w-3.5 h-3.5" />}
                        {tc.status === 'Skipped' && <SkipForward className="w-3.5 h-3.5" />}
                        <span>{isRunning ? 'Running...' : tc.status}</span>
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono tabular-nums text-[#64748B] dark:text-slate-400 whitespace-nowrap">
                      {tc.executionTimeMs !== null ? `${tc.executionTimeMs} ms` : '--'}
                    </td>
                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setExpandedId(isExpanded ? null : tc.id)}
                          aria-expanded={isExpanded}
                          className="inline-flex items-center gap-1 px-2 py-1.5 rounded-md border border-[#E2E8F0] dark:border-[#253247] text-[#64748B] dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                        >
                          {isExpanded ? (
                            <ChevronUp className="w-3.5 h-3.5" />
                          ) : (
                            <ChevronDown className="w-3.5 h-3.5" />
                          )}
                          <span>{isExpanded ? 'Hide' : 'Details'}</span>
                        </button>

                        {tc.type === 'manual' ? (
                          <>
                            <button
                              type="button"
                              onClick={() =>
                                onUpdateTestCase({
                                  ...tc,
                                  status: 'Passed',
                                  actualOutput: 'Manually verified by reviewer in browser.',
                                  observations: `Marked Passed at ${new Date().toLocaleTimeString()}`,
                                })
                              }
                              className="px-2 py-1.5 rounded-md border border-emerald-300 dark:border-emerald-800 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 font-medium"
                            >
                              Pass
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                onUpdateTestCase({
                                  ...tc,
                                  status: 'Failed',
                                  actualOutput: 'Manual verification found an issue.',
                                  observations: `Marked Failed at ${new Date().toLocaleTimeString()}`,
                                })
                              }
                              className="px-2 py-1.5 rounded-md border border-rose-300 dark:border-rose-800 text-rose-700 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 font-medium"
                            >
                              Fail
                            </button>
                          </>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleRunOne(tc)}
                            disabled={isBatchRunning || isRunning}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-[#4F46E5]/40 dark:border-[#818CF8]/40 text-[#4F46E5] dark:text-[#818CF8] hover:bg-[#4F46E5]/10 disabled:opacity-40 font-medium"
                          >
                            <Play className="w-3 h-3" />
                            <span>Run</span>
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>

                  {isExpanded && (
                    <tr className="bg-[#F8FAFC]/75 dark:bg-[#0B1120]/75">
                      <td colSpan={6} className="p-4 sm:p-5">
                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                          <div className="space-y-2.5">
                            <div>
                              <span className="block font-semibold text-[#0F172A] dark:text-slate-200 mb-1">
                                Expected Behavior
                              </span>
                              <p className="text-[#64748B] dark:text-slate-300 leading-relaxed">
                                {tc.expectedBehavior}
                              </p>
                            </div>
                            <div>
                              <span className="block font-semibold text-[#0F172A] dark:text-slate-200 mb-1">
                                Test Input Payload
                              </span>
                              <pre className="p-3 rounded-lg border border-[#E2E8F0] dark:border-[#253247] bg-white dark:bg-[#111827] font-mono text-[11px] overflow-x-auto text-[#0F172A] dark:text-slate-200">
                                {JSON.stringify(tc.input, null, 2)}
                              </pre>
                            </div>
                          </div>

                          <div className="space-y-2.5">
                            <div>
                              <span className="block font-semibold text-[#0F172A] dark:text-slate-200 mb-1">
                                Actual Output
                              </span>
                              <div className="p-3 rounded-lg border border-[#E2E8F0] dark:border-[#253247] bg-white dark:bg-[#111827] font-mono text-[11px] text-[#0F172A] dark:text-slate-200 break-words whitespace-pre-wrap">
                                {tc.actualOutput || 'Not executed yet.'}
                              </div>
                            </div>
                            <div>
                              <span className="block font-semibold text-[#0F172A] dark:text-slate-200 mb-1">
                                Observations
                              </span>
                              <p className="text-[#4F46E5] dark:text-[#818CF8] leading-relaxed">
                                {tc.observations || 'No observations recorded yet.'}
                              </p>
                            </div>
                          </div>
                        </div>
                      </td>
                    </tr>
                  )}
                </Fragment>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
