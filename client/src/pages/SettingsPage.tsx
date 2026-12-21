import { CheckCircle2, Database, KeyRound, LogOut, Moon, Sun, User } from 'lucide-react';
import { useEffect, useState } from 'react';
import { api, setAuthToken } from '../api/client';
import { useApp } from '../context/AppContext';
import { useTheme } from '../context/ThemeContext';
import type { ProviderStatus } from '../types';

export function SettingsPage() {
  const { user, setUser, notify, refreshTripsAndAlerts } = useApp();
  const { theme, setTheme } = useTheme();
  const [providers, setProviders] = useState<ProviderStatus[]>([]);
  const [fullName, setFullName] = useState(user?.fullName || '');
  const [preferredMode, setPreferredMode] = useState<'road' | 'train' | 'both'>(
    user?.preferredMode || 'both'
  );
  const [alertsEnabled, setAlertsEnabled] = useState(user?.alertsEnabled ?? true);

  // Auth form
  const [authTab, setAuthTab] = useState<'login' | 'signup'>('login');
  const [email, setEmail] = useState('traveller@yatraiq.demo');
  const [password, setPassword] = useState('demo1234');
  const [signupName, setSignupName] = useState('');

  useEffect(() => {
    setFullName(user?.fullName || '');
    setPreferredMode(user?.preferredMode || 'both');
    setAlertsEnabled(user?.alertsEnabled ?? true);
  }, [user]);

  useEffect(() => {
    api
      .getProviders()
      .then((res) => setProviders(res.providers))
      .catch(() => undefined);
  }, []);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await api.updateProfile({ fullName, preferredMode, alertsEnabled });
      setUser(res.user);
      notify('Profile preferences saved.', 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to save profile.', 'error');
    }
  };

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res =
        authTab === 'login'
          ? await api.login(email, password)
          : await api.signup(signupName, email, password);
      setAuthToken(res.token);
      setUser(res.user);
      await refreshTripsAndAlerts();
      notify(`Signed in as ${res.user.fullName}`, 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Authentication failed.', 'error');
    }
  };

  const handleSignOut = () => {
    setAuthToken(null);
    void refreshTripsAndAlerts();
    api
      .getMe()
      .then((res) => setUser(res.user))
      .catch(() => setUser(null));
    notify('Switched back to demo traveller session.', 'info');
  };

  return (
    <div className="animate-in mx-auto max-w-5xl px-4 py-8 sm:px-6">
      <div className="mb-6">
        <h1 className="text-2xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">
          Profile & Settings
        </h1>
        <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
          Manage your account preferences, appearance, and external data provider integrations.
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        {/* Profile Preferences */}
        <form onSubmit={handleSaveProfile} className="card space-y-4 p-5">
          <div className="flex items-center gap-2 border-b border-[var(--border)] pb-3">
            <User className="h-4 w-4 text-zinc-500" />
            <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
              Traveller profile
            </h2>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-zinc-500">Full name</label>
            <input
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="input-base h-9 w-full px-3 text-sm"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-zinc-500">
              Preferred travel mode
            </label>
            <select
              value={preferredMode}
              onChange={(e) => setPreferredMode(e.target.value as 'road' | 'train' | 'both')}
              className="input-base h-9 w-full px-3 text-sm"
            >
              <option value="both">Both Road & Rail</option>
              <option value="road">Road Traffic Focus</option>
              <option value="train">Railway Focus</option>
            </select>
          </div>

          <label className="flex items-center justify-between rounded-lg border border-[var(--border)] px-3 py-2.5 text-xs">
            <span className="font-medium text-zinc-800 dark:text-zinc-200">
              Disruption & congestion alerts
            </span>
            <input
              type="checkbox"
              checked={alertsEnabled}
              onChange={(e) => setAlertsEnabled(e.target.checked)}
              className="h-4 w-4 accent-blue-600"
            />
          </label>

          <div className="flex items-center justify-between pt-1">
            <span className="text-[11px] text-zinc-500">{user?.email}</span>
            <button type="submit" className="btn-primary h-8 px-4 text-xs">
              Save changes
            </button>
          </div>
        </form>

        {/* Account Auth & Theme */}
        <div className="space-y-6">
          <div className="card p-5">
            <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">Appearance</h2>
            <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
              Maps automatically switch between light and dark basemaps.
            </p>
            <div className="mt-3 grid grid-cols-2 gap-2.5">
              <button
                onClick={() => setTheme('light')}
                className={`flex items-center justify-center gap-2 rounded-lg border py-2.5 text-xs font-medium ${
                  theme === 'light'
                    ? 'border-blue-500 bg-blue-50/50 text-blue-700'
                    : 'border-[var(--border)] text-zinc-600 dark:text-zinc-300'
                }`}
              >
                <Sun className="h-4 w-4" /> Light
              </button>
              <button
                onClick={() => setTheme('dark')}
                className={`flex items-center justify-center gap-2 rounded-lg border py-2.5 text-xs font-medium ${
                  theme === 'dark'
                    ? 'border-blue-500 bg-blue-950/40 text-blue-300'
                    : 'border-[var(--border)] text-zinc-600 dark:text-zinc-300'
                }`}
              >
                <Moon className="h-4 w-4" /> Dark
              </button>
            </div>
          </div>

          <form onSubmit={handleAuth} className="card space-y-3 p-5">
            <div className="flex items-center justify-between border-b border-[var(--border)] pb-3">
              <div className="flex items-center gap-2">
                <KeyRound className="h-4 w-4 text-zinc-500" />
                <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                  Account session
                </h2>
              </div>
              <div className="flex gap-1 text-[11px]">
                <button
                  type="button"
                  onClick={() => setAuthTab('login')}
                  className={`rounded px-2 py-0.5 font-medium ${
                    authTab === 'login' ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900' : 'text-zinc-500'
                  }`}
                >
                  Sign in
                </button>
                <button
                  type="button"
                  onClick={() => setAuthTab('signup')}
                  className={`rounded px-2 py-0.5 font-medium ${
                    authTab === 'signup' ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900' : 'text-zinc-500'
                  }`}
                >
                  Create account
                </button>
              </div>
            </div>

            {authTab === 'signup' && (
              <input
                value={signupName}
                onChange={(e) => setSignupName(e.target.value)}
                placeholder="Full name"
                className="input-base h-9 w-full px-3 text-xs"
                required
              />
            )}
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Email address"
              className="input-base h-9 w-full px-3 text-xs"
              required
            />
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Password"
              className="input-base h-9 w-full px-3 text-xs"
              required
            />
            <div className="flex items-center gap-2 pt-1">
              <button type="submit" className="btn-primary h-8 flex-1 text-xs">
                {authTab === 'login' ? 'Sign in (scrypt auth)' : 'Register account'}
              </button>
              <button
                type="button"
                onClick={handleSignOut}
                className="btn-secondary inline-flex h-8 items-center gap-1 px-3 text-xs"
              >
                <LogOut className="h-3.5 w-3.5" /> Reset
              </button>
            </div>
          </form>
        </div>
      </div>

      {/* Data Provider Integration Matrix */}
      <div className="card mt-6 overflow-hidden">
        <div className="flex items-center justify-between border-b border-[var(--border)] px-5 py-3.5">
          <div className="flex items-center gap-2">
            <Database className="h-4 w-4 text-zinc-500" />
            <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
              Data providers & API integration status
            </h2>
          </div>
          <span className="font-mono-num text-[11px] text-zinc-500">
            Configure via server/.env
          </span>
        </div>

        <div className="divide-y divide-[var(--border)]">
          {providers.map((p) => (
            <div
              key={p.id}
              className="flex flex-col justify-between gap-2 px-5 py-3.5 sm:flex-row sm:items-center"
            >
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                    {p.name}
                  </span>
                  <span className="text-[11px] text-zinc-500">· {p.provider}</span>
                </div>
                <p className="mt-0.5 text-[11px] text-zinc-500 dark:text-zinc-400">{p.note}</p>
              </div>
              <span
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-md border px-2 py-0.5 text-[11px] font-medium ${
                  p.mode === 'live'
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-300'
                    : 'border-dashed border-zinc-300 bg-zinc-50 text-zinc-600 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-400'
                }`}
              >
                <CheckCircle2 className="h-3 w-3" />
                {p.mode === 'live' ? 'Live connected' : 'Demo mode'}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
