import { useState } from 'react';
import { Download, RefreshCw, RotateCcw, Trash2 } from 'lucide-react';
import type { AppSettings, HealthStatus, SupportedModel, ThinkingLevelName } from '../types/index.ts';

interface SettingsPageProps {
  settings: AppSettings;
  models: SupportedModel[];
  health: HealthStatus | null;
  onUpdateSettings: (next: AppSettings) => void;
  onRestoreDefaults: () => void;
  onExportAllData: () => void;
  onClearAllData: () => void;
  onRefreshHealth: () => void;
}

export function SettingsPage({
  settings,
  models,
  health,
  onUpdateSettings,
  onRestoreDefaults,
  onExportAllData,
  onClearAllData,
  onRefreshHealth,
}: SettingsPageProps) {
  const [confirmClear, setConfirmClear] = useState(false);

  const selectedModel = models.find((m) => m.id === settings.defaultModel) || models[0];

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-2xl font-display font-bold tracking-tight text-[#0F172A] dark:text-[#F8FAFC]">
          Settings
        </h1>
        <p className="mt-1 text-sm text-[#64748B] dark:text-slate-400">
          Configure appearance, default generation parameters, local history preferences, and inspect server API configuration status.
        </p>
      </div>

      {/* Appearance & Defaults */}
      <div className="rounded-xl border border-[#E2E8F0] dark:border-[#253247] bg-white dark:bg-[#111827] p-6 space-y-5 shadow-2xs">
        <h2 className="font-display font-semibold text-base text-[#0F172A] dark:text-[#F8FAFC]">
          Workspace &amp; Model Defaults
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <div>
            <label
              htmlFor="setting-theme"
              className="block text-xs font-medium text-[#0F172A] dark:text-slate-300 mb-1.5"
            >
              Theme Preference
            </label>
            <select
              id="setting-theme"
              value={settings.theme}
              onChange={(e) =>
                onUpdateSettings({
                  ...settings,
                  theme: e.target.value as AppSettings['theme'],
                })
              }
              className="w-full px-3 py-2 text-sm rounded-lg border border-[#E2E8F0] dark:border-[#253247] bg-[#F8FAFC] dark:bg-[#0B1120] text-[#0F172A] dark:text-[#F8FAFC]"
            >
              <option value="system">System Preference</option>
              <option value="light">Light Theme</option>
              <option value="dark">Dark Theme</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="setting-model"
              className="block text-xs font-medium text-[#0F172A] dark:text-slate-300 mb-1.5"
            >
              Default Supported Model
            </label>
            <select
              id="setting-model"
              value={settings.defaultModel}
              onChange={(e) => onUpdateSettings({ ...settings, defaultModel: e.target.value })}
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
            <div className="flex items-center justify-between text-xs mb-1.5">
              <label
                htmlFor="setting-temp"
                className="font-medium text-[#0F172A] dark:text-slate-300"
              >
                Default Temperature (where supported)
              </label>
              <span className="font-mono tabular-nums text-[#64748B] dark:text-slate-400">
                {settings.defaultTemperature.toFixed(2)}
              </span>
            </div>
            <input
              id="setting-temp"
              type="range"
              min={0}
              max={2}
              step={0.05}
              value={settings.defaultTemperature}
              onChange={(e) =>
                onUpdateSettings({ ...settings, defaultTemperature: Number(e.target.value) })
              }
              className="w-full accent-[#4F46E5]"
            />
          </div>

          <div>
            <label
              htmlFor="setting-tokens"
              className="block text-xs font-medium text-[#0F172A] dark:text-slate-300 mb-1.5"
            >
              Default Max Output Tokens (1–8,192)
            </label>
            <input
              id="setting-tokens"
              type="number"
              min={1}
              max={8192}
              step={64}
              value={settings.defaultMaxOutputTokens}
              onChange={(e) =>
                onUpdateSettings({
                  ...settings,
                  defaultMaxOutputTokens: Math.max(1, Math.min(8192, Number(e.target.value) || 512)),
                })
              }
              className="w-full px-3 py-2 text-sm font-mono tabular-nums rounded-lg border border-[#E2E8F0] dark:border-[#253247] bg-[#F8FAFC] dark:bg-[#0B1120] text-[#0F172A] dark:text-[#F8FAFC]"
            />
          </div>

          <div>
            <label
              htmlFor="setting-thinking"
              className="block text-xs font-medium text-[#0F172A] dark:text-slate-300 mb-1.5"
            >
              Default Thinking Level
            </label>
            <select
              id="setting-thinking"
              value={settings.defaultThinkingLevel}
              onChange={(e) =>
                onUpdateSettings({
                  ...settings,
                  defaultThinkingLevel: e.target.value as ThinkingLevelName,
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

        <div className="pt-4 border-t border-[#E2E8F0] dark:border-[#253247] space-y-3">
          <label className="flex items-start gap-3 cursor-pointer">
            <input
              type="checkbox"
              checked={settings.saveHistoryLocally}
              onChange={(e) =>
                onUpdateSettings({ ...settings, saveHistoryLocally: e.target.checked })
              }
              className="mt-0.5 w-4 h-4 rounded border-slate-300 dark:border-slate-700 accent-[#4F46E5]"
            />
            <div>
              <span className="block text-sm font-medium text-[#0F172A] dark:text-[#F8FAFC]">
                Save Prompt History in Local Browser Storage
              </span>
              <span className="block text-xs text-[#64748B] dark:text-slate-400">
                Stores non-sensitive prompt runs and metrics locally in this browser for History and Analytics pages.
              </span>
            </div>
          </label>

          <label className="flex items-start gap-3 cursor-pointer">
            <input
              type="checkbox"
              checked={settings.demoMode}
              onChange={(e) => onUpdateSettings({ ...settings, demoMode: e.target.checked })}
              className="mt-0.5 w-4 h-4 rounded border-slate-300 dark:border-slate-700 accent-[#4F46E5]"
            />
            <div>
              <span className="block text-sm font-medium text-[#0F172A] dark:text-[#F8FAFC]">
                Enable Explicit Demo Mode (Simulated Responses)
              </span>
              <span className="block text-xs text-[#64748B] dark:text-slate-400">
                When enabled, requests return clearly labeled simulated responses without calling the live Gemini API. Off by default.
              </span>
            </div>
          </label>
        </div>
      </div>

      {/* Read-Only API Configuration Status */}
      <div className="rounded-xl border border-[#E2E8F0] dark:border-[#253247] bg-white dark:bg-[#111827] p-6 space-y-3 shadow-2xs">
        <div className="flex items-center justify-between">
          <h2 className="font-display font-semibold text-base text-[#0F172A] dark:text-[#F8FAFC]">
            Server API Configuration Status
          </h2>
          <button
            type="button"
            onClick={onRefreshHealth}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-[#E2E8F0] dark:border-[#253247] text-xs font-medium text-[#0F172A] dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Re-check Status</span>
          </button>
        </div>
        <p className="text-xs text-[#64748B] dark:text-slate-400 leading-relaxed">
          For security, <code className="font-mono">GEMINI_API_KEY</code> is managed exclusively through server-side environment secrets and is never displayed or editable in the browser. Status checks confirm server reachability and configuration only.
        </p>

        <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-2 text-xs">
          <div>
            <dt className="text-[#64748B] dark:text-slate-400">Server Key Status</dt>
            <dd
              className={`mt-1 font-medium ${
                health?.apiKeyConfigured
                  ? 'text-emerald-700 dark:text-emerald-400'
                  : 'text-amber-700 dark:text-amber-400'
              }`}
            >
              {health
                ? health.apiKeyConfigured
                  ? 'Configured on Server'
                  : 'Configuration Required'
                : 'Checking...'}
            </dd>
          </div>
          <div>
            <dt className="text-[#64748B] dark:text-slate-400">Server Default Model</dt>
            <dd className="mt-1 font-mono text-[#0F172A] dark:text-slate-200">
              {health?.defaultModel || '--'}
            </dd>
          </div>
          <div>
            <dt className="text-[#64748B] dark:text-slate-400">Retryable Fallback Model</dt>
            <dd className="mt-1 font-mono text-[#0F172A] dark:text-slate-200">
              {health?.fallbackModel || '--'}
            </dd>
          </div>
          <div>
            <dt className="text-[#64748B] dark:text-slate-400">Runtime Environment</dt>
            <dd className="mt-1 font-mono text-[#0F172A] dark:text-slate-200">
              {health?.environment || '--'}
            </dd>
          </div>
        </dl>
      </div>

      {/* Data Management */}
      <div className="rounded-xl border border-[#E2E8F0] dark:border-[#253247] bg-white dark:bg-[#111827] p-6 space-y-4 shadow-2xs">
        <h2 className="font-display font-semibold text-base text-[#0F172A] dark:text-[#F8FAFC]">
          Data Management
        </h2>
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={onExportAllData}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#E2E8F0] dark:border-[#253247] text-xs font-medium text-[#0F172A] dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export Application Data (JSON)</span>
          </button>

          <button
            type="button"
            onClick={onRestoreDefaults}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#E2E8F0] dark:border-[#253247] text-xs font-medium text-[#0F172A] dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Restore Default Settings</span>
          </button>

          {!confirmClear ? (
            <button
              type="button"
              onClick={() => setConfirmClear(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-rose-300 dark:border-rose-900 text-xs font-medium text-rose-700 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 whitespace-nowrap"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Clear All Local Data</span>
            </button>
          ) : (
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs text-rose-700 dark:text-rose-400 font-medium">
                Erase history, comparisons &amp; custom templates?
              </span>
              <button
                type="button"
                onClick={() => setConfirmClear(false)}
                className="px-2.5 py-1.5 rounded-lg border border-[#E2E8F0] dark:border-[#253247] text-xs"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  onClearAllData();
                  setConfirmClear(false);
                }}
                className="px-2.5 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-medium"
              >
                Confirm Erase
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
