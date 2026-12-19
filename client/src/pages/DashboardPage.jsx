import { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  Download,
  History,
  IndianRupee,
  Layers,
  LogOut,
  Moon,
  Pencil,
  Plus,
  Radar,
  Search,
  Settings,
  Sun,
  Trash2,
} from 'lucide-react';
import { CategoryDonutChart } from '../components/CategoryDonutChart.jsx';
import { HistoryModal } from '../components/HistoryModal.jsx';
import { RenewalTimeline } from '../components/RenewalTimeline.jsx';
import { SettingsModal } from '../components/SettingsModal.jsx';
import { SubscriptionModal } from '../components/SubscriptionModal.jsx';
import { TiltCard } from '../components/TiltCard.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useTheme } from '../context/ThemeContext.jsx';
import { api } from '../services/api.js';
import { CATEGORIES, CATEGORY_COLORS, STATUSES, formatINR, formatShortDate } from '../utils/format.js';

export function DashboardPage() {
  const { user, logout, updatePreferences } = useAuth();
  const { theme, toggleTheme } = useTheme();

  const [summary, setSummary] = useState(null);
  const [subscriptions, setSubscriptions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');

  const [filters, setFilters] = useState({
    search: '',
    category: 'all',
    status: 'all',
    sort: 'nextRenewalDate',
  });

  const [modalOpen, setModalOpen] = useState(false);
  const [editingSub, setEditingSub] = useState(null);
  const [saving, setSaving] = useState(false);
  const [renewingId, setRenewingId] = useState(null);
  const [historySub, setHistorySub] = useState(null);
  const [settingsOpen, setSettingsOpen] = useState(false);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3000);
  };

  const fetchData = useCallback(async () => {
    try {
      setError('');
      const [sumRes, listRes] = await Promise.all([
        api.getDashboardSummary(),
        api.listSubscriptions(filters),
      ]);
      setSummary(sumRes.data);
      setSubscriptions(listRes.data || []);
    } catch (err) {
      setError(err.message || 'Failed to load dashboard data.');
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleSaveSubscription = async (payload) => {
    setSaving(true);
    try {
      if (editingSub) {
        await api.updateSubscription(editingSub.id, payload);
        showToast('Subscription updated.');
      } else {
        await api.createSubscription(payload);
        showToast('Subscription added.');
      }
      await fetchData();
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (sub) => {
    if (!window.confirm(`Delete "${sub.name}" and its renewal history?`)) return;
    try {
      await api.deleteSubscription(sub.id);
      showToast('Subscription deleted.');
      await fetchData();
    } catch (err) {
      setError(err.message || 'Could not delete subscription.');
    }
  };

  const handleMarkRenewed = async (id) => {
    setRenewingId(id);
    try {
      const res = await api.renewSubscription(id);
      const nextDate = formatShortDate(res.data.subscription.nextRenewalDate);
      showToast(`Renewed! Next bill scheduled for ${nextDate}.`);
      await fetchData();
    } catch (err) {
      setError(err.message || 'Could not mark renewal.');
    } finally {
      setRenewingId(null);
    }
  };

  const handleExportCsv = async () => {
    try {
      const blob = await api.exportCsv();
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'subwatch-subscriptions.csv';
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
      showToast('CSV exported.');
    } catch (err) {
      setError(err.message || 'CSV export failed.');
    }
  };

  const handleSavePreferences = async (updates) => {
    await updatePreferences(updates);
    showToast('Preferences saved.');
    await fetchData();
  };

  const kpis = summary?.kpis || {
    monthlyBurn: 0,
    yearlyProjection: 0,
    activeCount: 0,
    pausedCount: 0,
    upcomingCount: 0,
  };

  return (
    <div className="sw-aurora-bg min-h-screen">
      <div className="sw-grid-overlay" aria-hidden="true" />

      <header className="sticky top-0 z-30 border-b border-white/60 bg-white/65 backdrop-blur-xl dark:border-slate-800/70 dark:bg-slate-950/65">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 via-brand-600 to-sky-500 text-white shadow-[0_8px_20px_-6px_rgba(99,102,241,0.65)]">
              <Radar className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-base font-extrabold leading-tight tracking-tight text-slate-900 dark:text-white">
                SubWatch
              </h1>
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Welcome back, {user?.name}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleExportCsv}
              className="hidden items-center gap-1.5 rounded-xl border border-slate-200/80 bg-white/80 px-3 py-2 text-xs font-semibold text-slate-700 shadow-sm backdrop-blur transition hover:-translate-y-0.5 hover:bg-white sm:inline-flex dark:border-slate-700/80 dark:bg-slate-800/70 dark:text-slate-200"
            >
              <Download className="h-3.5 w-3.5" />
              Export CSV
            </button>
            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              className="rounded-xl border border-slate-200/80 bg-white/75 p-2 text-slate-600 shadow-sm transition hover:-translate-y-0.5 dark:border-slate-700/80 dark:bg-slate-800/70 dark:text-slate-300"
              aria-label="Preferences"
            >
              <Settings className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={toggleTheme}
              className="rounded-xl border border-slate-200/80 bg-white/75 p-2 text-slate-600 shadow-sm transition hover:-translate-y-0.5 dark:border-slate-700/80 dark:bg-slate-800/70 dark:text-slate-300"
              aria-label="Toggle theme"
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={logout}
              className="rounded-xl border border-slate-200/80 bg-white/75 p-2 text-slate-600 shadow-sm transition hover:-translate-y-0.5 dark:border-slate-700/80 dark:bg-slate-800/70 dark:text-slate-300"
              aria-label="Sign out"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </header>

      <main className="relative z-10 mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6">
        {toast && (
          <div className="fixed bottom-5 right-5 z-50 rounded-xl bg-gradient-to-r from-indigo-600 to-sky-600 px-4 py-2.5 text-sm font-semibold text-white shadow-[0_14px_30px_-8px_rgba(79,70,229,0.65)]">
            {toast}
          </div>
        )}

        {error && (
          <div className="rounded-xl border border-rose-200 bg-rose-50/90 px-4 py-3 text-sm text-rose-700 backdrop-blur dark:border-rose-500/30 dark:bg-rose-500/15 dark:text-rose-200">
            {error}
          </div>
        )}

        {/* 3D Tilt KPI Cards */}
        <section className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <TiltCard className="p-5">
            <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
              <span className="text-xs font-semibold uppercase tracking-wider">Monthly Burn</span>
              <span className="rounded-lg bg-indigo-500/15 p-1.5 text-indigo-500 dark:text-indigo-300">
                <IndianRupee className="h-4 w-4" />
              </span>
            </div>
            <p className="mt-3 text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
              {formatINR(kpis.monthlyBurn)}
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Normalized across cycles
            </p>
          </TiltCard>

          <TiltCard className="p-5">
            <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
              <span className="text-xs font-semibold uppercase tracking-wider">Yearly Proj.</span>
              <span className="rounded-lg bg-sky-500/15 p-1.5 text-sky-500 dark:text-sky-300">
                <CalendarClock className="h-4 w-4" />
              </span>
            </div>
            <p className="mt-3 text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
              {formatINR(kpis.yearlyProjection)}
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              12× active monthly spend
            </p>
          </TiltCard>

          <TiltCard className="p-5">
            <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
              <span className="text-xs font-semibold uppercase tracking-wider">Active Plans</span>
              <span className="rounded-lg bg-emerald-500/15 p-1.5 text-emerald-500 dark:text-emerald-300">
                <Layers className="h-4 w-4" />
              </span>
            </div>
            <p className="mt-3 text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
              {kpis.activeCount}
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              {kpis.pausedCount} paused
            </p>
          </TiltCard>

          <TiltCard className="p-5">
            <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
              <span className="text-xs font-semibold uppercase tracking-wider">Due Soon</span>
              <span className="rounded-lg bg-amber-500/15 p-1.5 text-amber-500 dark:text-amber-300">
                <AlertTriangle className="h-4 w-4" />
              </span>
            </div>
            <p className="mt-3 text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
              {kpis.upcomingCount}
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Within {summary?.alertWindowDays ?? user?.alertWindowDays ?? 7} days
            </p>
          </TiltCard>
        </section>

        {/* 3D Extruded Donut Chart + 3D Elevated Timeline */}
        <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="sw-glass rounded-2xl p-5 sm:p-6">
            <div className="mb-4">
              <h2 className="text-base font-extrabold tracking-tight text-slate-900 dark:text-white">
                Spend by Category
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Interactive 3D breakdown — hover a slice or legend item to elevate
              </p>
            </div>
            <CategoryDonutChart
              data={summary?.categoryBreakdown || []}
              total={kpis.monthlyBurn}
            />
          </div>

          <div className="sw-glass rounded-2xl p-5 sm:p-6">
            <div className="mb-4">
              <h2 className="text-base font-extrabold tracking-tight text-slate-900 dark:text-white">
                Renewal Timeline
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Chronological view of upcoming active renewals
              </p>
            </div>
            <div className="max-h-72 overflow-y-auto pr-1">
              <RenewalTimeline
                items={summary?.timeline || []}
                alertWindowDays={summary?.alertWindowDays ?? user?.alertWindowDays ?? 7}
                onMarkRenewed={handleMarkRenewed}
                renewingId={renewingId}
                layout="vertical"
              />
            </div>
          </div>
        </section>

        {/* Elevated Glass Subscriptions Table */}
        <section className="sw-glass rounded-2xl p-5 sm:p-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-extrabold tracking-tight text-slate-900 dark:text-white">
                All Subscriptions
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Manage plans, filter by category or status, and log renewals
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleExportCsv}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200/80 bg-white/80 px-3 py-2 text-xs font-semibold text-slate-700 sm:hidden dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              >
                <Download className="h-3.5 w-3.5" />
                CSV
              </button>
              <button
                type="button"
                onClick={() => {
                  setEditingSub(null);
                  setModalOpen(true);
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-indigo-600 via-brand-600 to-sky-600 px-4 py-2 text-sm font-semibold text-white shadow-[0_10px_22px_-8px_rgba(79,70,229,0.65)] transition hover:-translate-y-0.5 hover:brightness-110"
              >
                <Plus className="h-4 w-4" />
                Add Subscription
              </button>
            </div>
          </div>

          <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-4">
            <div className="relative sm:col-span-2">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                type="text"
                placeholder="Search subscriptions..."
                value={filters.search}
                onChange={(e) => setFilters({ ...filters, search: e.target.value })}
                className="w-full rounded-xl border border-slate-300/80 bg-white/80 py-2 pl-9 pr-3 text-sm outline-none transition focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 dark:border-slate-700 dark:bg-slate-950/70"
              />
            </div>

            <select
              value={filters.category}
              onChange={(e) => setFilters({ ...filters, category: e.target.value })}
              className="rounded-xl border border-slate-300/80 bg-white/80 px-3 py-2 text-sm outline-none transition focus:border-brand-500 dark:border-slate-700 dark:bg-slate-950/70"
            >
              <option value="all">All Categories</option>
              {CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>

            <select
              value={filters.status}
              onChange={(e) => setFilters({ ...filters, status: e.target.value })}
              className="rounded-xl border border-slate-300/80 bg-white/80 px-3 py-2 text-sm capitalize outline-none transition focus:border-brand-500 dark:border-slate-700 dark:bg-slate-950/70"
            >
              <option value="all">All Statuses</option>
              {STATUSES.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>

          {loading ? (
            <p className="py-10 text-center text-sm text-slate-500">Loading subscriptions…</p>
          ) : !subscriptions.length ? (
            <p className="py-10 text-center text-sm text-slate-500 dark:text-slate-400">
              No subscriptions match your filters. Click &ldquo;Add Subscription&rdquo; to get started.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[680px] text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200/80 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:border-slate-800 dark:text-slate-400">
                    <th className="pb-3 pr-4">Name</th>
                    <th className="pb-3 pr-4">Category</th>
                    <th className="pb-3 pr-4">Amount</th>
                    <th className="pb-3 pr-4">Monthly Eq.</th>
                    <th className="pb-3 pr-4">Next Renewal</th>
                    <th className="pb-3 pr-4">Status</th>
                    <th className="pb-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200/50 dark:divide-slate-800/80">
                  {subscriptions.map((sub) => (
                    <tr
                      key={sub.id}
                      className="transition hover:bg-white/60 dark:hover:bg-slate-800/40"
                    >
                      <td className="py-3 pr-4 font-semibold text-slate-900 dark:text-slate-100">
                        {sub.name}
                      </td>
                      <td className="py-3 pr-4">
                        <span
                          className="rounded-full px-2.5 py-0.5 text-xs font-semibold text-white shadow-sm"
                          style={{
                            backgroundColor:
                              CATEGORY_COLORS[sub.category] || CATEGORY_COLORS.Other,
                          }}
                        >
                          {sub.category}
                        </span>
                      </td>
                      <td className="py-3 pr-4 text-slate-700 dark:text-slate-300">
                        {formatINR(sub.amount)}{' '}
                        <span className="text-xs text-slate-400">/{sub.billingCycle}</span>
                      </td>
                      <td className="py-3 pr-4 font-semibold text-slate-900 dark:text-slate-100">
                        {formatINR(sub.monthlyEquivalent)}
                      </td>
                      <td className="py-3 pr-4 text-slate-600 dark:text-slate-300">
                        {formatShortDate(sub.nextRenewalDate)}
                      </td>
                      <td className="py-3 pr-4">
                        <span
                          className={`rounded-full px-2 py-0.5 text-xs font-semibold capitalize ${
                            sub.status === 'active'
                              ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300'
                              : sub.status === 'paused'
                              ? 'bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-200'
                              : 'bg-slate-200 text-slate-600 dark:bg-slate-700 dark:text-slate-300'
                          }`}
                        >
                          {sub.status}
                        </span>
                      </td>
                      <td className="py-3 text-right">
                        <div className="inline-flex items-center gap-1">
                          {sub.status !== 'cancelled' && (
                            <button
                              type="button"
                              onClick={() => handleMarkRenewed(sub.id)}
                              disabled={renewingId === sub.id}
                              title="Mark renewed"
                              className="rounded-lg p-1.5 text-emerald-600 hover:bg-emerald-50 dark:text-emerald-400 dark:hover:bg-emerald-500/10"
                            >
                              <CheckCircle2 className="h-4 w-4" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => setHistorySub(sub)}
                            title="Payment history"
                            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
                          >
                            <History className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingSub(sub);
                              setModalOpen(true);
                            }}
                            title="Edit"
                            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(sub)}
                            title="Delete"
                            className="rounded-lg p-1.5 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-500/10"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </main>

      <SubscriptionModal
        open={modalOpen}
        initialData={editingSub}
        onClose={() => setModalOpen(false)}
        onSubmit={handleSaveSubscription}
        submitting={saving}
      />

      <HistoryModal subscription={historySub} onClose={() => setHistorySub(null)} />

      <SettingsModal
        open={settingsOpen}
        user={user}
        onClose={() => setSettingsOpen(false)}
        onSave={handleSavePreferences}
      />
    </div>
  );
}
