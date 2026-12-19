const BILLING_CYCLE_MONTHS = {
  monthly: 1,
  quarterly: 3,
  yearly: 12,
};

/**
 * Normalizes any subscription billing amount to its monthly INR equivalent.
 */
export function normalizeToMonthly(amount, billingCycle) {
  const value = Number(amount);
  if (!Number.isFinite(value) || value < 0) return 0;

  switch (billingCycle) {
    case 'weekly':
      return Number(((value * 52) / 12).toFixed(2));
    case 'monthly':
      return Number(value.toFixed(2));
    case 'quarterly':
      return Number((value / 3).toFixed(2));
    case 'yearly':
      return Number((value / 12).toFixed(2));
    default:
      return 0;
  }
}

/**
 * Advances a renewal date by one billing cycle in UTC, clamping month-end dates
 * (for example, Jan 31 + 1 month -> Feb 28 on non-leap years, Feb 29 on leap years).
 */
export function advanceRenewalDate(dateInput, billingCycle) {
  const base = new Date(dateInput);
  if (Number.isNaN(base.getTime())) {
    throw new Error('Invalid renewal date');
  }

  const next = new Date(
    Date.UTC(base.getUTCFullYear(), base.getUTCMonth(), base.getUTCDate())
  );

  if (billingCycle === 'weekly') {
    next.setUTCDate(next.getUTCDate() + 7);
    return next;
  }

  const monthsToAdd = BILLING_CYCLE_MONTHS[billingCycle];
  if (!monthsToAdd) {
    throw new Error(`Unsupported billing cycle: ${billingCycle}`);
  }

  const targetDay = next.getUTCDate();
  const totalMonths = next.getUTCMonth() + monthsToAdd;
  const targetYear = next.getUTCFullYear() + Math.floor(totalMonths / 12);
  const targetMonth = totalMonths % 12;

  const daysInTargetMonth = new Date(
    Date.UTC(targetYear, targetMonth + 1, 0)
  ).getUTCDate();

  return new Date(
    Date.UTC(targetYear, targetMonth, Math.min(targetDay, daysInTargetMonth))
  );
}

/**
 * Returns whole days remaining from today (UTC midnight) to targetDate (UTC midnight).
 * Negative values indicate overdue renewals.
 */
export function daysUntil(targetDate, now = new Date()) {
  const todayUtc = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  const target = new Date(targetDate);
  const targetUtc = Date.UTC(
    target.getUTCFullYear(),
    target.getUTCMonth(),
    target.getUTCDate()
  );
  return Math.round((targetUtc - todayUtc) / (1000 * 60 * 60 * 24));
}

/**
 * Escapes a value safely for RFC-4180 CSV export.
 */
export function escapeCsvCell(value) {
  const str = String(value ?? '');
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}
