import { useMemo } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ArrowRight } from 'lucide-react';
import type { NavRoute, PromptHistoryEntry } from '../types/index.ts';

interface AnalyticsPageProps {
  history: PromptHistoryEntry[];
  onNavigate: (route: NavRoute) => void;
}

const CHART_COLORS = ['#4F46E5', '#7C3AED', '#059669', '#0284C7', '#D97706'];

export function AnalyticsPage({ history, onNavigate }: AnalyticsPageProps) {
  const stats = useMemo(() => {
    const total = history.length;
    const succeeded = history.filter((h) => h.status === 'success').length;
    const failed = history.filter((h) => h.status === 'error').length;
    const fallbackRuns = history.filter((h) => Boolean(h.fallbackUsed)).length;
    const fallbackRate = total > 0 ? Math.round((fallbackRuns / total) * 100) : 0;

    const avgLatency =
      total > 0 ? Math.round(history.reduce((acc, h) => acc + (h.latencyMs || 0), 0) / total) : 0;

    const tokenEntries = history.filter(
      (h) => typeof h.usage?.totalTokens === 'number' && h.usage.totalTokens !== null
    );
    const totalTokens = tokenEntries.reduce((acc, h) => acc + (h.usage.totalTokens || 0), 0);

    const ratedEntries = history.filter((h) => typeof h.userRating === 'number' && h.userRating > 0);
    const avgRating =
      ratedEntries.length > 0
        ? (
            ratedEntries.reduce((acc, h) => acc + (h.userRating || 0), 0) / ratedEntries.length
          ).toFixed(2)
        : null;

    // Group usage & tokens over time by date (YYYY-MM-DD)
    const byDayMap = new Map<string, { date: string; requests: number; tokens: number }>();
    [...history].reverse().forEach((h) => {
      const day = (h.timestamp || '').slice(0, 10) || 'Unknown';
      const curr = byDayMap.get(day) || { date: day, requests: 0, tokens: 0 };
      curr.requests += 1;
      curr.tokens += h.usage?.totalTokens || 0;
      byDayMap.set(day, curr);
    });

    // Latency trend across latest 20 runs
    const latencyTrend = [...history]
      .slice(0, 20)
      .reverse()
      .map((h, idx) => ({
        run: `#${idx + 1}`,
        latencyMs: h.latencyMs || 0,
        tokens: h.usage?.totalTokens ?? 0,
        model: h.model,
      }));

    // Technique distribution
    const techMap = new Map<string, number>();
    history.forEach((h) => {
      techMap.set(h.technique, (techMap.get(h.technique) || 0) + 1);
    });
    const techniqueData = Array.from(techMap.entries()).map(([name, count]) => ({ name, count }));

    // Model & fallback distribution
    const modelMap = new Map<string, { model: string; primary: number; fallback: number }>();
    history.forEach((h) => {
      const key = h.model || 'unknown';
      const entry = modelMap.get(key) || { model: key, primary: 0, fallback: 0 };
      if (h.fallbackUsed) {
        entry.fallback += 1;
      } else {
        entry.primary += 1;
      }
      modelMap.set(key, entry);
    });
    const modelData = Array.from(modelMap.values());

    // Category distribution
    const catMap = new Map<string, number>();
    history.forEach((h) => {
      const c = h.category || 'Custom Experiment';
      catMap.set(c, (catMap.get(c) || 0) + 1);
    });
    const categoryData = Array.from(catMap.entries()).map(([name, value]) => ({ name, value }));

    // Rating distribution
    const ratingDist = [1, 2, 3, 4, 5].map((star) => ({
      rating: `${star} Star`,
      count: ratedEntries.filter((h) => h.userRating === star).length,
    }));

    return {
      total,
      succeeded,
      failed,
      fallbackRuns,
      fallbackRate,
      avgLatency,
      totalTokens,
      hasTokenData: tokenEntries.length > 0,
      avgRating,
      ratedCount: ratedEntries.length,
      timelineData: Array.from(byDayMap.values()),
      latencyTrend,
      techniqueData,
      modelData,
      categoryData,
      ratingDist,
    };
  }, [history]);

  if (history.length === 0) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-display font-bold tracking-tight text-[#0F172A] dark:text-[#F8FAFC]">
            Analytics
          </h1>
          <p className="mt-1 text-sm text-[#64748B] dark:text-slate-400">
            Visual telemetry calculated strictly from your actual recorded prompt executions.
          </p>
        </div>

        <div className="rounded-xl border border-[#E2E8F0] dark:border-[#253247] bg-white dark:bg-[#111827] p-12 text-center space-y-3 shadow-2xs">
          <h2 className="font-display font-semibold text-lg text-[#0F172A] dark:text-[#F8FAFC]">
            No execution telemetry available yet
          </h2>
          <p className="text-sm text-[#64748B] dark:text-slate-400 max-w-md mx-auto">
            PromptLab AI does not display fabricated usage statistics. Execute prompts in the Playground to populate latency, token consumption, model fallback, technique distribution, and feedback charts.
          </p>
          <button
            type="button"
            onClick={() => onNavigate('playground')}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#4F46E5] hover:bg-[#4338CA] text-white text-sm font-medium mt-2"
          >
            <span>Open Prompt Playground</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-display font-bold tracking-tight text-[#0F172A] dark:text-[#F8FAFC]">
          Analytics
        </h1>
        <p className="mt-1 text-sm text-[#64748B] dark:text-slate-400">
          Real metrics derived from {stats.total} recorded execution{stats.total === 1 ? '' : 's'}. Billing estimates are intentionally omitted because live account pricing is not queried.
        </p>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-4">
        <div className="rounded-xl border border-[#E2E8F0] dark:border-[#253247] bg-white dark:bg-[#111827] p-4 shadow-2xs">
          <span className="text-xs text-[#64748B] dark:text-slate-400">Total Requests</span>
          <div className="mt-1 text-2xl font-display font-bold font-mono tabular-nums text-[#0F172A] dark:text-[#F8FAFC]">
            {stats.total}
          </div>
          <span className="text-xs text-[#64748B] dark:text-slate-400 font-mono tabular-nums">
            {stats.succeeded} ok · {stats.failed} failed
          </span>
        </div>

        <div className="rounded-xl border border-[#E2E8F0] dark:border-[#253247] bg-white dark:bg-[#111827] p-4 shadow-2xs">
          <span className="text-xs text-[#64748B] dark:text-slate-400">Success Rate</span>
          <div className="mt-1 text-2xl font-display font-bold font-mono tabular-nums text-emerald-700 dark:text-emerald-400">
            {Math.round((stats.succeeded / stats.total) * 100)}%
          </div>
          <span className="text-xs text-[#64748B] dark:text-slate-400">Recorded runs</span>
        </div>

        <div className="rounded-xl border border-[#E2E8F0] dark:border-[#253247] bg-white dark:bg-[#111827] p-4 shadow-2xs">
          <span className="text-xs text-[#64748B] dark:text-slate-400">Avg Latency</span>
          <div className="mt-1 text-2xl font-display font-bold font-mono tabular-nums text-[#0F172A] dark:text-[#F8FAFC]">
            {stats.avgLatency} ms
          </div>
          <span className="text-xs text-[#64748B] dark:text-slate-400">End-to-end server time</span>
        </div>

        <div className="rounded-xl border border-[#E2E8F0] dark:border-[#253247] bg-white dark:bg-[#111827] p-4 shadow-2xs">
          <span className="text-xs text-[#64748B] dark:text-slate-400">Reported Tokens</span>
          <div className="mt-1 text-2xl font-display font-bold font-mono tabular-nums text-[#0F172A] dark:text-[#F8FAFC]">
            {stats.hasTokenData ? stats.totalTokens.toLocaleString() : 'N/A'}
          </div>
          <span className="text-xs text-[#64748B] dark:text-slate-400">
            {stats.hasTokenData ? 'API usageMetadata' : 'No token metadata yet'}
          </span>
        </div>

        <div className="rounded-xl border border-[#E2E8F0] dark:border-[#253247] bg-white dark:bg-[#111827] p-4 shadow-2xs">
          <span className="text-xs text-[#64748B] dark:text-slate-400">Model Fallback Rate</span>
          <div className="mt-1 text-2xl font-display font-bold font-mono tabular-nums text-[#4F46E5] dark:text-[#818CF8]">
            {stats.fallbackRate}%
          </div>
          <span className="text-xs text-[#64748B] dark:text-slate-400 font-mono tabular-nums">
            {stats.fallbackRuns} of {stats.total} runs
          </span>
        </div>

        <div className="rounded-xl border border-[#E2E8F0] dark:border-[#253247] bg-white dark:bg-[#111827] p-4 shadow-2xs">
          <span className="text-xs text-[#64748B] dark:text-slate-400">Avg User Rating</span>
          <div className="mt-1 text-2xl font-display font-bold font-mono tabular-nums text-[#0F172A] dark:text-[#F8FAFC]">
            {stats.avgRating ? `${stats.avgRating}/5` : 'Unrated'}
          </div>
          <span className="text-xs text-[#64748B] dark:text-slate-400 font-mono tabular-nums">
            {stats.ratedCount} rated response{stats.ratedCount === 1 ? '' : 's'}
          </span>
        </div>
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Usage Trends */}
        <div className="rounded-xl border border-[#E2E8F0] dark:border-[#253247] bg-white dark:bg-[#111827] p-5 space-y-3 shadow-2xs">
          <h2 className="font-display font-semibold text-sm text-[#0F172A] dark:text-[#F8FAFC]">
            Usage Trends (Executions Over Time)
          </h2>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={stats.timelineData}>
                <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.2} />
                <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#64748B' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748B' }} />
                <Tooltip />
                <Area
                  type="monotone"
                  dataKey="requests"
                  name="Prompts"
                  stroke="#4F46E5"
                  fill="#4F46E5"
                  fillOpacity={0.18}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Response Latency Trend */}
        <div className="rounded-xl border border-[#E2E8F0] dark:border-[#253247] bg-white dark:bg-[#111827] p-5 space-y-3 shadow-2xs">
          <h2 className="font-display font-semibold text-sm text-[#0F172A] dark:text-[#F8FAFC]">
            Response Latency Trend (Latest Runs, ms)
          </h2>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={stats.latencyTrend}>
                <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.2} />
                <XAxis dataKey="run" tick={{ fontSize: 11, fill: '#64748B' }} />
                <YAxis tick={{ fontSize: 11, fill: '#64748B' }} />
                <Tooltip />
                <Line
                  type="monotone"
                  dataKey="latencyMs"
                  name="Latency (ms)"
                  stroke="#7C3AED"
                  strokeWidth={2}
                  dot={{ r: 3, fill: '#7C3AED' }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Token Consumption Over Time */}
        <div className="rounded-xl border border-[#E2E8F0] dark:border-[#253247] bg-white dark:bg-[#111827] p-5 space-y-3 shadow-2xs">
          <h2 className="font-display font-semibold text-sm text-[#0F172A] dark:text-[#F8FAFC]">
            Token Consumption by Date
          </h2>
          {stats.hasTokenData ? (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={stats.timelineData}>
                  <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.2} />
                  <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#64748B' }} />
                  <YAxis tick={{ fontSize: 11, fill: '#64748B' }} />
                  <Tooltip />
                  <Bar dataKey="tokens" name="Reported Tokens" fill="#4F46E5" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="h-64 rounded-lg border border-dashed border-[#E2E8F0] dark:border-[#253247] flex items-center justify-center px-6 text-center text-xs text-[#64748B] dark:text-slate-400">
              No API-reported token counts recorded yet. Run a live Gemini request to populate token consumption.
            </div>
          )}
        </div>

        {/* Technique Distribution */}
        <div className="rounded-xl border border-[#E2E8F0] dark:border-[#253247] bg-white dark:bg-[#111827] p-5 space-y-3 shadow-2xs">
          <h2 className="font-display font-semibold text-sm text-[#0F172A] dark:text-[#F8FAFC]">
            Technique Distribution
          </h2>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stats.techniqueData}>
                <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.2} />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#64748B' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748B' }} />
                <Tooltip />
                <Bar dataKey="count" name="Executions" fill="#7C3AED" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Model Usage & Fallback Frequency */}
        <div className="rounded-xl border border-[#E2E8F0] dark:border-[#253247] bg-white dark:bg-[#111827] p-5 space-y-3 shadow-2xs">
          <h2 className="font-display font-semibold text-sm text-[#0F172A] dark:text-[#F8FAFC]">
            Model Usage & Fallback Frequency
          </h2>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stats.modelData}>
                <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.2} />
                <XAxis dataKey="model" tick={{ fontSize: 10, fill: '#64748B' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748B' }} />
                <Tooltip />
                <Bar dataKey="primary" stackId="a" name="Primary Model" fill="#4F46E5" />
                <Bar
                  dataKey="fallback"
                  stackId="a"
                  name="Fallback Model"
                  fill="#D97706"
                  radius={[4, 4, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Category Distribution + User Feedback Ratings */}
        <div className="rounded-xl border border-[#E2E8F0] dark:border-[#253247] bg-white dark:bg-[#111827] p-5 space-y-3 shadow-2xs">
          <h2 className="font-display font-semibold text-sm text-[#0F172A] dark:text-[#F8FAFC]">
            User Feedback Ratings
          </h2>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stats.ratingDist}>
                <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.2} />
                <XAxis dataKey="rating" tick={{ fontSize: 11, fill: '#64748B' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748B' }} />
                <Tooltip />
                <Bar dataKey="count" name="Ratings" fill="#059669" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Prompt Category Distribution */}
        <div className="lg:col-span-2 rounded-xl border border-[#E2E8F0] dark:border-[#253247] bg-white dark:bg-[#111827] p-5 space-y-3 shadow-2xs">
          <h2 className="font-display font-semibold text-sm text-[#0F172A] dark:text-[#F8FAFC]">
            Prompt Category Distribution
          </h2>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={stats.categoryData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  outerRadius={86}
                  label={({ name, value }) => `${name} (${value})`}
                >
                  {stats.categoryData.map((entry, idx) => (
                    <Cell key={entry.name} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}
