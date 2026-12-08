import { useMemo } from 'react';
import {
  Activity,
  ArrowRight,
  CheckCircle2,
  Clock,
  Columns3,
  Cpu,
  FlaskConical,
  Layers,
  Library,
  RefreshCw,
  Server,
  TerminalSquare,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type {
  HealthStatus,
  NavRoute,
  PromptHistoryEntry,
  PromptTemplate,
  TestCaseItem,
} from '../types/index.ts';

interface DashboardPageProps {
  health: HealthStatus | null;
  healthError: string | null;
  onRefreshHealth: () => void;
  history: PromptHistoryEntry[];
  templates: PromptTemplate[];
  testCases?: TestCaseItem[];
  onNavigate: (route: NavRoute) => void;
  onRerunHistory: (entry: PromptHistoryEntry) => void;
}

const TECHNIQUE_LABELS: Record<string, string> = {
  'zero-shot': 'Zero-Shot',
  'one-shot': 'One-Shot',
  'few-shot': 'Few-Shot',
  'role-based': 'Role-Based',
  'step-by-step': 'Step-by-Step',
};

export function DashboardPage({
  health,
  healthError,
  onRefreshHealth,
  history,
  templates,
  testCases = [],
  onNavigate,
  onRerunHistory,
}: DashboardPageProps) {
  const metrics = useMemo(() => {
    const totalExecuted = history.length;
    const succeeded = history.filter((h) => h.status === 'success').length;
    const failed = history.filter((h) => h.status === 'error').length;

    const avgLatencyMs =
      totalExecuted > 0
        ? Math.round(history.reduce((sum, h) => sum + h.latencyMs, 0) / totalExecuted)
        : null;

    const tokenRecords = history.filter((h) => h.usage.totalTokens !== null);
    const totalTokens = tokenRecords.reduce((sum, h) => sum + (h.usage.totalTokens || 0), 0);

    const techniqueCounts = new Map<string, number>();
    history.forEach((h) => {
      techniqueCounts.set(h.technique, (techniqueCounts.get(h.technique) || 0) + 1);
    });
    let topTechnique: string | null = null;
    let topCount = 0;
    techniqueCounts.forEach((count, key) => {
      if (count > topCount) {
        topCount = count;
        topTechnique = key;
      }
    });

    const techniqueDistribution = Object.entries(TECHNIQUE_LABELS).map(([id, label]) => {
      const count = techniqueCounts.get(id) || 0;
      const pct = totalExecuted > 0 ? Math.round((count / totalExecuted) * 100) : 0;
      return { id, label, count, pct };
    });

    const recentChartData = [...history]
      .slice(0, 12)
      .reverse()
      .map((entry, idx) => ({
        run: `#${idx + 1}`,
        title: entry.title.slice(0, 24),
        latencyMs: entry.latencyMs,
        tokens: entry.usage.totalTokens ?? 0,
      }));

    const passedTemplates = templates.filter((t) => t.testStatus === 'Passed').length;

    const testSummary = {
      total: testCases.length,
      passed: testCases.filter((t) => t.status === 'Passed').length,
      failed: testCases.filter((t) => t.status === 'Failed').length,
      pending: testCases.filter((t) => t.status === 'Pending').length,
      skipped: testCases.filter((t) => t.status === 'Skipped').length,
    };

    const templateCats = new Map<string, number>();
    templates.forEach((t) => {
      templateCats.set(t.category, (templateCats.get(t.category) || 0) + 1);
    });

    return {
      totalExecuted,
      succeeded,
      failed,
      avgLatencyMs,
      totalTokens,
      hasTokenData: tokenRecords.length > 0,
      topTechnique,
      topCount,
      techniqueDistribution,
      recentChartData,
      passedTemplates,
      testSummary,
      templateCategories: Array.from(templateCats.entries()),
    };
  }, [history, templates, testCases]);

  const testPassPct =
    metrics.testSummary.total > 0
      ? Math.round((metrics.testSummary.passed / metrics.testSummary.total) * 100)
      : 0;

  return (
    <div className="space-y-6">
      {/* Welcome Header & Quick Actions */}
      <div className="rounded-xl border border-[#E2E8F0] dark:border-[#253247] bg-white dark:bg-[#111827] p-5 sm:p-6 shadow-2xs">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#4F46E5] dark:text-[#818CF8]">
              Cognevance Technologies · Prompt Engineering Workbench
            </p>
            <h1 className="text-2xl font-display font-bold tracking-tight text-[#0F172A] dark:text-[#F8FAFC]">
              Welcome to PromptLab AI
            </h1>
            <p className="text-sm text-[#64748B] dark:text-slate-400 max-w-2xl">
              Monitor real Gemini prompt executions, verified template coverage, technique comparisons, and QA progress from one workspace.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => onNavigate('playground')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#4F46E5] hover:bg-[#4338CA] dark:bg-[#6366F1] dark:hover:bg-[#4F46E5] text-white text-xs font-medium shadow-xs transition-colors whitespace-nowrap"
            >
              <TerminalSquare className="w-3.5 h-3.5" />
              <span>Open Playground</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('compare')}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#E2E8F0] dark:border-[#253247] bg-white dark:bg-[#0B1120] text-[#0F172A] dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-medium transition-colors whitespace-nowrap"
            >
              <Columns3 className="w-3.5 h-3.5 text-[#7C3AED] dark:text-[#A78BFA]" />
              <span>Compare Responses</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('library')}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#E2E8F0] dark:border-[#253247] bg-white dark:bg-[#0B1120] text-[#0F172A] dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-medium transition-colors whitespace-nowrap"
            >
              <Library className="w-3.5 h-3.5 text-[#4F46E5] dark:text-[#818CF8]" />
              <span>Prompt Library</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('testing')}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#E2E8F0] dark:border-[#253247] bg-white dark:bg-[#0B1120] text-[#0F172A] dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-medium transition-colors whitespace-nowrap"
            >
              <FlaskConical className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
              <span>Testing Lab</span>
            </button>
          </div>
        </div>
      </div>

      {/* Primary KPI Strip (Strict Real Data) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="rounded-xl border border-[#E2E8F0] dark:border-[#253247] bg-white dark:bg-[#111827] p-4 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#64748B] dark:text-slate-400">
              Total Prompts Executed
            </span>
            <Activity className="w-4 h-4 text-[#4F46E5] dark:text-[#818CF8]" />
          </div>
          <div className="mt-2 text-2xl font-display font-bold font-mono tabular-nums text-[#0F172A] dark:text-[#F8FAFC]">
            {metrics.totalExecuted}
          </div>
          <div className="mt-1.5 text-xs font-mono tabular-nums text-[#64748B] dark:text-slate-400">
            <span className="text-emerald-700 dark:text-emerald-400 font-medium">
              {metrics.succeeded} success
            </span>
            <span className="mx-1.5" aria-hidden="true">
              ·
            </span>
            <span
              className={
                metrics.failed > 0 ? 'text-rose-700 dark:text-rose-400 font-medium' : ''
              }
            >
              {metrics.failed} failed
            </span>
          </div>
        </div>

        <div className="rounded-xl border border-[#E2E8F0] dark:border-[#253247] bg-white dark:bg-[#111827] p-4 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#64748B] dark:text-slate-400">
              Available Templates
            </span>
            <Library className="w-4 h-4 text-[#7C3AED] dark:text-[#A78BFA]" />
          </div>
          <div className="mt-2 text-2xl font-display font-bold font-mono tabular-nums text-[#0F172A] dark:text-[#F8FAFC]">
            {templates.length}
          </div>
          <div className="mt-1.5 text-xs text-[#64748B] dark:text-slate-400">
            {metrics.passedTemplates} verified passed · {metrics.templateCategories.length} categories
          </div>
        </div>

        <div className="rounded-xl border border-[#E2E8F0] dark:border-[#253247] bg-white dark:bg-[#111827] p-4 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#64748B] dark:text-slate-400">
              Total Reported Tokens
            </span>
            <Cpu className="w-4 h-4 text-[#4F46E5] dark:text-[#818CF8]" />
          </div>
          <div className="mt-2 text-2xl font-display font-bold font-mono tabular-nums text-[#0F172A] dark:text-[#F8FAFC]">
            {metrics.hasTokenData ? metrics.totalTokens.toLocaleString() : '0'}
          </div>
          <div className="mt-1.5 text-xs text-[#64748B] dark:text-slate-400">
            {metrics.hasTokenData
              ? 'Reported by Gemini usageMetadata'
              : 'Recorded after live executions'}
          </div>
        </div>

        <div className="rounded-xl border border-[#E2E8F0] dark:border-[#253247] bg-white dark:bg-[#111827] p-4 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#64748B] dark:text-slate-400">
              Average Latency
            </span>
            <Clock className="w-4 h-4 text-[#7C3AED] dark:text-[#A78BFA]" />
          </div>
          <div className="mt-2 text-2xl font-display font-bold font-mono tabular-nums text-[#0F172A] dark:text-[#F8FAFC]">
            {metrics.avgLatencyMs !== null ? `${metrics.avgLatencyMs} ms` : '--'}
          </div>
          <div className="mt-1.5 text-xs text-[#64748B] dark:text-slate-400 truncate">
            Top technique:{' '}
            {metrics.topTechnique
              ? `${TECHNIQUE_LABELS[metrics.topTechnique] || metrics.topTechnique} (${metrics.topCount})`
              : 'None yet'}
          </div>
        </div>
      </div>

      {/* Interactive Usage Chart + Backend Status & Testing Progress */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 space-y-6">
          {/* Interactive Usage Chart */}
          <div className="rounded-xl border border-[#E2E8F0] dark:border-[#253247] bg-white dark:bg-[#111827] p-5 shadow-2xs">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
              <div>
                <h2 className="font-display font-semibold text-sm text-[#0F172A] dark:text-[#F8FAFC]">
                  Recent Execution Latency & Usage
                </h2>
                <p className="text-xs text-[#64748B] dark:text-slate-400">
                  Real response latency (ms) across your latest recorded prompt executions
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('analytics')}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#4F46E5] dark:text-[#818CF8] hover:underline whitespace-nowrap"
              >
                <span>Open Full Analytics</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {metrics.recentChartData.length === 0 ? (
              <div className="h-[220px] rounded-lg border border-dashed border-[#E2E8F0] dark:border-[#253247] bg-[#F8FAFC] dark:bg-[#0B1120] flex flex-col items-center justify-center text-center px-6">
                <p className="font-display font-semibold text-sm text-[#0F172A] dark:text-[#F8FAFC]">
                  No execution telemetry recorded yet
                </p>
                <p className="mt-1 text-xs text-[#64748B] dark:text-slate-400 max-w-sm">
                  PromptLab AI never displays fabricated chart data. Execute a prompt in the Playground to plot real latency and token usage here.
                </p>
              </div>
            ) : (
              <div className="h-[220px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={metrics.recentChartData}
                    margin={{ top: 8, right: 12, left: 0, bottom: 4 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" opacity={0.18} />
                    <XAxis dataKey="run" tick={{ fontSize: 11, fill: '#64748B' }} />
                    <YAxis tick={{ fontSize: 11, fill: '#64748B' }} />
                    <Tooltip
                      contentStyle={{
                        borderRadius: '0.5rem',
                        borderColor: '#E2E8F0',
                        fontSize: '12px',
                      }}
                    />
                    <Bar
                      dataKey="latencyMs"
                      name="Latency (ms)"
                      fill="#4F46E5"
                      radius={[4, 4, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>

          {/* Recent Experiments Table */}
          <div className="rounded-xl border border-[#E2E8F0] dark:border-[#253247] bg-white dark:bg-[#111827] shadow-2xs overflow-hidden">
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-[#E2E8F0] dark:border-[#253247]">
              <h2 className="font-display font-semibold text-sm text-[#0F172A] dark:text-[#F8FAFC]">
                Recent Experiments
              </h2>
              <button
                type="button"
                onClick={() => onNavigate('history')}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#4F46E5] dark:text-[#818CF8] hover:underline whitespace-nowrap"
              >
                <span>View All History</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {history.length === 0 ? (
              <div className="p-10 text-center space-y-2.5">
                <p className="font-display font-semibold text-sm text-[#0F172A] dark:text-[#F8FAFC]">
                  No experiments executed yet
                </p>
                <p className="text-xs text-[#64748B] dark:text-slate-400 max-w-sm mx-auto">
                  Run your first prompt in the Playground or launch one of the 20 verified templates to inspect latency, actual model attribution, and token counts here.
                </p>
                <button
                  type="button"
                  onClick={() => onNavigate('playground')}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#4F46E5] hover:bg-[#4338CA] text-white text-xs font-medium mt-1"
                >
                  <span>Run First Prompt</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-[#E2E8F0] dark:border-[#253247] bg-[#F8FAFC] dark:bg-[#0B1120] text-[#64748B] dark:text-slate-400">
                      <th className="py-2.5 px-4 font-medium">Title</th>
                      <th className="py-2.5 px-3 font-medium">Technique</th>
                      <th className="py-2.5 px-3 font-medium">Model</th>
                      <th className="py-2.5 px-3 font-medium">Status</th>
                      <th className="py-2.5 px-3 font-medium text-right">Latency</th>
                      <th className="py-2.5 px-4 font-medium text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E2E8F0]/70 dark:divide-[#253247]/70">
                    {history.slice(0, 7).map((entry) => (
                      <tr
                        key={entry.id}
                        className="hover:bg-[#F8FAFC] dark:hover:bg-slate-800/40 transition-colors"
                      >
                        <td className="py-3 px-4 font-medium text-[#0F172A] dark:text-[#F8FAFC] max-w-[200px] truncate">
                          {entry.title}
                        </td>
                        <td className="py-3 px-3 text-[#64748B] dark:text-slate-300 whitespace-nowrap">
                          {TECHNIQUE_LABELS[entry.technique] || entry.technique}
                        </td>
                        <td className="py-3 px-3 font-mono text-[11px] text-[#64748B] dark:text-slate-400 whitespace-nowrap">
                          {entry.model}
                        </td>
                        <td className="py-3 px-3 whitespace-nowrap">
                          <span
                            className={
                              entry.status === 'success'
                                ? 'text-emerald-700 dark:text-emerald-400 font-medium'
                                : 'text-rose-700 dark:text-rose-400 font-medium'
                            }
                          >
                            {entry.status === 'success'
                              ? entry.isSimulated
                                ? 'Simulated'
                                : 'Success'
                              : 'Failed'}
                          </span>
                        </td>
                        <td className="py-3 px-3 text-right font-mono tabular-nums text-[#64748B] dark:text-slate-400 whitespace-nowrap">
                          {entry.latencyMs} ms
                        </td>
                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => onRerunHistory(entry)}
                            className="text-[#4F46E5] dark:text-[#818CF8] hover:underline font-medium"
                          >
                            Open
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>

        {/* Right Rail: Backend API Status + Testing Progress + Technique Distribution */}
        <div className="lg:col-span-4 space-y-5">
          {/* Backend API Status */}
          <div className="rounded-xl border border-[#E2E8F0] dark:border-[#253247] bg-white dark:bg-[#111827] p-5 space-y-3.5 shadow-2xs">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Server className="w-4 h-4 text-[#4F46E5] dark:text-[#818CF8]" />
                <h2 className="font-display font-semibold text-sm text-[#0F172A] dark:text-[#F8FAFC]">
                  Backend API Status
                </h2>
              </div>
              <button
                type="button"
                onClick={onRefreshHealth}
                aria-label="Refresh API health"
                className="p-1.5 rounded-lg text-[#64748B] hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-[#0F172A] dark:hover:text-white transition-colors"
              >
                <RefreshCw className="w-3.5 h-3.5" />
              </button>
            </div>

            {healthError ? (
              <p className="text-xs text-rose-700 dark:text-rose-400">{healthError}</p>
            ) : health ? (
              <dl className="space-y-2 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <dt className="text-[#64748B] dark:text-slate-400">Express API</dt>
                  <dd className="font-medium text-emerald-700 dark:text-emerald-400">
                    Reachable ({health.status})
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <dt className="text-[#64748B] dark:text-slate-400">Gemini API Key</dt>
                  <dd
                    className={`font-medium ${
                      health.apiKeyConfigured
                        ? 'text-emerald-700 dark:text-emerald-400'
                        : 'text-amber-700 dark:text-amber-400'
                    }`}
                  >
                    {health.apiKeyConfigured ? 'Configured (Server)' : 'Not Configured'}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <dt className="text-[#64748B] dark:text-slate-400">Default Model</dt>
                  <dd className="font-mono text-[#0F172A] dark:text-slate-200 truncate">
                    {health.defaultModel}
                  </dd>
                </div>
                {health.fallbackModel && (
                  <div className="flex items-center justify-between gap-2">
                    <dt className="text-[#64748B] dark:text-slate-400">Fallback Model</dt>
                    <dd className="font-mono text-[#64748B] dark:text-slate-300 truncate">
                      {health.fallbackModel}
                    </dd>
                  </div>
                )}
                <div className="flex items-center justify-between gap-2">
                  <dt className="text-[#64748B] dark:text-slate-400">Server Uptime</dt>
                  <dd className="font-mono tabular-nums text-[#64748B] dark:text-slate-300">
                    {health.uptimeSeconds}s
                  </dd>
                </div>
              </dl>
            ) : (
              <p className="text-xs text-[#64748B]">Checking /api/health...</p>
            )}

            <p className="pt-2.5 border-t border-[#E2E8F0] dark:border-[#253247] text-[11px] leading-relaxed text-[#64748B] dark:text-slate-400">
              Note: <code className="font-mono">/api/health</code> verifies Express server availability and key presence only — run a prompt to verify live upstream Gemini generation.
            </p>
          </div>

          {/* Testing Progress */}
          <div className="rounded-xl border border-[#E2E8F0] dark:border-[#253247] bg-white dark:bg-[#111827] p-5 space-y-3 shadow-2xs">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                <h2 className="font-display font-semibold text-sm text-[#0F172A] dark:text-[#F8FAFC]">
                  Testing Lab Progress
                </h2>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('testing')}
                className="text-xs font-medium text-[#4F46E5] dark:text-[#818CF8] hover:underline"
              >
                Open Lab
              </button>
            </div>

            {metrics.testSummary.total === 0 ? (
              <p className="text-xs text-[#64748B] dark:text-slate-400">
                Loading Testing Lab catalog...
              </p>
            ) : (
              <>
                <div className="flex items-baseline justify-between">
                  <span className="text-xl font-display font-bold font-mono tabular-nums text-[#0F172A] dark:text-[#F8FAFC]">
                    {metrics.testSummary.passed} / {metrics.testSummary.total}
                  </span>
                  <span className="text-xs font-mono tabular-nums text-emerald-700 dark:text-emerald-400 font-medium">
                    {testPassPct}% passed
                  </span>
                </div>
                <div className="h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-emerald-600 dark:bg-emerald-500 transition-all"
                    style={{ width: `${testPassPct}%` }}
                  />
                </div>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-mono tabular-nums text-[#64748B] dark:text-slate-400">
                  <span className="text-emerald-700 dark:text-emerald-400">
                    {metrics.testSummary.passed} passed
                  </span>
                  <span aria-hidden="true">·</span>
                  <span
                    className={
                      metrics.testSummary.failed > 0 ? 'text-rose-700 dark:text-rose-400' : ''
                    }
                  >
                    {metrics.testSummary.failed} failed
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{metrics.testSummary.pending} pending</span>
                </div>
              </>
            )}
          </div>

          {/* Prompt Technique Distribution */}
          <div className="rounded-xl border border-[#E2E8F0] dark:border-[#253247] bg-white dark:bg-[#111827] p-5 space-y-3 shadow-2xs">
            <div className="flex items-center gap-2">
              <Layers className="w-4 h-4 text-[#7C3AED] dark:text-[#A78BFA]" />
              <h2 className="font-display font-semibold text-sm text-[#0F172A] dark:text-[#F8FAFC]">
                Prompt Technique Distribution
              </h2>
            </div>
            <p className="text-xs text-[#64748B] dark:text-slate-400">
              {metrics.totalExecuted > 0
                ? 'Actual execution share across the five prompting techniques:'
                : 'No prompts executed yet. All five techniques are ready to test:'}
            </p>
            <div className="space-y-2.5">
              {metrics.techniqueDistribution.map((item) => (
                <div key={item.id} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-[#0F172A] dark:text-slate-200">{item.label}</span>
                    <span className="font-mono tabular-nums text-[#64748B] dark:text-slate-400">
                      {item.count} ({item.pct}%)
                    </span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <div
                      className="h-full bg-[#4F46E5] dark:bg-[#818CF8] rounded-full"
                      style={{ width: `${item.pct}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
