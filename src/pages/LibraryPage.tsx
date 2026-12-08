import { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Check,
  Copy,
  CopyPlus,
  Edit3,
  Eye,
  LayoutGrid,
  List,
  Search,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import type { PromptTechnique, PromptTemplate } from '../types/index.ts';

interface LibraryPageProps {
  templates: PromptTemplate[];
  favoriteIds: string[];
  onToggleFavorite: (id: string) => void;
  onUseTemplate: (template: PromptTemplate) => void;
  onDuplicateTemplate: (template: PromptTemplate) => void;
  onUpdateTemplate: (updated: PromptTemplate) => void;
  onDeleteTemplate: (id: string) => void;
  onNotify?: (type: 'success' | 'error' | 'info' | 'warning', message: string) => void;
}

const CATEGORIES = [
  'All',
  'Summarization',
  'Translation',
  'Code Generation',
  'Question and Answer',
  'Favorites',
];

const TECHNIQUE_FILTERS: Array<{ id: 'all' | PromptTechnique; label: string }> = [
  { id: 'all', label: 'All Techniques' },
  { id: 'zero-shot', label: 'Zero-Shot' },
  { id: 'one-shot', label: 'One-Shot' },
  { id: 'few-shot', label: 'Few-Shot' },
  { id: 'role-based', label: 'Role-Based' },
  { id: 'step-by-step', label: 'Step-by-Step' },
];

export function LibraryPage({
  templates,
  favoriteIds,
  onToggleFavorite,
  onUseTemplate,
  onDuplicateTemplate,
  onUpdateTemplate,
  onDeleteTemplate,
  onNotify,
}: LibraryPageProps) {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');
  const [techniqueFilter, setTechniqueFilter] = useState<'all' | PromptTechnique>('all');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [editing, setEditing] = useState<PromptTemplate | null>(null);
  const [previewing, setPreviewing] = useState<PromptTemplate | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    if (!editing && !previewing) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setEditing(null);
        setPreviewing(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [editing, previewing]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return templates.filter((tpl) => {
      if (category === 'Favorites' && !favoriteIds.includes(tpl.id)) return false;
      if (category !== 'All' && category !== 'Favorites' && tpl.category !== category) return false;
      if (techniqueFilter !== 'all' && tpl.technique !== techniqueFilter) return false;
      if (!q) return true;
      return (
        tpl.title.toLowerCase().includes(q) ||
        tpl.description.toLowerCase().includes(q) ||
        tpl.category.toLowerCase().includes(q) ||
        tpl.technique.toLowerCase().includes(q) ||
        tpl.id.toLowerCase().includes(q)
      );
    });
  }, [templates, favoriteIds, category, techniqueFilter, search]);

  const handleSaveEdit = () => {
    if (!editing) return;
    onUpdateTemplate(editing);
    setEditing(null);
  };

  const handleCopyPrompt = async (tpl: PromptTemplate) => {
    try {
      await navigator.clipboard.writeText(tpl.promptText);
      setCopiedId(tpl.id);
      onNotify?.('success', `Copied prompt text for "${tpl.title}".`);
      window.setTimeout(() => setCopiedId((prev) => (prev === tpl.id ? null : prev)), 1800);
    } catch {
      onNotify?.('error', 'Clipboard copy is unavailable in this browser context.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-display font-bold tracking-tight text-[#0F172A] dark:text-[#F8FAFC]">
            Prompt Library
          </h1>
          <p className="mt-1 text-sm text-[#64748B] dark:text-slate-400">
            Browse {templates.length} reusable prompt templates across summarization, translation, code generation, and Q&amp;A.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search templates..."
              aria-label="Search prompt templates"
              className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-[#E2E8F0] dark:border-[#253247] bg-white dark:bg-[#111827] text-[#0F172A] dark:text-[#F8FAFC]"
            />
          </div>

          <select
            value={techniqueFilter}
            onChange={(e) => setTechniqueFilter(e.target.value as 'all' | PromptTechnique)}
            aria-label="Filter templates by prompting technique"
            className="px-3 py-2 text-sm rounded-lg border border-[#E2E8F0] dark:border-[#253247] bg-white dark:bg-[#111827] text-[#0F172A] dark:text-[#F8FAFC]"
          >
            {TECHNIQUE_FILTERS.map((opt) => (
              <option key={opt.id} value={opt.id}>
                {opt.label}
              </option>
            ))}
          </select>

          <div
            role="group"
            aria-label="Template view layout"
            className="inline-flex rounded-lg border border-[#E2E8F0] dark:border-[#253247] bg-white dark:bg-[#111827] p-0.5"
          >
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              aria-label="Grid view"
              aria-pressed={viewMode === 'grid'}
              className={`p-1.5 rounded-md transition-colors ${
                viewMode === 'grid'
                  ? 'bg-[#4F46E5]/10 dark:bg-[#818CF8]/15 text-[#4F46E5] dark:text-[#818CF8]'
                  : 'text-[#64748B] dark:text-slate-400 hover:text-[#0F172A] dark:hover:text-white'
              }`}
            >
              <LayoutGrid className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode('list')}
              aria-label="List view"
              aria-pressed={viewMode === 'list'}
              className={`p-1.5 rounded-md transition-colors ${
                viewMode === 'list'
                  ? 'bg-[#4F46E5]/10 dark:bg-[#818CF8]/15 text-[#4F46E5] dark:text-[#818CF8]'
                  : 'text-[#64748B] dark:text-slate-400 hover:text-[#0F172A] dark:hover:text-white'
              }`}
            >
              <List className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Category Tabs + Result Counter */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5 p-1 rounded-xl bg-white dark:bg-[#111827] border border-[#E2E8F0] dark:border-[#253247]">
          {CATEGORIES.map((cat) => {
            const active = category === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-[#4F46E5] text-white shadow-2xs'
                    : 'text-[#64748B] dark:text-slate-400 hover:text-[#0F172A] dark:hover:text-[#F8FAFC]'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>

        <span className="text-xs font-mono tabular-nums text-[#64748B] dark:text-slate-400">
          Showing {filtered.length} of {templates.length} templates
        </span>
      </div>

      {/* Template Grid or List */}
      {filtered.length === 0 ? (
        <div className="rounded-xl border border-[#E2E8F0] dark:border-[#253247] bg-white dark:bg-[#111827] p-10 text-center space-y-2">
          <p className="font-display font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
            No matching templates
          </p>
          <p className="text-xs text-[#64748B] dark:text-slate-400">
            Adjust your search query, technique filter, or switch back to All categories.
          </p>
        </div>
      ) : viewMode === 'grid' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((tpl) => {
            const isFav = favoriteIds.includes(tpl.id);
            const isCopied = copiedId === tpl.id;
            return (
              <article
                key={tpl.id}
                className="rounded-xl border border-[#E2E8F0] dark:border-[#253247] bg-white dark:bg-[#111827] p-5 flex flex-col justify-between gap-4 shadow-2xs hover:border-[#4F46E5]/40 dark:hover:border-[#818CF8]/40 transition-colors"
              >
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h2 className="font-display font-semibold text-base text-[#0F172A] dark:text-[#F8FAFC]">
                        {tpl.title}
                      </h2>
                      <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#64748B] dark:text-slate-400">
                        <span className="font-mono">{tpl.id}</span>
                        <span aria-hidden="true">·</span>
                        <span>{tpl.category}</span>
                        <span aria-hidden="true">·</span>
                        <span>{tpl.technique}</span>
                        <span aria-hidden="true">·</span>
                        <span
                          className={
                            tpl.testStatus === 'Passed'
                              ? 'text-emerald-700 dark:text-emerald-400 font-medium'
                              : tpl.testStatus === 'Failed'
                                ? 'text-rose-700 dark:text-rose-400 font-medium'
                                : 'text-amber-700 dark:text-amber-400 font-medium'
                          }
                        >
                          {tpl.testStatus}
                        </span>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => onToggleFavorite(tpl.id)}
                      aria-label={isFav ? 'Remove from favorites' : 'Add to favorites'}
                      className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-amber-500 transition-colors shrink-0"
                    >
                      <Star className={`w-4 h-4 ${isFav ? 'fill-amber-500 text-amber-500' : ''}`} />
                    </button>
                  </div>

                  <p className="text-sm text-[#64748B] dark:text-slate-300 leading-relaxed">
                    {tpl.description}
                  </p>

                  <div className="text-xs text-[#64748B] dark:text-slate-400 space-y-1 pt-2.5 border-t border-[#E2E8F0]/70 dark:border-[#253247]/70">
                    <div>
                      <span className="font-medium text-[#0F172A] dark:text-slate-200">
                        Expected output:
                      </span>{' '}
                      {tpl.expectedOutputCharacteristics}
                    </div>
                    <div className="font-mono tabular-nums">
                      Temp: {tpl.recommendedTemperature} · Max Tokens: {tpl.maxOutputTokens}
                      {tpl.inputVariables.length > 0 && ` · Vars: ${tpl.inputVariables.join(', ')}`}
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-[#E2E8F0] dark:border-[#253247]">
                  <div className="flex flex-wrap items-center gap-1">
                    <button
                      type="button"
                      onClick={() => setPreviewing(tpl)}
                      className="inline-flex items-center gap-1 px-2 py-1.5 rounded-md text-xs font-medium text-[#64748B] dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>Preview</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleCopyPrompt(tpl)}
                      className="inline-flex items-center gap-1 px-2 py-1.5 rounded-md text-xs font-medium text-[#64748B] dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
                    >
                      {isCopied ? (
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                      <span>{isCopied ? 'Copied' : 'Copy'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditing(tpl)}
                      className="inline-flex items-center gap-1 px-2 py-1.5 rounded-md text-xs font-medium text-[#64748B] dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>Edit</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onDuplicateTemplate(tpl)}
                      className="inline-flex items-center gap-1 px-2 py-1.5 rounded-md text-xs font-medium text-[#64748B] dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
                    >
                      <CopyPlus className="w-3.5 h-3.5" />
                      <span>Duplicate</span>
                    </button>
                    {tpl.isCustom && (
                      <button
                        type="button"
                        onClick={() => onDeleteTemplate(tpl.id)}
                        className="inline-flex items-center gap-1 px-2 py-1.5 rounded-md text-xs font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors whitespace-nowrap"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Delete</span>
                      </button>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => onUseTemplate(tpl)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#4F46E5] hover:bg-[#4338CA] dark:bg-[#6366F1] dark:hover:bg-[#4F46E5] text-white text-xs font-medium transition-colors whitespace-nowrap shrink-0"
                  >
                    <span>Use Prompt</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="rounded-xl border border-[#E2E8F0] dark:border-[#253247] bg-white dark:bg-[#111827] shadow-2xs overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-[#E2E8F0] dark:border-[#253247] bg-[#F8FAFC] dark:bg-[#0B1120] text-[#64748B] dark:text-slate-400">
                <th className="py-3 px-4 font-medium">Template</th>
                <th className="py-3 px-3 font-medium">Category</th>
                <th className="py-3 px-3 font-medium">Technique</th>
                <th className="py-3 px-3 font-medium">Status</th>
                <th className="py-3 px-4 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]/70 dark:divide-[#253247]/70">
              {filtered.map((tpl) => {
                const isFav = favoriteIds.includes(tpl.id);
                const isCopied = copiedId === tpl.id;
                return (
                  <tr
                    key={tpl.id}
                    className="hover:bg-[#F8FAFC] dark:hover:bg-slate-800/40 transition-colors"
                  >
                    <td className="py-3 px-4 max-w-xs">
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onToggleFavorite(tpl.id)}
                          aria-label={isFav ? 'Remove from favorites' : 'Add to favorites'}
                          className="text-slate-400 hover:text-amber-500 shrink-0"
                        >
                          <Star className={`w-3.5 h-3.5 ${isFav ? 'fill-amber-500 text-amber-500' : ''}`} />
                        </button>
                        <div className="min-w-0">
                          <div className="font-semibold text-[#0F172A] dark:text-[#F8FAFC] truncate">
                            {tpl.title}
                          </div>
                          <div className="text-[11px] text-[#64748B] dark:text-slate-400 truncate">
                            {tpl.id} · {tpl.description}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-3 text-[#64748B] dark:text-slate-300 whitespace-nowrap">
                      {tpl.category}
                    </td>
                    <td className="py-3 px-3 font-mono text-[#64748B] dark:text-slate-300 whitespace-nowrap">
                      {tpl.technique}
                    </td>
                    <td className="py-3 px-3 whitespace-nowrap">
                      <span
                        className={
                          tpl.testStatus === 'Passed'
                            ? 'text-emerald-700 dark:text-emerald-400 font-medium'
                            : tpl.testStatus === 'Failed'
                              ? 'text-rose-700 dark:text-rose-400 font-medium'
                              : 'text-amber-700 dark:text-amber-400 font-medium'
                        }
                      >
                        {tpl.testStatus}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setPreviewing(tpl)}
                          className="px-2 py-1 rounded text-[#64748B] dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                        >
                          Preview
                        </button>
                        <button
                          type="button"
                          onClick={() => handleCopyPrompt(tpl)}
                          className="px-2 py-1 rounded text-[#64748B] dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                        >
                          {isCopied ? 'Copied' : 'Copy'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditing(tpl)}
                          className="px-2 py-1 rounded text-[#64748B] dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => onUseTemplate(tpl)}
                          className="px-2.5 py-1 rounded-md bg-[#4F46E5] hover:bg-[#4338CA] text-white font-medium"
                        >
                          Use
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Template Preview Modal */}
      {previewing && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="preview-template-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0B1120]/65 backdrop-blur-[2px]"
        >
          <div className="w-full max-w-2xl rounded-xl border border-[#E2E8F0] dark:border-[#253247] bg-white dark:bg-[#111827] shadow-2xl max-h-[88vh] flex flex-col overflow-hidden">
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-[#E2E8F0] dark:border-[#253247]">
              <div className="min-w-0">
                <h2
                  id="preview-template-title"
                  className="font-display font-semibold text-base text-[#0F172A] dark:text-[#F8FAFC] truncate"
                >
                  {previewing.title}
                </h2>
                <p className="text-xs font-mono text-[#64748B] dark:text-slate-400">
                  {previewing.id} · {previewing.category} · {previewing.technique} · Status:{' '}
                  {previewing.testStatus}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPreviewing(null)}
                aria-label="Close preview"
                className="p-1.5 rounded-lg text-[#64748B] hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 overflow-y-auto space-y-4 text-xs">
              <p className="text-sm text-[#64748B] dark:text-slate-300 leading-relaxed">
                {previewing.description}
              </p>

              <div>
                <span className="block font-semibold text-[#0F172A] dark:text-slate-200 mb-1">
                  System Instructions
                </span>
                <pre className="p-3 rounded-lg border border-[#E2E8F0] dark:border-[#253247] bg-[#F8FAFC] dark:bg-[#0B1120] font-mono whitespace-pre-wrap text-[#0F172A] dark:text-slate-200">
                  {previewing.systemInstruction}
                </pre>
              </div>

              <div>
                <span className="block font-semibold text-[#0F172A] dark:text-slate-200 mb-1">
                  Prompt Template Text
                </span>
                <pre className="p-3 rounded-lg border border-[#E2E8F0] dark:border-[#253247] bg-[#F8FAFC] dark:bg-[#0B1120] font-mono whitespace-pre-wrap text-[#0F172A] dark:text-slate-200">
                  {previewing.promptText}
                </pre>
              </div>

              <div>
                <span className="block font-semibold text-[#0F172A] dark:text-slate-200 mb-1">
                  Expected Output Characteristics
                </span>
                <p className="text-[#64748B] dark:text-slate-300 leading-relaxed">
                  {previewing.expectedOutputCharacteristics}
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 px-5 py-3.5 border-t border-[#E2E8F0] dark:border-[#253247]">
              <button
                type="button"
                onClick={() => handleCopyPrompt(previewing)}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#E2E8F0] dark:border-[#253247] text-xs font-medium text-[#0F172A] dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                <Copy className="w-3.5 h-3.5" />
                <span>Copy Prompt</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  const chosen = previewing;
                  setPreviewing(null);
                  onUseTemplate(chosen);
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#4F46E5] hover:bg-[#4338CA] text-white text-xs font-medium"
              >
                <span>Open in Playground</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Template Modal */}
      {editing && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="edit-template-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0B1120]/65 backdrop-blur-[2px]"
        >
          <div className="w-full max-w-xl rounded-xl border border-[#E2E8F0] dark:border-[#253247] bg-white dark:bg-[#111827] shadow-2xl max-h-[90vh] flex flex-col overflow-hidden">
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-[#E2E8F0] dark:border-[#253247]">
              <h2
                id="edit-template-title"
                className="font-display font-semibold text-base text-[#0F172A] dark:text-[#F8FAFC]"
              >
                Edit Template ({editing.id})
              </h2>
              <button
                type="button"
                onClick={() => setEditing(null)}
                aria-label="Close modal"
                className="p-1.5 rounded-lg text-[#64748B] hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 overflow-y-auto space-y-4">
              <div>
                <label className="block text-xs font-medium text-[#0F172A] dark:text-slate-300 mb-1">
                  Title
                </label>
                <input
                  type="text"
                  value={editing.title}
                  onChange={(e) => setEditing({ ...editing, title: e.target.value })}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-[#E2E8F0] dark:border-[#253247] bg-[#F8FAFC] dark:bg-[#0B1120] text-[#0F172A] dark:text-[#F8FAFC]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#0F172A] dark:text-slate-300 mb-1">
                    Technique
                  </label>
                  <select
                    value={editing.technique}
                    onChange={(e) =>
                      setEditing({ ...editing, technique: e.target.value as PromptTechnique })
                    }
                    className="w-full px-3 py-2 text-sm rounded-lg border border-[#E2E8F0] dark:border-[#253247] bg-[#F8FAFC] dark:bg-[#0B1120] text-[#0F172A] dark:text-[#F8FAFC]"
                  >
                    <option value="zero-shot">Zero-Shot</option>
                    <option value="one-shot">One-Shot</option>
                    <option value="few-shot">Few-Shot</option>
                    <option value="role-based">Role-Based</option>
                    <option value="step-by-step">Step-by-Step</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#0F172A] dark:text-slate-300 mb-1">
                    Max Output Tokens
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={8192}
                    value={editing.maxOutputTokens}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        maxOutputTokens: Math.max(1, Math.min(8192, Number(e.target.value) || 512)),
                      })
                    }
                    className="w-full px-3 py-2 text-sm font-mono rounded-lg border border-[#E2E8F0] dark:border-[#253247] bg-[#F8FAFC] dark:bg-[#0B1120] text-[#0F172A] dark:text-[#F8FAFC]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#0F172A] dark:text-slate-300 mb-1">
                  System Instructions
                </label>
                <textarea
                  rows={3}
                  value={editing.systemInstruction}
                  onChange={(e) => setEditing({ ...editing, systemInstruction: e.target.value })}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-[#E2E8F0] dark:border-[#253247] bg-[#F8FAFC] dark:bg-[#0B1120] text-[#0F172A] dark:text-[#F8FAFC]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#0F172A] dark:text-slate-300 mb-1">
                  Prompt Text
                </label>
                <textarea
                  rows={5}
                  value={editing.promptText}
                  onChange={(e) => setEditing({ ...editing, promptText: e.target.value })}
                  className="w-full px-3 py-2 text-xs font-mono rounded-lg border border-[#E2E8F0] dark:border-[#253247] bg-[#F8FAFC] dark:bg-[#0B1120] text-[#0F172A] dark:text-[#F8FAFC]"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 px-5 py-3.5 border-t border-[#E2E8F0] dark:border-[#253247]">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="px-3.5 py-2 rounded-lg border border-[#E2E8F0] dark:border-[#253247] text-xs font-medium text-[#0F172A] dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveEdit}
                className="px-3.5 py-2 rounded-lg bg-[#4F46E5] hover:bg-[#4338CA] text-white text-xs font-medium"
              >
                Save Changes
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
