'use client';

import React, { useEffect, useState } from 'react';
import {
  BarChart3,
  BookOpen,
  Boxes,
  Cpu,
  LayoutDashboard,
  Menu,
  Moon,
  Sun,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import type { RouterMode } from '@/lib/research-data';
import type { RoutedTurnResult } from '@/lib/router-logic';
import { OverviewView } from './OverviewView';
import { SimulatorView } from './SimulatorView';
import { BenchmarksView } from './BenchmarksView';
import { ModelsView } from './ModelsView';
import { ResearchView } from './ResearchView';

type ViewId = 'overview' | 'simulator' | 'benchmarks' | 'models' | 'research';

const NAV_ITEMS: Array<{ id: ViewId; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'simulator', label: 'Simulator', icon: Cpu },
  { id: 'benchmarks', label: 'Benchmarks', icon: BarChart3 },
  { id: 'models', label: 'Model Pool', icon: Boxes },
  { id: 'research', label: 'Research', icon: BookOpen },
];

const VIEW_TITLES: Record<ViewId, string> = {
  overview: 'Overview',
  simulator: 'Per-Turn Simulator',
  benchmarks: 'Benchmarks & Results',
  models: 'Model Pool & 3D Space',
  research: 'Research & Architecture',
};

const STORAGE_EPISODE_KEY = 'smart-llm-router-episode-v1';
const STORAGE_THEME_KEY = 'smart-llm-router-theme-v1';

export function DashboardShell() {
  const [activeView, setActiveView] = useState<ViewId>('overview');
  const [routerMode, setRouterMode] = useState<RouterMode>('dual-local');
  const [episode, setEpisode] = useState<RoutedTurnResult[]>([]);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isDark, setIsDark] = useState(false);
  const [hydrated, setHydrated] = useState(false);

  // Hydrate theme & persisted simulator episode from localStorage
  useEffect(() => {
    const id = window.setTimeout(() => {
      try {
        const savedTheme = window.localStorage.getItem(STORAGE_THEME_KEY);
        if (savedTheme === 'dark') {
          document.documentElement.classList.add('dark');
          setIsDark(true);
        } else {
          document.documentElement.classList.remove('dark');
          setIsDark(false);
        }

        const savedEpisode = window.localStorage.getItem(STORAGE_EPISODE_KEY);
        if (savedEpisode) {
          const parsed = JSON.parse(savedEpisode) as RoutedTurnResult[];
          if (Array.isArray(parsed)) {
            setEpisode(parsed);
          }
        }
      } catch {
        // Ignore storage errors
      } finally {
        setHydrated(true);
      }
    }, 0);
    return () => window.clearTimeout(id);
  }, []);

  // Persist episode updates
  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(STORAGE_EPISODE_KEY, JSON.stringify(episode));
    } catch {
      // Ignore quota errors
    }
  }, [episode, hydrated]);

  const toggleTheme = () => {
    const next = !isDark;
    setIsDark(next);
    if (next) {
      document.documentElement.classList.add('dark');
      window.localStorage.setItem(STORAGE_THEME_KEY, 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      window.localStorage.setItem(STORAGE_THEME_KEY, 'light');
    }
  };

  const navigate = (view: ViewId) => {
    setActiveView(view);
    setMobileMenuOpen(false);
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const activeDemoModelId =
    episode.length > 0 && episode[episode.length - 1].mode === routerMode
      ? episode[episode.length - 1].selectedModel.id
      : routerMode === 'dual-local'
        ? 'local-small'
        : 'deepseek-v3.2';

  const sidebarContent = (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4 dark:border-slate-800">
        <button
          type="button"
          onClick={() => navigate('overview')}
          className="text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
        >
          <span className="block font-display text-sm font-bold tracking-tight text-slate-900 dark:text-white">
            Smart LLM Router
          </span>
          <span className="block text-[11px] text-slate-500 dark:text-slate-400">
            Cost-Efficient AI
          </span>
        </button>
        <button
          type="button"
          onClick={() => setMobileMenuOpen(false)}
          aria-label="Close navigation menu"
          className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 lg:hidden dark:text-slate-400 dark:hover:bg-slate-800"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <nav aria-label="Dashboard navigation" className="flex-1 space-y-1 px-3 py-4">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeView === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => navigate(item.id)}
              aria-current={active ? 'page' : undefined}
              className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors whitespace-nowrap ${
                active
                  ? 'bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/70 dark:hover:text-slate-100'
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span>{item.label}</span>
              {item.id === 'simulator' && episode.length > 0 && (
                <span className="ml-auto font-mono text-[11px] text-slate-500 tabular-nums dark:text-slate-400">
                  {episode.length}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      <div className="border-t border-slate-200 p-4 dark:border-slate-800">
        <button
          type="button"
          onClick={toggleTheme}
          aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
          className="flex w-full items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-200 dark:hover:bg-slate-800"
        >
          <span>{isDark ? 'Light mode' : 'Dark mode'}</span>
          {isDark ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
        </button>
        <p className="mt-3 text-[11px] text-slate-500 dark:text-slate-400">
          Per-Turn Model Router · ACL 2026
        </p>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#F6F8FB] dark:bg-[#090E1A]">
      {/* Desktop Sidebar */}
      <aside className="hidden w-[248px] shrink-0 border-r border-slate-200 bg-white lg:sticky lg:top-0 lg:block lg:h-screen dark:border-slate-800 dark:bg-[#0D1322]">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.16 }}
              onClick={() => setMobileMenuOpen(false)}
              className="fixed inset-0 z-40 bg-slate-950/50 lg:hidden"
            />
            <motion.aside
              initial={{ x: -260 }}
              animate={{ x: 0 }}
              exit={{ x: -260 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              className="fixed inset-y-0 left-0 z-50 w-[256px] border-r border-slate-200 bg-white lg:hidden dark:border-slate-800 dark:bg-[#0D1322]"
            >
              {sidebarContent}
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Clean 3-Zone Single-Row Top Header */}
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-4 border-b border-slate-200 bg-white/95 px-4 sm:px-6 lg:px-8 dark:border-slate-800 dark:bg-[#0D1322]/95">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="rounded-md p-1.5 text-slate-600 hover:bg-slate-100 lg:hidden dark:text-slate-300 dark:hover:bg-slate-800"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="flex min-w-0 items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              <span className="hidden truncate font-medium sm:inline">Dashboard</span>
              <span aria-hidden="true" className="hidden sm:inline">/</span>
              <span className="truncate font-semibold text-slate-900 dark:text-white">
                {VIEW_TITLES[activeView]}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => navigate(activeView === 'simulator' ? 'benchmarks' : 'simulator')}
            className="shrink-0 rounded-lg bg-slate-900 px-3.5 py-1.5 text-xs font-medium text-white transition-colors hover:bg-slate-800 whitespace-nowrap dark:bg-blue-600 dark:hover:bg-blue-700"
          >
            {activeView === 'simulator' ? 'View Benchmarks' : 'Run Simulator'}
          </button>
        </header>

        <main className="mx-auto w-full max-w-[1320px] flex-1 px-4 py-6 sm:px-6 lg:px-8">
          <motion.div
            key={activeView}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
          >
            {activeView === 'overview' && (
              <OverviewView
                routerMode={routerMode}
                onRouterModeChange={setRouterMode}
                activeDemoModelId={activeDemoModelId}
                onNavigate={navigate}
              />
            )}
            {activeView === 'simulator' && (
              <SimulatorView
                routerMode={routerMode}
                onRouterModeChange={setRouterMode}
                episode={episode}
                onAddTurn={(turn) => setEpisode((prev) => [...prev, turn])}
                onAddTurns={(turns) => setEpisode((prev) => [...prev, ...turns])}
                onClearEpisode={() => setEpisode([])}
              />
            )}
            {activeView === 'benchmarks' && <BenchmarksView />}
            {activeView === 'models' && <ModelsView />}
            {activeView === 'research' && <ResearchView />}
          </motion.div>
        </main>
      </div>
    </div>
  );
}
