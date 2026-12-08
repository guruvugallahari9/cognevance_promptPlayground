import { Fragment, useMemo, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Download,
  Play,
  Search,
  ShieldCheck,
  Star,
  Trash2,
} from 'lucide-react';
import { MarkdownRenderer } from '../components/MarkdownRenderer.tsx';
import type { PromptHistoryEntry, PromptTechnique } from '../types/index.ts';
import { downloadTextFile, historyToCsv } from '../utils/exportUtils.ts';

interface HistoryPageProps {
  history: PromptHistoryEntry[];
  onToggleFavorite: (id: string) => void;
  onRerunInPlayground: (entry: PromptHistoryEntry) => void;
  onDeleteEntry: (id: string) => void;
  onClearHistory: () => void;
  onNotify: (type: 'success' | 'error' | 'info' | 'warning', message: string) => void;
}

type DateRangeFilter = 'all' | 'today' | '7d' | '30d';

const TECHNIQUE_OPTIONS: Array<{ id: 'all' | PromptTechnique; label: string }> = [
  { id: 'all', label: 'All Techniques' },
  { id: 'zero-shot', label: 'Zero-Shot' },
  { id: 'one-shot', label: 'One-Shot' },
  { id: 'few-shot', label: 'Few-Shot' },
  { id: 'role-based', label: 'Role-Based' },
  { id: 'step-by-step', label: 'Step-by-Step' },
];

export function HistoryPage({
  history,
  onToggleFavorite,
  onRerunInPlayground,
  onDeleteEntry,
  onClearHistory,
  onNotify,
}: HistoryPageProps) {
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [techniqueFilter, setTechniqueFilter] = useState<'all' | PromptTechnique>('all');
  const [modelFilter, setModelFilter] = useState('All');
  const [dateFilter, setDateFilter] = useState<DateRangeFilter>('all');
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);

  const categories = useMemo(() => {
    const set = new Set<string>(['All']);
    history.forEach((h) => set.add(h.category || 'Custom Experiment'));
    return Array.from(set);
  }, [history]);

  const modelsInHistory = useMemo(() => {
    const set = new Set<string>(['All']);
    history.forEach((h) => {
      if (h.model) set.add(h.model);
    });
    return Array.from(set);
  }, [history]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const now = Date.now();
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);

    return history.filter((item) => {
      if (favoritesOnly && !item.isFavorite) return false;
      if (categoryFilter !== 'All' && (item.category || 'Custom Experiment') !== categoryFilter) {
        return false;
      }
      if (techniqueFilter !== 'all' && item.technique !== techniqueFilter) return false;
      if (modelFilter !== 'All' && item.model !== modelFilter) return false;

      if (dateFilter !== 'all') {
        const ts = Date.parse(item.timestamp);
        if (!Number.isNaN(ts)) {
          if (dateFilter === 'today' && ts < startOfToday.getTime()) return false;
          if (dateFilter === '7d' && now - ts > 7 * 24 * 60 * 60 * 1000) return false;
          if (dateFilter === '30d' && now - ts > 30 * 24 * 60 * 60 * 1000) return false;
        }
      }

      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.prompt.toLowerCase().includes(q) ||
        item.response.toLowerCase().includes(q) ||
        item.technique.toLowerCase().includes(q) ||
        item.model.toLowerCase().includes(q)
      );
    });
  }, [history, search, categoryFilter, techniqueFilter, modelFilter, dateFilter, favoritesOnly]);

  const handleExportJson = () => {
    downloadTextFile(
      `promptlab-history-${new Date().toISOString().slice(0, 10)}.json`,
      JSON.stringify(filtered, null, 2),
      'application/json'
    );
    onNotify('success', `Exported ${filtered.length} history records as JSON.`);
  };

  const handleExportCsv = () => {
    downloadTextFile(
      `promptlab-history-${new Date().toISOString().slice(0, 10)}.csv`,
      historyToCsv(filtered),
      'text/csv;charset=utf-8'
    );
    onNotify('success', `Exported ${filtered.length} history records as CSV.`);
  };

  const hasActiveFilters =
    Boolean(search.trim()) ||
    categoryFilter !== 'All' ||
    techniqueFilter !== 'all' ||
    modelFilter !== 'All' ||
    dateFilter !== 'all' ||
    favoritesOnly;

  const resetFilters = () => {
    setSearch('');
    setCategoryFilter('All');
    setTechniqueFilter('all');
    setModelFilter('All');
    setDateFilter('all');
    setFavoritesOnly(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-display font-bold tracking-tight text-[#0F172A] dark:text-[#F8FAFC]">
            Prompt History
          </h1>
          <p className="mt-1 text-sm text-[#64748B] dark:text-slate-400">
            Search, filter, inspect, re-run, and export your recorded prompt experiments.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleExportJson}
            disabled={filtered.length === 0}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E2E8F0] dark:border-[#253247] bg-white dark:bg-[#111827] text-xs font-medium text-[#0F172A] dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40 whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export JSON</span>
          </button>
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={filtered.length === 0}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E2E8F0] dark:border-[#253247] bg-white dark:bg-[#111827] text-xs font-medium text-[#0F172A] dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40 whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export CSV</span>
          </button>

          {history.length > 0 && !confirmClear && (
            <button
              type="button"
              onClick={() => setConfirmClear(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-rose-300 dark:border-rose-900 text-xs font-medium text-rose-700 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 whitespace-nowrap"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Clear History</span>
            </button>
          )}
        </div>
      </div>

      {/* Inline Clear Confirmation */}
      {confirmClear && (
        <div
          role="alertdialog"
          className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-xl border border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 text-sm text-rose-900 dark:text-rose-200"
        >
          <p>
            Permanently remove all {history.length} saved prompt history entries from this browser?
          </p>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setConfirmClear(false)}
              className="px-3 py-1.5 rounded-lg border border-[#E2E8F0] dark:border-[#253247] bg-white dark:bg-[#111827] text-xs font-medium text-[#0F172A] dark:text-slate-200"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => {
                onClearHistory();
                setConfirmClear(false);
              }}
              className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-medium"
            >
              Confirm Clear All
            </button>
          </div>
        </div>
      )}

      {/* Privacy Notice */}
      <div className="flex items-start gap-3 p-4 rounded-xl border border-[#E2E8F0] dark:border-[#253247] bg-white dark:bg-[#111827] text-xs text-[#64748B] dark:text-slate-400 shadow-2xs">
        <ShieldCheck className="w-4 h-4 text-[#4F46E5] dark:text-[#818CF8] shrink-0 mt-0.5" />
        <p className="leading-relaxed">
          <span className="font-semibold text-[#0F172A] dark:text-slate-200">
            Local Browser Storage Privacy Notice:
          </span>{' '}
          Prompt history is stored locally in your browser&apos;s <code className="font-mono">localStorage</code> for non-sensitive experiments. API keys are never exposed to or stored in the browser. You can disable history recording in Settings or clear records anytime.
        </p>
      </div>

      {/* Filter Toolbar: Search + Date + Technique + Model + Category + Favorites */}
      <div className="rounded-xl border border-[#E2E8F0] dark:border-[#253247] bg-white dark:bg-[#111827] p-4 space-y-3 shadow-2xs">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
          <div className="relative lg:col-span-2">
            <Search className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search title, prompt, response, or model..."
              aria-label="Search prompt history"
              className="w-full pl-9 pr-3 py-2 text-xs rounded-lg border border-[#E2E8F0] dark:border-[#253247] bg-[#F8FAFC] dark:bg-[#0B1120] text-[#0F172A] dark:text-[#F8FAFC]"
            />
          </div>

          <select
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value as DateRangeFilter)}
            aria-label="Filter history by date range"
            className="px-3 py-2 text-xs rounded-lg border border-[#E2E8F0] dark:border-[#253247] bg-[#F8FAFC] dark:bg-[#0B1120] text-[#0F172A] dark:text-[#F8FAFC]"
          >
            <option value="all">All Dates</option>
            <option value="today">Today</option>
            <option value="7d">Last 7 Days</option>
            <option value="30d">Last 30 Days</option>
          </select>

          <select
            value={techniqueFilter}
            onChange={(e) => setTechniqueFilter(e.target.value as 'all' | PromptTechnique)}
            aria-label="Filter history by technique"
            className="px-3 py-2 text-xs rounded-lg border border-[#E2E8F0] dark:border-[#253247] bg-[#F8FAFC] dark:bg-[#0B1120] text-[#0F172A] dark:text-[#F8FAFC]"
          >
            {TECHNIQUE_OPTIONS.map((opt) => (
              <option key={opt.id} value={opt.id}>
                {opt.label}
              </option>
            ))}
          </select>

          <select
            value={modelFilter}
            onChange={(e) => setModelFilter(e.target.value)}
            aria-label="Filter history by model"
            className="px-3 py-2 text-xs rounded-lg border border-[#E2E8F0] dark:border-[#253247] bg-[#F8FAFC] dark:bg-[#0B1120] text-[#0F172A] dark:text-[#F8FAFC]"
          >
            {modelsInHistory.map((m) => (
              <option key={m} value={m}>
                {m === 'All' ? 'All Models' : m}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#E2E8F0]/70 dark:border-[#253247]/70">
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              aria-label="Filter history by category"
              className="px-2.5 py-1.5 text-xs rounded-lg border border-[#E2E8F0] dark:border-[#253247] bg-[#F8FAFC] dark:bg-[#0B1120] text-[#0F172A] dark:text-[#F8FAFC]"
            >
              {categories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat === 'All' ? 'All Categories' : cat}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => setFavoritesOnly((f) => !f)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors whitespace-nowrap ${
                favoritesOnly
                  ? 'border-amber-500 bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300'
                  : 'border-[#E2E8F0] dark:border-[#253247] text-[#64748B] dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
            >
              <Star
                className={`w-3.5 h-3.5 ${favoritesOnly ? 'fill-amber-500 text-amber-500' : ''}`}
              />
              <span>Favorites Only</span>
            </button>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="text-xs font-medium text-[#4F46E5] dark:text-[#818CF8] hover:underline px-1.5"
              >
                Reset Filters
              </button>
            )}
          </div>

          <span className="text-xs text-[#64748B] dark:text-slate-400 font-mono tabular-nums">
            Showing {filtered.length} of {history.length} executions
          </span>
        </div>
      </div>

      {/* Searchable Experiment Table */}
      {filtered.length === 0 ? (
        <div className="rounded-xl border border-[#E2E8F0] dark:border-[#253247] bg-white dark:bg-[#111827] p-10 text-center space-y-2">
          <p className="font-display font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
            {history.length === 0 ? 'No prompt executions recorded yet' : 'No matching history records'}
          </p>
          <p className="text-xs text-[#64748B] dark:text-slate-400">
            {history.length === 0
              ? 'Execute a prompt in the Prompt Playground and it will appear here automatically.'
              : 'Try clearing your search query or adjusting date, technique, or model filters.'}
          </p>
        </div>
      ) : (
        <div className="rounded-xl border border-[#E2E8F0] dark:border-[#253247] bg-white dark:bg-[#111827] shadow-2xs overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-[#E2E8F0] dark:border-[#253247] bg-[#F8FAFC] dark:bg-[#0B1120] text-[#64748B] dark:text-slate-400">
                <th className="py-3 px-4 font-medium">Experiment</th>
                <th className="py-3 px-3 font-medium">Technique</th>
                <th className="py-3 px-3 font-medium">Model</th>
                <th className="py-3 px-3 font-medium">Status</th>
                <th className="py-3 px-3 font-medium text-right">Latency</th>
                <th className="py-3 px-3 font-medium text-right">Tokens</th>
                <th className="py-3 px-3 font-medium">Timestamp</th>
                <th className="py-3 px-4 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]/70 dark:divide-[#253247]/70">
              {filtered.map((entry) => {
                const isExpanded = expandedId === entry.id;
                return (
                  <Fragment key={entry.id}>
                    <tr className="hover:bg-[#F8FAFC] dark:hover:bg-slate-800/40 transition-colors">
                      <td className="py-3 px-4 max-w-[220px]">
                        <div className="font-semibold text-[#0F172A] dark:text-[#F8FAFC] truncate">
                          {entry.title}
                        </div>
                        <div className="text-[11px] text-[#64748B] dark:text-slate-400 truncate">
                          {entry.category}
                        </div>
                      </td>
                      <td className="py-3 px-3 font-mono text-[#64748B] dark:text-slate-300 whitespace-nowrap">
                        {entry.technique}
                      </td>
                      <td className="py-3 px-3 font-mono text-[#64748B] dark:text-slate-300 whitespace-nowrap">
                        <span>{entry.model}</span>
                        {entry.fallbackUsed && (
                          <span className="ml-1 text-[10px] text-[#4F46E5] dark:text-[#818CF8]">
                            (fallback)
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap">
                        <span
                          className={`font-medium ${
                            entry.status === 'success'
                              ? 'text-emerald-700 dark:text-emerald-400'
                              : 'text-rose-700 dark:text-rose-400'
                          }`}
                        >
                          {entry.status === 'success'
                            ? entry.isSimulated
                              ? 'Simulated'
                              : 'Success'
                            : 'Failed'}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums text-[#64748B] dark:text-slate-300 whitespace-nowrap">
                        {entry.latencyMs} ms
                      </td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums text-[#64748B] dark:text-slate-300 whitespace-nowrap">
                        {entry.usage.totalTokens !== null
                          ? entry.usage.totalTokens.toLocaleString()
                          : 'N/A'}
                      </td>
                      <td className="py-3 px-3 font-mono tabular-nums text-[#64748B] dark:text-slate-400 whitespace-nowrap">
                        {new Date(entry.timestamp).toLocaleString()}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => onToggleFavorite(entry.id)}
                            aria-label={entry.isFavorite ? 'Remove favorite' : 'Mark favorite'}
                            className="p-1.5 rounded-md hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-amber-500"
                          >
                            <Star
                              className={`w-3.5 h-3.5 ${
                                entry.isFavorite ? 'fill-amber-500 text-amber-500' : ''
                              }`}
                            />
                          </button>
                          <button
                            type="button"
                            onClick={() => onRerunInPlayground(entry)}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-[#E2E8F0] dark:border-[#253247] text-[#0F172A] dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 font-medium"
                          >
                            <Play className="w-3 h-3" />
                            <span>Re-run</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setExpandedId(isExpanded ? null : entry.id)}
                            aria-expanded={isExpanded}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-[#E2E8F0] dark:border-[#253247] text-[#64748B] dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 font-medium"
                          >
                            {isExpanded ? (
                              <ChevronUp className="w-3.5 h-3.5" />
                            ) : (
                              <ChevronDown className="w-3.5 h-3.5" />
                            )}
                            <span>{isExpanded ? 'Hide' : 'Details'}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteEntry(entry.id)}
                            aria-label="Delete history record"
                            className="p-1.5 rounded-md text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>

                    {isExpanded && (
                      <tr className="bg-[#F8FAFC]/70 dark:bg-[#0B1120]/70">
                        <td colSpan={8} className="p-4 sm:p-5">
                          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                            <div className="space-y-2">
                              <span className="text-xs font-semibold text-[#0F172A] dark:text-slate-200">
                                Prompt Input
                              </span>
                              <pre className="p-3 rounded-lg bg-white dark:bg-[#111827] border border-[#E2E8F0] dark:border-[#253247] text-xs font-mono whitespace-pre-wrap text-[#0F172A] dark:text-slate-200 max-h-64 overflow-y-auto">
                                {entry.prompt}
                              </pre>
                              {entry.systemInstruction && (
                                <div className="text-xs text-[#64748B] dark:text-slate-400">
                                  <span className="font-medium text-[#0F172A] dark:text-slate-300">
                                    System:
                                  </span>{' '}
                                  {entry.systemInstruction}
                                </div>
                              )}
                              {entry.fallbackUsed && entry.fallbackReason && (
                                <div className="text-xs text-[#4F46E5] dark:text-[#818CF8]">
                                  Fallback applied from {entry.requestedModel} to {entry.model}:{' '}
                                  {entry.fallbackReason}
                                </div>
                              )}
                            </div>

                            <div className="space-y-2">
                              <span className="text-xs font-semibold text-[#0F172A] dark:text-slate-200">
                                {entry.status === 'success' ? 'Generated Response' : 'Error Output'}
                              </span>
                              <div className="p-3 rounded-lg bg-white dark:bg-[#111827] border border-[#E2E8F0] dark:border-[#253247] max-h-64 overflow-y-auto">
                                {entry.status === 'success' ? (
                                  <MarkdownRenderer content={entry.response} />
                                ) : (
                                  <p className="text-xs text-rose-700 dark:text-rose-300">
                                    {entry.errorMessage}
                                  </p>
                                )}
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
      )}
    </div>
  );
}
