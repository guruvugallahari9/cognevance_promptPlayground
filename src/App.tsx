import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';
import { Layout } from './components/Layout.tsx';
import { ToastContainer } from './components/ToastContainer.tsx';
import { useLocalStorage } from './hooks/useLocalStorage.ts';
import { AboutPage } from './pages/AboutPage.tsx';
import { AnalyticsPage } from './pages/AnalyticsPage.tsx';
import { ComparePage } from './pages/ComparePage.tsx';
import { DashboardPage } from './pages/DashboardPage.tsx';
import { DocumentationPage } from './pages/DocumentationPage.tsx';
import { HistoryPage } from './pages/HistoryPage.tsx';
import { LibraryPage } from './pages/LibraryPage.tsx';
import { PlaygroundPage } from './pages/PlaygroundPage.tsx';
import { SettingsPage } from './pages/SettingsPage.tsx';
import { TechniquesPage } from './pages/TechniquesPage.tsx';
import { TestingLabPage } from './pages/TestingLabPage.tsx';
import {
  fetchComparisonExperiments,
  fetchHealth,
  fetchModels,
  fetchTechniques,
  fetchTemplates,
  fetchTestCases,
} from './services/apiClient.ts';
import type {
  AppSettings,
  ComparisonExperimentPreset,
  ComparisonRecord,
  HealthStatus,
  NavRoute,
  PlaygroundDraft,
  PromptHistoryEntry,
  PromptTemplate,
  SupportedModel,
  TechniqueGuide,
  TestCaseItem,
  ToastMessage,
} from './types/index.ts';
import { downloadTextFile } from './utils/exportUtils.ts';

const DEFAULT_SETTINGS: AppSettings = {
  theme: 'system',
  defaultModel: 'gemini-4-hydrogen',
  defaultTemperature: 0.7,
  defaultMaxOutputTokens: 1024,
  defaultTopP: 0.95,
  defaultThinkingLevel: 'LOW',
  saveHistoryLocally: true,
  demoMode: false,
};

function createBlankDraft(settings: AppSettings): PlaygroundDraft {
  return {
    title: '',
    prompt: '',
    systemInstruction: '',
    technique: 'zero-shot',
    examples: [],
    role: 'Software Engineer',
    model: settings.defaultModel,
    temperature: settings.defaultTemperature,
    maxOutputTokens: settings.defaultMaxOutputTokens,
    topP: settings.defaultTopP,
    thinkingLevel: settings.defaultThinkingLevel,
    responseFormat: 'markdown',
    category: 'Custom Experiment',
  };
}

export default function App() {
  const [activeRoute, setActiveRoute] = useState<NavRoute>('dashboard');
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const toastTimersRef = useRef<Map<string, number>>(new Map());

  // Backend catalog & health state
  const [health, setHealth] = useState<HealthStatus | null>(null);
  const [healthError, setHealthError] = useState<string | null>(null);
  const [models, setModels] = useState<SupportedModel[]>([
    {
      id: 'gemini-4-hydrogen',
      label: 'Gemini 4 Hydrogen',
      family: 'Gemini 4',
      description: 'Balanced speed and intelligence for general prompting.',
      recommendedFor: 'General experimentation',
      supportsTemperature: false,
      supportsTopP: false,
      supportsMaxOutputTokens: true,
      maxOutputTokensRange: { min: 1, max: 8192, default: 1024 },
      supportsThinkingLevel: true,
      thinkingLevels: ['LOW', 'MEDIUM', 'HIGH', 'XHIGH'],
      defaultThinkingLevel: 'LOW',
      parameterNote: 'Gemini 4 models manage sampling automatically.',
    },
  ]);
  const [baseTemplates, setBaseTemplates] = useState<PromptTemplate[]>([]);
  const [techniques, setTechniques] = useState<TechniqueGuide[]>([]);
  const [comparisonPresets, setComparisonPresets] = useState<ComparisonExperimentPreset[]>([]);
  const [baseTestCases, setBaseTestCases] = useState<TestCaseItem[]>([]);

  // Persistent non-sensitive browser state
  const [settings, setSettings] = useLocalStorage<AppSettings>('promptlab_settings_v1', DEFAULT_SETTINGS);
  const [history, setHistory] = useLocalStorage<PromptHistoryEntry[]>('promptlab_history_v1', []);
  const [customTemplates, setCustomTemplates] = useLocalStorage<PromptTemplate[]>(
    'promptlab_custom_templates_v1',
    []
  );
  const [templateOverrides, setTemplateOverrides] = useLocalStorage<Record<string, PromptTemplate>>(
    'promptlab_template_overrides_v1',
    {}
  );
  const [favoriteTemplateIds, setFavoriteTemplateIds] = useLocalStorage<string[]>(
    'promptlab_favorite_templates_v1',
    []
  );
  const [savedComparisons, setSavedComparisons] = useLocalStorage<ComparisonRecord[]>(
    'promptlab_comparisons_v1',
    []
  );
  const [testOverrides, setTestOverrides] = useLocalStorage<Record<string, TestCaseItem>>(
    'promptlab_test_results_v1',
    {}
  );

  const [draft, setDraft] = useState<PlaygroundDraft>(() => createBlankDraft(settings));
  const [systemPrefersDark, setSystemPrefersDark] = useState<boolean>(() =>
    typeof window !== 'undefined' && window.matchMedia
      ? window.matchMedia('(prefers-color-scheme: dark)').matches
      : false
  );

  useEffect(() => {
    const timers = toastTimersRef.current;
    return () => {
      timers.forEach((timerId) => window.clearTimeout(timerId));
      timers.clear();
    };
  }, []);

  const dismissToast = useCallback((id: string) => {
    const existing = toastTimersRef.current.get(id);
    if (existing !== undefined) {
      window.clearTimeout(existing);
      toastTimersRef.current.delete(id);
    }
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const notify = useCallback(
    (type: ToastMessage['type'], message: string) => {
      const id = `toast_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev.slice(-3), { id, type, message }]);
      const timerId = window.setTimeout(() => {
        toastTimersRef.current.delete(id);
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 4200);
      toastTimersRef.current.set(id, timerId);
    },
    []
  );

  // Listen to OS dark mode changes
  useEffect(() => {
    if (!window.matchMedia) return;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const handler = (e: MediaQueryListEvent) => setSystemPrefersDark(e.matches);
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, []);

  const resolvedTheme: 'light' | 'dark' =
    settings.theme === 'system' ? (systemPrefersDark ? 'dark' : 'light') : settings.theme;

  useEffect(() => {
    const root = document.documentElement;
    if (resolvedTheme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [resolvedTheme]);

  const refreshHealth = useCallback(async () => {
    try {
      const h = await fetchHealth();
      setHealth(h);
      setHealthError(null);
    } catch (err) {
      setHealthError((err as Error).message || 'Could not reach /api/health.');
    }
  }, []);

  // Load initial backend data
  useEffect(() => {
    let active = true;
    async function loadInitialData() {
      await refreshHealth();
      const [modelsRes, templatesRes, techniquesRes, presetsRes, testCasesRes] =
        await Promise.allSettled([
          fetchModels(),
          fetchTemplates(),
          fetchTechniques(),
          fetchComparisonExperiments(),
          fetchTestCases(),
        ]);

      if (!active) return;

      if (modelsRes.status === 'fulfilled' && modelsRes.value.models.length > 0) {
        setModels(modelsRes.value.models);
      }
      if (templatesRes.status === 'fulfilled') {
        setBaseTemplates(templatesRes.value.templates);
      }
      if (techniquesRes.status === 'fulfilled') {
        setTechniques(techniquesRes.value.techniques);
      }
      if (presetsRes.status === 'fulfilled') {
        setComparisonPresets(presetsRes.value.experiments);
      }
      if (testCasesRes.status === 'fulfilled') {
        setBaseTestCases(testCasesRes.value.testCases);
      }
    }

    void loadInitialData();
    return () => {
      active = false;
    };
  }, [refreshHealth]);

  const mergedTemplates = useMemo(() => {
    const mergedBase = baseTemplates.map((tpl) => templateOverrides[tpl.id] || tpl);
    return [...customTemplates, ...mergedBase];
  }, [baseTemplates, templateOverrides, customTemplates]);

  const mergedTestCases = useMemo(
    () => baseTestCases.map((tc) => testOverrides[tc.id] || tc),
    [baseTestCases, testOverrides]
  );

  const handleToggleTheme = () => {
    const nextTheme = resolvedTheme === 'dark' ? 'light' : 'dark';
    setSettings((prev) => ({ ...prev, theme: nextTheme }));
  };

  const handleRecordHistory = (entry: PromptHistoryEntry) => {
    if (settings.saveHistoryLocally) {
      setHistory((prev) => [entry, ...prev].slice(0, 200));
    }

    // Update template test status ONLY on real non-simulated executions
    if (entry.templateId && !entry.isSimulated) {
      const target = mergedTemplates.find((t) => t.id === entry.templateId);
      if (target) {
        const updatedTpl: PromptTemplate = {
          ...target,
          testStatus: entry.status === 'success' ? 'Passed' : 'Failed',
        };
        if (target.isCustom) {
          setCustomTemplates((prev) => prev.map((t) => (t.id === updatedTpl.id ? updatedTpl : t)));
        } else {
          setTemplateOverrides((prev) => ({ ...prev, [updatedTpl.id]: updatedTpl }));
        }
      }
    }
  };

  const handleRateHistory = (id: string, rating: number) => {
    setHistory((prev) =>
      prev.map((item) => (item.id === id ? { ...item, userRating: rating } : item))
    );
  };

  const handleSaveAsTemplate = (currentDraft: PlaygroundDraft) => {
    const id = `custom-${Date.now().toString(36)}`;
    const newTemplate: PromptTemplate = {
      id,
      title: currentDraft.title.trim() || 'Saved Custom Prompt',
      category: currentDraft.category || 'Question and Answer',
      description: 'User-created prompt template saved from the Playground.',
      technique: currentDraft.technique,
      systemInstruction: currentDraft.systemInstruction,
      promptText: currentDraft.prompt,
      inputVariables: [],
      exampleInput: '',
      expectedOutputCharacteristics: `Formatted as ${currentDraft.responseFormat}.`,
      recommendedTemperature: currentDraft.temperature,
      maxOutputTokens: currentDraft.maxOutputTokens,
      testStatus: 'Pending',
      isCustom: true,
    };
    setCustomTemplates((prev) => [newTemplate, ...prev]);
    notify('success', `Saved "${newTemplate.title}" to Prompt Library.`);
  };

  const handleUseTemplate = (tpl: PromptTemplate) => {
    let hydratedPrompt = tpl.promptText;
    if (tpl.inputVariables.length === 1 && tpl.exampleInput) {
      hydratedPrompt = hydratedPrompt.replace(`{{${tpl.inputVariables[0]}}}`, tpl.exampleInput);
    } else if (tpl.exampleInput && hydratedPrompt.includes('{{')) {
      hydratedPrompt = `${hydratedPrompt}\n\nSample Input Reference:\n${tpl.exampleInput}`;
    }

    setDraft({
      title: tpl.title,
      prompt: hydratedPrompt,
      systemInstruction: tpl.systemInstruction,
      technique: tpl.technique,
      examples: [],
      role: 'Software Engineer',
      model: settings.defaultModel,
      temperature: tpl.recommendedTemperature,
      maxOutputTokens: tpl.maxOutputTokens,
      topP: settings.defaultTopP,
      thinkingLevel: settings.defaultThinkingLevel,
      responseFormat: tpl.id === 'qa-05' ? 'json' : 'markdown',
      category: tpl.category,
      templateId: tpl.id,
    });
    setActiveRoute('playground');
    notify('info', `Loaded "${tpl.title}" into Prompt Playground.`);
  };

  const handleTryTechnique = (guide: TechniqueGuide, selectedRole?: string) => {
    setDraft({
      title: `${guide.shortName} Experiment`,
      prompt: guide.examplePrompt,
      systemInstruction: guide.systemInstruction,
      technique: guide.id,
      examples: guide.examples || [],
      role: selectedRole || 'Software Engineer',
      model: settings.defaultModel,
      temperature: settings.defaultTemperature,
      maxOutputTokens: settings.defaultMaxOutputTokens,
      topP: settings.defaultTopP,
      thinkingLevel: settings.defaultThinkingLevel,
      responseFormat: 'markdown',
      category: 'Custom Experiment',
    });
    setActiveRoute('playground');
    notify('info', `Loaded ${guide.name} example in Playground.`);
  };

  const handleRerunHistory = (entry: PromptHistoryEntry) => {
    setDraft({
      title: entry.title,
      prompt: entry.prompt,
      systemInstruction: entry.systemInstruction,
      technique: entry.technique,
      examples: entry.examples || [],
      role: entry.role || 'Software Engineer',
      model: entry.model,
      temperature: entry.temperature ?? settings.defaultTemperature,
      maxOutputTokens: entry.maxOutputTokens ?? settings.defaultMaxOutputTokens,
      topP: entry.topP ?? settings.defaultTopP,
      thinkingLevel: entry.thinkingLevel ?? settings.defaultThinkingLevel,
      responseFormat: entry.responseFormat,
      category: entry.category,
      templateId: entry.templateId,
    });
    setActiveRoute('playground');
    notify('info', `Loaded "${entry.title}" back into Playground.`);
  };

  const handleDuplicateTemplate = (tpl: PromptTemplate) => {
    const copy: PromptTemplate = {
      ...tpl,
      id: `copy-${Date.now().toString(36)}`,
      title: `${tpl.title} (Copy)`,
      testStatus: 'Pending',
      isCustom: true,
    };
    setCustomTemplates((prev) => [copy, ...prev]);
    notify('success', `Duplicated "${tpl.title}".`);
  };

  const handleUpdateTemplate = (updated: PromptTemplate) => {
    if (updated.isCustom) {
      setCustomTemplates((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
    } else {
      setTemplateOverrides((prev) => ({ ...prev, [updated.id]: updated }));
    }
    notify('success', `Updated template "${updated.title}".`);
  };

  const handleDeleteTemplate = (id: string) => {
    setCustomTemplates((prev) => prev.filter((t) => t.id !== id));
    notify('info', 'Deleted custom template.');
  };

  const handleToggleFavoriteTemplate = (id: string) => {
    setFavoriteTemplateIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleExportAllData = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      application: 'PromptLab AI – Prompt Engineering Playground',
      settings,
      history,
      comparisons: savedComparisons,
      customTemplates,
      testResults: mergedTestCases,
    };
    downloadTextFile(
      `promptlab-backup-${new Date().toISOString().slice(0, 10)}.json`,
      JSON.stringify(payload, null, 2),
      'application/json'
    );
    notify('success', 'Exported complete non-sensitive application data.');
  };

  const handleClearAllData = () => {
    setHistory([]);
    setCustomTemplates([]);
    setTemplateOverrides({});
    setFavoriteTemplateIds([]);
    setSavedComparisons([]);
    setTestOverrides({});
    notify('info', 'Cleared all locally stored PromptLab AI data.');
  };

  const layoutHealth = health
    ? {
        ok: health.status === 'ok',
        geminiConfigured: health.apiKeyConfigured,
        defaultModel: health.defaultModel,
      }
    : null;

  return (
    <ErrorBoundary>
      <Layout
        activeRoute={activeRoute}
        onNavigate={setActiveRoute}
        onNewPrompt={() => {
          setDraft(createBlankDraft(settings));
          setActiveRoute('playground');
        }}
        resolvedTheme={resolvedTheme}
        onToggleTheme={handleToggleTheme}
        health={layoutHealth}
        healthError={healthError}
      >
        {activeRoute === 'dashboard' && (
          <DashboardPage
            health={health}
            healthError={healthError}
            onRefreshHealth={refreshHealth}
            history={history}
            templates={mergedTemplates}
            testCases={mergedTestCases}
            onNavigate={setActiveRoute}
            onRerunHistory={handleRerunHistory}
          />
        )}

        {activeRoute === 'playground' && (
          <PlaygroundPage
            draft={draft}
            onChangeDraft={setDraft}
            onResetDraft={() => setDraft(createBlankDraft(settings))}
            models={models}
            health={health}
            settings={settings}
            onToggleDemoMode={(enabled) => setSettings((prev) => ({ ...prev, demoMode: enabled }))}
            onRecordHistory={handleRecordHistory}
            onRateHistoryEntry={handleRateHistory}
            onSaveAsTemplate={handleSaveAsTemplate}
            onNotify={notify}
          />
        )}

        {activeRoute === 'techniques' && (
          <TechniquesPage techniques={techniques} onTryInPlayground={handleTryTechnique} />
        )}

        {activeRoute === 'library' && (
          <LibraryPage
            templates={mergedTemplates}
            favoriteIds={favoriteTemplateIds}
            onToggleFavorite={handleToggleFavoriteTemplate}
            onUseTemplate={handleUseTemplate}
            onDuplicateTemplate={handleDuplicateTemplate}
            onUpdateTemplate={handleUpdateTemplate}
            onDeleteTemplate={handleDeleteTemplate}
            onNotify={notify}
          />
        )}

        {activeRoute === 'compare' && (
          <ComparePage
            presets={comparisonPresets}
            models={models}
            settings={settings}
            savedComparisons={savedComparisons}
            onSaveComparison={(record) => setSavedComparisons((prev) => [record, ...prev].slice(0, 50))}
            onUpdateComparison={(updated) =>
              setSavedComparisons((prev) => prev.map((c) => (c.id === updated.id ? updated : c)))
            }
            onNotify={notify}
          />
        )}

        {activeRoute === 'history' && (
          <HistoryPage
            history={history}
            onToggleFavorite={(id) =>
              setHistory((prev) =>
                prev.map((h) => (h.id === id ? { ...h, isFavorite: !h.isFavorite } : h))
              )
            }
            onRerunInPlayground={handleRerunHistory}
            onDeleteEntry={(id) => {
              setHistory((prev) => prev.filter((h) => h.id !== id));
              notify('info', 'Removed history record.');
            }}
            onClearHistory={() => {
              setHistory([]);
              notify('info', 'Cleared prompt history.');
            }}
            onNotify={notify}
          />
        )}

        {activeRoute === 'testing' && (
          <TestingLabPage
            testCases={mergedTestCases}
            onUpdateTestCase={(updated) =>
              setTestOverrides((prev) => ({ ...prev, [updated.id]: updated }))
            }
            onResetAllTests={() => {
              setTestOverrides({});
              notify('info', 'Reset all test cases to Pending.');
            }}
            settings={settings}
            onNotify={notify}
          />
        )}

        {activeRoute === 'analytics' && (
          <AnalyticsPage history={history} onNavigate={setActiveRoute} />
        )}

        {activeRoute === 'documentation' && <DocumentationPage />}

        {activeRoute === 'settings' && (
          <SettingsPage
            settings={settings}
            models={models}
            health={health}
            onUpdateSettings={(next) => {
              setSettings(next);
              notify('success', 'Settings updated.');
            }}
            onRestoreDefaults={() => {
              setSettings(DEFAULT_SETTINGS);
              notify('info', 'Restored default settings.');
            }}
            onExportAllData={handleExportAllData}
            onClearAllData={handleClearAllData}
            onRefreshHealth={refreshHealth}
          />
        )}

        {activeRoute === 'about' && <AboutPage />}
      </Layout>

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </ErrorBoundary>
  );
}
