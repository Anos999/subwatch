import { useEffect, useState } from 'react';
import { History, X } from 'lucide-react';
import { api } from '../services/api.js';
import { formatINR, formatShortDate } from '../utils/format.js';

export function HistoryModal({ subscription, onClose }) {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!subscription) return;
    let active = true;
    setLoading(true);
    setError('');
    api
      .getSubscriptionHistory(subscription.id)
      .then((res) => {
        if (active) setLogs(res.data || []);
      })
      .catch((err) => {
        if (active) setError(err.message || 'Could not load renewal history.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [subscription]);

  if (!subscription) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <History className="h-5 w-5 text-brand-500" />
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              {subscription.name} History
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
            aria-label="Close modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {loading && <p className="py-6 text-center text-sm text-slate-500">Loading history…</p>}
        {error && (
          <p className="rounded-lg bg-rose-50 p-3 text-sm text-rose-700 dark:bg-rose-500/10 dark:text-rose-300">
            {error}
          </p>
        )}
        {!loading && !error && !logs.length && (
          <p className="py-6 text-center text-sm text-slate-500 dark:text-slate-400">
            No renewal payments logged yet. Click &ldquo;Mark Renewed&rdquo; when you pay a bill.
          </p>
        )}

        {!loading && logs.length > 0 && (
          <ul className="max-h-72 space-y-2.5 overflow-y-auto pr-1">
            {logs.map((log) => (
              <li
                key={log.id}
                className="flex items-center justify-between rounded-lg border border-slate-200 p-3 text-sm dark:border-slate-800"
              >
                <div>
                  <p className="font-semibold text-slate-900 dark:text-slate-100">
                    {formatINR(log.paidAmount)}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {formatShortDate(log.previousRenewalDate)} → {formatShortDate(log.newRenewalDate)}
                  </p>
                </div>
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  Paid {formatShortDate(log.paidAt)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
