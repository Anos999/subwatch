import { useState } from 'react';
import {
  ArrowRight,
  BellRing,
  Moon,
  PieChart,
  Radar,
  ShieldCheck,
  Sun,
} from 'lucide-react';
import { TiltCard } from '../components/TiltCard.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useTheme } from '../context/ThemeContext.jsx';

export function AuthPage() {
  const { login, register } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const [mode, setMode] = useState('login');
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [parallax, setParallax] = useState({ x: 0, y: 0 });

  const handleMouseMove = (e) => {
    const x = (e.clientX / window.innerWidth - 0.5) * 22;
    const y = (e.clientY / window.innerHeight - 0.5) * 18;
    setParallax({ x, y });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      if (mode === 'login') {
        await login({ email: form.email, password: form.password });
      } else {
        await register(form);
      }
    } catch (err) {
      setError(err.message || 'Authentication failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="pw-stage flex min-h-screen flex-col" onMouseMove={handleMouseMove}>
      {/* Receding 3D Horizon Grid */}
      <div className="pw-floor-wrap" aria-hidden="true">
        <div className="pw-floor-grid" />
      </div>

      {/* Minimal Top Navbar */}
      <header className="relative z-20 mx-auto flex w-full max-w-6xl items-center justify-between px-5 py-5 sm:px-8">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 via-brand-600 to-sky-500 text-white shadow-[0_0_24px_rgba(99,102,241,0.55)]">
            <Radar className="h-5 w-5" />
          </div>
          <span className="text-lg font-extrabold tracking-tight text-slate-900 dark:text-white">
            SubWatch
          </span>
        </div>

        <button
          type="button"
          onClick={toggleTheme}
          className="sw-glass rounded-xl p-2.5 text-slate-700 transition hover:scale-105 dark:text-slate-200"
          aria-label="Toggle theme"
        >
          {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
        </button>
      </header>

      {/* Split 3D Hero + Floating Glass Auth Card */}
      <main className="relative z-10 mx-auto grid w-full max-w-6xl flex-1 grid-cols-1 items-center gap-12 px-5 pb-14 pt-4 sm:px-8 lg:grid-cols-12">
        {/* Left: Editorial Headline + Interactive 3D Orb */}
        <section className="space-y-7 lg:col-span-7">
          <div className="inline-flex items-center gap-2 rounded-full border border-indigo-400/30 bg-indigo-500/10 px-3.5 py-1 text-xs font-semibold text-indigo-700 backdrop-blur dark:text-indigo-200">
            <span className="h-2 w-2 rounded-full bg-sky-400 shadow-[0_0_10px_#38bdf8]" />
            Personal Subscription &amp; Renewal Radar
          </div>

          <div className="space-y-4">
            <h1 className="text-4xl font-black leading-[1.04] tracking-tight text-slate-900 sm:text-5xl lg:text-6xl dark:text-white">
              Track every bill in{' '}
              <span className="bg-gradient-to-r from-indigo-500 via-sky-400 to-emerald-400 bg-clip-text text-transparent">
                living 3D clarity.
              </span>
            </h1>
            <p className="max-w-xl text-sm leading-relaxed text-slate-600 sm:text-base dark:text-slate-300/90">
              Monitor INR subscriptions across OTT, Cloud, Fitness, and Software with interactive
              category drill-downs, smart renewal timelines, and instant rollover tracking.
            </p>
          </div>

          {/* 3D Gyroscopic Orb Stage with Mouse Parallax */}
          <div className="relative flex items-center justify-center py-4 lg:justify-start">
            <div
              className="relative transition-transform duration-300 ease-out"
              style={{
                transform: `translate3d(${parallax.x}px, ${parallax.y}px, 0)`,
              }}
            >
              <div className="pw-orb-scene">
                <div className="pw-ring pw-ring-3" />
                <div className="pw-ring pw-ring-1">
                  <span className="pw-ring-dot" />
                </div>
                <div className="pw-ring pw-ring-2" />
                <div className="pw-orb-core" />
              </div>

              {/* Floating glass feature chips */}
              <div className="sw-glass pw-float-slow absolute -right-4 top-6 hidden items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold text-slate-800 sm:flex dark:text-slate-100">
                <PieChart className="h-4 w-4 text-indigo-400" />
                3D Drill-Down Chart
              </div>

              <div className="sw-glass pw-float-delayed absolute -left-4 bottom-8 hidden items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold text-slate-800 sm:flex dark:text-slate-100">
                <BellRing className="h-4 w-4 text-amber-400" />
                Smart Renewal Alerts
              </div>
            </div>
          </div>

          <div className="flex flex-wrap gap-5 text-xs font-medium text-slate-600 dark:text-slate-400">
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="h-4 w-4 text-emerald-400" />
              JWT Refresh Rotation
            </span>
            <span className="inline-flex items-center gap-1.5">
              <PieChart className="h-4 w-4 text-indigo-400" />
              Live MongoDB Analytics
            </span>
            <span className="inline-flex items-center gap-1.5">
              <BellRing className="h-4 w-4 text-sky-400" />
              Month-End Safe Rollovers
            </span>
          </div>
        </section>

        {/* Right: Floating 3D Tilt Auth Card */}
        <section className="mx-auto w-full max-w-md lg:col-span-5">
          <TiltCard maxTilt={6} className="p-7 sm:p-8">
            <div className="mb-5">
              <h2 className="text-xl font-extrabold tracking-tight text-slate-900 dark:text-white">
                {mode === 'login' ? 'Welcome back' : 'Create your radar'}
              </h2>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                {mode === 'login'
                  ? 'Sign in to inspect your live subscription analytics.'
                  : 'Start tracking recurring INR plans in seconds.'}
              </p>
            </div>

            <div className="mb-5 grid grid-cols-2 rounded-xl bg-slate-200/70 p-1 backdrop-blur dark:bg-slate-800/80">
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setError('');
                }}
                className={`rounded-lg py-1.5 text-sm font-semibold transition ${
                  mode === 'login'
                    ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-950 dark:text-white'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('register');
                  setError('');
                }}
                className={`rounded-lg py-1.5 text-sm font-semibold transition ${
                  mode === 'register'
                    ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-950 dark:text-white'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                Create Account
              </button>
            </div>

            {error && (
              <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50/90 px-3 py-2 text-sm text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/15 dark:text-rose-200">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              {mode === 'register' && (
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                    Full Name
                  </label>
                  <input
                    type="text"
                    required
                    minLength={2}
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="Your name"
                    className="w-full rounded-xl border border-slate-300/80 bg-white/80 px-3.5 py-2.5 text-sm outline-none transition focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 dark:border-slate-700 dark:bg-slate-950/70"
                  />
                </div>
              )}

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                  Email
                </label>
                <input
                  type="email"
                  required
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  placeholder="demo@subwatch.app"
                  className="w-full rounded-xl border border-slate-300/80 bg-white/80 px-3.5 py-2.5 text-sm outline-none transition focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 dark:border-slate-700 dark:bg-slate-950/70"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                  Password
                </label>
                <input
                  type="password"
                  required
                  minLength={mode === 'register' ? 8 : 1}
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  placeholder="••••••••"
                  className="w-full rounded-xl border border-slate-300/80 bg-white/80 px-3.5 py-2.5 text-sm outline-none transition focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 dark:border-slate-700 dark:bg-slate-950/70"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 via-brand-600 to-sky-500 py-2.5 text-sm font-semibold text-white shadow-[0_14px_30px_-8px_rgba(79,70,229,0.7)] transition hover:-translate-y-0.5 hover:brightness-110 disabled:opacity-60"
              >
                {loading
                  ? 'Please wait…'
                  : mode === 'login'
                  ? 'Sign In'
                  : 'Create Account'}
                {!loading && <ArrowRight className="h-4 w-4" />}
              </button>
            </form>

            <p className="mt-5 text-center text-xs text-slate-500 dark:text-slate-400">
              Seeded demo: <span className="font-mono font-semibold">demo@subwatch.app</span> /{' '}
              <span className="font-mono font-semibold">Demo@1234</span>
            </p>
          </TiltCard>
        </section>
      </main>
    </div>
  );
}
