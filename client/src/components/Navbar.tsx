import { Menu, Moon, Settings, Sun, X } from 'lucide-react';
import { useState } from 'react';
import { useApp } from '../context/AppContext';
import { useTheme } from '../context/ThemeContext';
import type { PageId } from '../types';
import { Logo } from './Logo';

const PRIMARY_NAV: Array<{ id: PageId; label: string }> = [
  { id: 'explore', label: 'Explore' },
  { id: 'traffic', label: 'Traffic Intelligence' },
  { id: 'railway', label: 'Railway Intelligence' },
  { id: 'trips', label: 'My Trips' },
];

export function Navbar() {
  const { page, navigate, unreadAlertsCount, user } = useApp();
  const { theme, toggleTheme } = useTheme();
  const [mobileOpen, setMobileOpen] = useState(false);

  const isActive = (id: PageId) => {
    if (page === id) return true;
    if (id === 'railway' && page === 'emergency') return true;
    return false;
  };

  return (
    <header className="sticky top-0 z-40 border-b border-[var(--border)] bg-[var(--surface)]/90 backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-7xl items-center justify-between px-4 sm:px-6">
        {/* Brand */}
        <button
          onClick={() => navigate('landing')}
          className="flex items-center gap-2.5 text-left transition-opacity hover:opacity-85"
        >
          <Logo size={24} />
          <div className="flex items-baseline gap-1.5">
            <span className="text-sm font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">
              YatraIQ
            </span>
            <span className="hidden rounded border border-dashed border-zinc-300 px-1.5 py-0.2 text-[10px] font-medium text-zinc-500 sm:inline dark:border-zinc-700 dark:text-zinc-400">
              DEMO
            </span>
          </div>
        </button>

        {/* Primary 4 Nav Links */}
        <nav className="hidden items-center gap-1 md:flex" aria-label="Main navigation">
          {PRIMARY_NAV.map((item) => {
            const active = isActive(item.id);
            return (
              <button
                key={item.id}
                onClick={() => navigate(item.id)}
                className={`relative rounded-md px-3 py-1.5 text-[13px] font-medium transition-colors ${
                  active
                    ? 'bg-zinc-100 text-zinc-900 dark:bg-zinc-800/80 dark:text-zinc-100'
                    : 'text-zinc-600 hover:bg-zinc-50 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-900 dark:hover:text-zinc-100'
                }`}
              >
                <span className="flex items-center gap-1.5">
                  {item.label}
                  {item.id === 'trips' && unreadAlertsCount > 0 && (
                    <span className="font-mono-num flex h-4 min-w-4 items-center justify-center rounded-full bg-blue-600 px-1 text-[10px] font-semibold text-white">
                      {unreadAlertsCount}
                    </span>
                  )}
                </span>
              </button>
            );
          })}
        </nav>

        {/* Right Controls */}
        <div className="flex items-center gap-1.5">
          <button
            onClick={toggleTheme}
            className="flex h-8 w-8 items-center justify-center rounded-md border border-transparent text-zinc-500 transition-colors hover:border-[var(--border)] hover:bg-[var(--surface-muted)] hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100"
            aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
            title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
          >
            {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>

          <button
            onClick={() => navigate('settings')}
            className={`hidden h-8 items-center gap-2 rounded-md border px-2.5 text-xs font-medium transition-colors sm:flex ${
              page === 'settings'
                ? 'border-[var(--border-strong)] bg-[var(--surface-muted)] text-zinc-900 dark:text-zinc-100'
                : 'border-[var(--border)] text-zinc-600 hover:bg-[var(--surface-muted)] hover:text-zinc-900 dark:text-zinc-300 dark:hover:text-zinc-100'
            }`}
            aria-label="Profile and Settings"
          >
            <Settings className="h-3.5 w-3.5" />
            <span>{user ? user.fullName.split(' ')[0] : 'Settings'}</span>
          </button>

          <button
            onClick={() => setMobileOpen((o) => !o)}
            className="flex h-8 w-8 items-center justify-center rounded-md border border-[var(--border)] text-zinc-600 md:hidden dark:text-zinc-300"
            aria-label="Toggle navigation menu"
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="border-t border-[var(--border)] bg-[var(--surface)] px-4 py-3 md:hidden">
          <div className="flex flex-col gap-1">
            {PRIMARY_NAV.map((item) => (
              <button
                key={item.id}
                onClick={() => {
                  navigate(item.id);
                  setMobileOpen(false);
                }}
                className={`flex items-center justify-between rounded-md px-3 py-2 text-left text-sm font-medium ${
                  isActive(item.id)
                    ? 'bg-zinc-100 text-zinc-900 dark:bg-zinc-800 dark:text-zinc-100'
                    : 'text-zinc-600 dark:text-zinc-400'
                }`}
              >
                <span>{item.label}</span>
                {item.id === 'trips' && unreadAlertsCount > 0 && (
                  <span className="font-mono-num rounded-full bg-blue-600 px-1.5 py-0.5 text-[10px] text-white">
                    {unreadAlertsCount}
                  </span>
                )}
              </button>
            ))}
            <button
              onClick={() => {
                navigate('settings');
                setMobileOpen(false);
              }}
              className="mt-1 flex items-center gap-2 rounded-md border-t border-[var(--border)] px-3 pt-3 pb-1 text-sm font-medium text-zinc-600 dark:text-zinc-400"
            >
              <Settings className="h-4 w-4" />
              <span>Profile & Settings</span>
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
