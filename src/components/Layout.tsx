import { useEffect, useState, type ReactNode } from 'react';
import {
  BarChart3,
  ChevronLeft,
  ChevronRight,
  Columns3,
  FileText,
  FlaskConical,
  History,
  Info,
  Layers,
  LayoutDashboard,
  Library,
  Menu,
  Moon,
  Plus,
  Server,
  Settings,
  Sun,
  TerminalSquare,
  X,
} from 'lucide-react';
import type { NavRoute } from '../types/index.ts';
import { BrandLogo } from './BrandLogo.tsx';

interface LayoutHealthSummary {
  ok?: boolean;
  geminiConfigured?: boolean;
  defaultModel?: string;
}

interface LayoutProps {
  activeRoute: NavRoute;
  onNavigate: (route: NavRoute) => void;
  onNewPrompt: () => void;
  resolvedTheme: 'light' | 'dark';
  onToggleTheme: () => void;
  health?: LayoutHealthSummary | null;
  healthError?: string | null;
  children: ReactNode;
}

export type NavGroup = 'WORKSPACE' | 'LEARNING' | 'MONITORING' | 'RESOURCES';

export const NAV_ITEMS: Array<{
  id: NavRoute;
  label: string;
  section: NavGroup;
  icon: typeof LayoutDashboard;
}> = [
  // WORKSPACE
  { id: 'dashboard', label: 'Dashboard', section: 'WORKSPACE', icon: LayoutDashboard },
  { id: 'playground', label: 'Prompt Playground', section: 'WORKSPACE', icon: TerminalSquare },
  { id: 'compare', label: 'Compare Responses', section: 'WORKSPACE', icon: Columns3 },
  // LEARNING
  { id: 'techniques', label: 'Prompt Techniques', section: 'LEARNING', icon: Layers },
  { id: 'library', label: 'Prompt Library', section: 'LEARNING', icon: Library },
  // MONITORING
  { id: 'history', label: 'Prompt History', section: 'MONITORING', icon: History },
  { id: 'testing', label: 'Testing Lab', section: 'MONITORING', icon: FlaskConical },
  { id: 'analytics', label: 'Analytics', section: 'MONITORING', icon: BarChart3 },
  // RESOURCES
  { id: 'documentation', label: 'Documentation', section: 'RESOURCES', icon: FileText },
  { id: 'settings', label: 'Settings', section: 'RESOURCES', icon: Settings },
  { id: 'about', label: 'About Project', section: 'RESOURCES', icon: Info },
];

const NAV_GROUPS: NavGroup[] = ['WORKSPACE', 'LEARNING', 'MONITORING', 'RESOURCES'];

export function Layout({
  activeRoute,
  onNavigate,
  onNewPrompt,
  resolvedTheme,
  onToggleTheme,
  health,
  healthError,
  children,
}: LayoutProps) {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const currentNav = NAV_ITEMS.find((item) => item.id === activeRoute) || NAV_ITEMS[0];

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileMenuOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileMenuOpen]);

  const handleSelectNav = (id: NavRoute) => {
    onNavigate(id);
    setMobileMenuOpen(false);
  };

  const backendReachable = Boolean(health?.ok && !healthError);
  const apiStatusLabel = healthError
    ? 'API Offline'
    : health?.ok
    ? health.geminiConfigured
      ? 'Backend Ready'
      : 'API Key Missing'
    : 'Checking API';

  const apiStatusTooltip = healthError
    ? `Backend unreachable: ${healthError}`
    : health?.ok
    ? `Backend /api/health responded OK (default model: ${health.defaultModel || 'configured'}). Health check confirms server availability, not live model execution.`
    : 'Checking backend /api/health endpoint...';

  return (
    <div className="min-h-screen flex bg-[#F8FAFC] dark:bg-[#0B1120] text-[#0F172A] dark:text-[#F8FAFC] overflow-x-hidden">
      {/* Desktop Sidebar */}
      <aside
        aria-label="Primary navigation"
        className={`hidden lg:flex flex-col shrink-0 border-r border-[#E2E8F0] dark:border-[#253247] bg-white dark:bg-[#111827] transition-[width] duration-200 ${
          sidebarCollapsed ? 'w-[76px]' : 'w-[260px]'
        }`}
      >
        {/* Sidebar Brand Header */}
        <div className="h-16 flex items-center justify-between px-4 border-b border-[#E2E8F0] dark:border-[#253247]">
          <button
            type="button"
            onClick={() => handleSelectNav('dashboard')}
            aria-label="PromptLab AI Dashboard"
            className={`flex items-center rounded-lg text-left transition-opacity hover:opacity-90 ${
              sidebarCollapsed ? 'mx-auto' : ''
            }`}
          >
            <BrandLogo compact={sidebarCollapsed} showTagline={!sidebarCollapsed} />
          </button>
        </div>

        {/* Grouped Navigation */}
        <nav className="flex-1 overflow-y-auto py-4 px-3 space-y-5" aria-label="Workspace sections">
          {NAV_GROUPS.map((group) => {
            const items = NAV_ITEMS.filter((item) => item.section === group);
            return (
              <div key={group} className="space-y-1">
                {!sidebarCollapsed ? (
                  <p className="px-2.5 pb-1 text-[11px] font-semibold tracking-[0.08em] text-[#64748B] dark:text-slate-400">
                    {group}
                  </p>
                ) : (
                  <div className="mx-2 my-1 border-t border-[#E2E8F0] dark:border-[#253247]" />
                )}
                {items.map((item) => {
                  const Icon = item.icon;
                  const isActive = activeRoute === item.id;

                  return (
                    <div key={item.id} className="relative group">
                      <button
                        type="button"
                        onClick={() => handleSelectNav(item.id)}
                        title={sidebarCollapsed ? item.label : undefined}
                        aria-current={isActive ? 'page' : undefined}
                        className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                          isActive
                            ? 'bg-[#4F46E5]/10 dark:bg-[#818CF8]/15 text-[#4F46E5] dark:text-[#818CF8]'
                            : 'text-[#64748B] dark:text-slate-400 hover:bg-slate-100/80 dark:hover:bg-slate-800/70 hover:text-[#0F172A] dark:hover:text-[#F8FAFC]'
                        } ${sidebarCollapsed ? 'justify-center px-0' : ''}`}
                      >
                        <Icon
                          className={`w-4 h-4 shrink-0 ${
                            isActive
                              ? 'text-[#4F46E5] dark:text-[#818CF8]'
                              : 'text-[#64748B] dark:text-slate-400 group-hover:text-[#0F172A] dark:group-hover:text-slate-200'
                          }`}
                        />
                        {!sidebarCollapsed && <span className="truncate">{item.label}</span>}
                      </button>

                      {/* Accessible tooltip when collapsed */}
                      {sidebarCollapsed && (
                        <span
                          role="tooltip"
                          className="pointer-events-none absolute left-full top-1/2 -translate-y-1/2 ml-2.5 z-50 px-2.5 py-1 rounded-md bg-[#0F172A] dark:bg-slate-800 text-white text-xs font-medium shadow-md opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 transition-opacity whitespace-nowrap"
                        >
                          {item.label}
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            );
          })}
        </nav>

        {/* Sidebar Footer: Backend Connectivity + Attribution + Collapse */}
        <div className="p-3 border-t border-[#E2E8F0] dark:border-[#253247] space-y-2.5">
          <div
            title={apiStatusTooltip}
            className={`flex items-center gap-2 rounded-lg border border-[#E2E8F0] dark:border-[#253247] bg-[#F8FAFC] dark:bg-[#0B1120] px-2.5 py-2 text-xs ${
              sidebarCollapsed ? 'justify-center px-0' : 'justify-between'
            }`}
          >
            <span className="inline-flex items-center gap-2 min-w-0">
              <Server
                className={`w-3.5 h-3.5 shrink-0 ${
                  backendReachable
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : healthError
                    ? 'text-rose-600 dark:text-rose-400'
                    : 'text-amber-600 dark:text-amber-400'
                }`}
              />
              {!sidebarCollapsed && (
                <span className="truncate font-medium text-[#0F172A] dark:text-slate-200">
                  {apiStatusLabel}
                </span>
              )}
            </span>
            {!sidebarCollapsed && (
              <span
                className={`text-[11px] font-medium shrink-0 ${
                  backendReachable
                    ? 'text-emerald-700 dark:text-emerald-400'
                    : healthError
                    ? 'text-rose-700 dark:text-rose-400'
                    : 'text-amber-700 dark:text-amber-400'
                }`}
              >
                {backendReachable ? '200 OK' : healthError ? 'Offline' : '...'}
              </span>
            )}
          </div>

          {!sidebarCollapsed && (
            <div className="px-1 text-[11px] leading-snug text-[#64748B] dark:text-slate-400">
              <p className="font-medium text-[#0F172A] dark:text-slate-300 truncate">
                Guruvu Galla Hari
              </p>
              <p className="truncate">Cognevance Technologies</p>
            </div>
          )}

          <button
            type="button"
            onClick={() => setSidebarCollapsed((c) => !c)}
            aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="w-full flex items-center justify-center gap-2 px-2.5 py-2 rounded-lg text-xs font-medium text-[#64748B] dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-[#0F172A] dark:hover:text-[#F8FAFC] transition-colors whitespace-nowrap"
          >
            {sidebarCollapsed ? (
              <ChevronRight className="w-4 h-4" />
            ) : (
              <>
                <ChevronLeft className="w-4 h-4" />
                <span>Collapse Sidebar</span>
              </>
            )}
          </button>
        </div>
      </aside>

      {/* Mobile Drawer Overlay */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden flex"
          role="dialog"
          aria-modal="true"
          aria-label="Mobile navigation menu"
        >
          <div
            className="fixed inset-0 bg-[#0B1120]/60 backdrop-blur-[1px]"
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative w-72 max-w-[86vw] bg-white dark:bg-[#111827] border-r border-[#E2E8F0] dark:border-[#253247] flex flex-col h-full z-10 shadow-xl">
            <div className="h-16 flex items-center justify-between px-4 border-b border-[#E2E8F0] dark:border-[#253247]">
              <BrandLogo showTagline />
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close navigation menu"
                className="p-2 rounded-lg text-[#64748B] hover:bg-slate-100 dark:hover:bg-slate-800 dark:text-slate-300"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 overflow-y-auto p-3.5 space-y-5">
              {NAV_GROUPS.map((group) => {
                const items = NAV_ITEMS.filter((item) => item.section === group);
                return (
                  <div key={group} className="space-y-1">
                    <p className="px-2.5 pb-1 text-[11px] font-semibold tracking-[0.08em] text-[#64748B] dark:text-slate-400">
                      {group}
                    </p>
                    {items.map((item) => {
                      const Icon = item.icon;
                      const isActive = activeRoute === item.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => handleSelectNav(item.id)}
                          aria-current={isActive ? 'page' : undefined}
                          className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                            isActive
                              ? 'bg-[#4F46E5]/10 dark:bg-[#818CF8]/15 text-[#4F46E5] dark:text-[#818CF8]'
                              : 'text-[#0F172A] dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                          }`}
                        >
                          <Icon className="w-4 h-4 shrink-0" />
                          <span>{item.label}</span>
                        </button>
                      );
                    })}
                  </div>
                );
              })}
            </nav>
            <div className="p-3.5 border-t border-[#E2E8F0] dark:border-[#253247] space-y-2 text-xs">
              <div className="flex items-center justify-between text-[#64748B] dark:text-slate-400">
                <span className="inline-flex items-center gap-1.5">
                  <Server
                    className={`w-3.5 h-3.5 ${
                      backendReachable
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : 'text-rose-600 dark:text-rose-400'
                    }`}
                  />
                  <span>{apiStatusLabel}</span>
                </span>
                <span className="font-mono text-[11px]">
                  {backendReachable ? 'OK' : 'Offline'}
                </span>
              </div>
              <p className="text-[11px] text-[#64748B] dark:text-slate-400">
                Guruvu Galla Hari · Cognevance Technologies
              </p>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Shell */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar: Breadcrumb on left, clean controls on right */}
        <header className="h-16 sticky top-0 z-30 flex items-center justify-between gap-3 px-4 sm:px-6 border-b border-[#E2E8F0] dark:border-[#253247] bg-white/95 dark:bg-[#111827]/95 backdrop-blur-sm">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 -ml-2 rounded-lg text-[#64748B] dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="text-[#64748B] dark:text-slate-400 hidden sm:inline whitespace-nowrap text-xs font-medium tracking-wide">
                {currentNav.section}
              </span>
              <span
                className="text-slate-300 dark:text-slate-600 hidden sm:inline"
                aria-hidden="true"
              >
                /
              </span>
              <span className="font-display font-semibold text-[#0F172A] dark:text-[#F8FAFC] truncate">
                {currentNav.label}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onToggleTheme}
              title={resolvedTheme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              aria-label={resolvedTheme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
              className="p-2 rounded-lg border border-[#E2E8F0] dark:border-[#253247] bg-white dark:bg-[#0B1120] text-[#64748B] dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-[#0F172A] dark:hover:text-white transition-colors"
            >
              {resolvedTheme === 'dark' ? (
                <Sun className="w-4 h-4" />
              ) : (
                <Moon className="w-4 h-4" />
              )}
            </button>
            <button
              type="button"
              onClick={onNewPrompt}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#4F46E5] hover:bg-[#4338CA] dark:bg-[#6366F1] dark:hover:bg-[#4F46E5] text-white text-xs font-medium shadow-xs transition-colors whitespace-nowrap shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>New Prompt</span>
            </button>
          </div>
        </header>

        <main className="flex-1 w-full max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-6">
          {children}
        </main>
      </div>
    </div>
  );
}
