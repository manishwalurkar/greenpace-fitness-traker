/**
 * Primary responsive navigation shell.
 * - Mobile (< lg): compact sticky top bar + fixed bottom 5-tab bar
 *   (Home, Week, Diet, Progress, Profile). Workout opens from Home or Week.
 * - Desktop (>= lg): crisp left sidebar rail + spacious main workspace container.
 */

import type { ReactNode } from 'react';
import { Calendar, ChartLine, Dumbbell, Flame, Home, User, Utensils } from 'lucide-react';
import type { TabId } from '../types/fitness';

interface AppShellProps {
  activeTab: TabId;
  onSelectTab: (tab: TabId) => void;
  streak: number;
  children: ReactNode;
}

const NAV_ITEMS: { id: TabId; label: string; icon: typeof Home }[] = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'week', label: 'Week', icon: Calendar },
  { id: 'diet', label: 'Diet', icon: Utensils },
  { id: 'progress', label: 'Progress', icon: ChartLine },
  { id: 'profile', label: 'Profile', icon: User },
];

export function AppShell({ activeTab, onSelectTab, streak, children }: AppShellProps) {
  return (
    <div className="min-h-screen bg-white text-neutral-900 dark:bg-[#0b1110] dark:text-neutral-100 lg:flex">
      {/* Desktop sidebar rail */}
      <aside className="hidden lg:flex lg:w-60 lg:shrink-0 lg:flex-col lg:border-r lg:border-neutral-200 lg:bg-neutral-50/60 lg:px-4 lg:py-6 dark:lg:border-neutral-800 dark:lg:bg-[#0f1715]">
        <div className="flex items-center gap-2.5 px-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-green-600 text-white">
            <Dumbbell className="h-5 w-5" />
          </div>
          <span className="font-display text-lg font-bold tracking-tight text-neutral-900 whitespace-nowrap dark:text-neutral-100">
            GreenPace
          </span>
        </div>

        <nav className="mt-8 flex flex-1 flex-col gap-1" aria-label="Primary navigation">
          {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => onSelectTab(id)}
                aria-current={active ? 'page' : undefined}
                className={`flex min-h-[46px] items-center gap-3 rounded-xl px-3.5 text-sm font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-green-600/10 text-green-700 font-semibold dark:bg-green-500/15 dark:text-green-400'
                    : 'text-neutral-600 hover:bg-neutral-200/60 hover:text-neutral-900 dark:text-neutral-400 dark:hover:bg-neutral-800/70 dark:hover:text-neutral-100'
                }`}
              >
                <Icon className="h-5 w-5 shrink-0" strokeWidth={active ? 2.25 : 1.85} />
                <span>{label}</span>
              </button>
            );
          })}
        </nav>

        <div className="mt-auto rounded-2xl border border-neutral-200 bg-white p-4 dark:border-neutral-800 dark:bg-[#131c1a]">
          <div className="flex items-center gap-2 text-sm font-semibold text-neutral-900 dark:text-neutral-100">
            <Flame className="h-4 w-4 text-green-600 dark:text-green-400" />
            <span className="tabular-nums">
              {streak} {streak === 1 ? 'day' : 'days'} streak
            </span>
          </div>
          <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">
            Sunday rest keeps your streak safe. Stored offline.
          </p>
        </div>
      </aside>

      {/* Main viewport column */}
      <div className="flex min-h-screen flex-1 flex-col">
        {/* Compact mobile top bar */}
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-neutral-200/80 bg-white/95 px-4 pt-safe backdrop-blur-md lg:hidden dark:border-neutral-800 dark:bg-[#0b1110]/95">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-green-600 text-white">
              <Dumbbell className="h-4 w-4" />
            </div>
            <span className="font-display text-base font-bold tracking-tight text-neutral-900 whitespace-nowrap dark:text-neutral-100">
              GreenPace
            </span>
          </div>
          <div className="flex items-center gap-1.5 text-sm font-semibold text-neutral-700 tabular-nums dark:text-neutral-300">
            <Flame className="h-4 w-4 text-green-600 dark:text-green-400" />
            <span>{streak}d</span>
          </div>
        </header>

        <main className="mx-auto w-full max-w-5xl flex-1 px-4 pb-24 pt-5 sm:px-6 lg:px-10 lg:pb-12 lg:pt-8">
          {children}
        </main>

        {/* Fixed mobile bottom 5-tab bar */}
        <nav
          aria-label="Bottom navigation"
          className="fixed bottom-0 left-0 right-0 z-40 border-t border-neutral-200 bg-white/95 pb-safe backdrop-blur-md lg:hidden dark:border-neutral-800 dark:bg-[#0b1110]/95"
        >
          <div className="mx-auto grid h-16 max-w-lg grid-cols-5 items-center">
            {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
              const active = activeTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => onSelectTab(id)}
                  aria-current={active ? 'page' : undefined}
                  className={`flex min-h-[48px] flex-col items-center justify-center gap-1 transition-colors ${
                    active
                      ? 'text-green-700 dark:text-green-400'
                      : 'text-neutral-500 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-neutral-100'
                  }`}
                >
                  <Icon className="h-[21px] w-[21px]" strokeWidth={active ? 2.3 : 1.85} />
                  <span className="text-[11px] font-medium leading-none tracking-tight whitespace-nowrap">
                    {label}
                  </span>
                </button>
              );
            })}
          </div>
        </nav>
      </div>
    </div>
  );
}
