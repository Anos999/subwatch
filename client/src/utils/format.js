export const CATEGORIES = [
  'OTT',
  'Cloud',
  'Software',
  'Fitness',
  'Utilities',
  'Education',
  'Other',
];

export const BILLING_CYCLES = ['weekly', 'monthly', 'quarterly', 'yearly'];
export const STATUSES = ['active', 'paused', 'cancelled'];

export const CATEGORY_COLORS = {
  OTT: '#6366f1',
  Cloud: '#0ea5e9',
  Software: '#8b5cf6',
  Fitness: '#10b981',
  Utilities: '#f59e0b',
  Education: '#ec4899',
  Other: '#64748b',
};

export function formatINR(amount) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 2,
  }).format(Number(amount) || 0);
}

export function formatShortDate(dateValue) {
  if (!dateValue) return '—';
  return new Date(dateValue).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function toDateInputValue(dateValue) {
  if (!dateValue) {
    return new Date().toISOString().slice(0, 10);
  }
  return new Date(dateValue).toISOString().slice(0, 10);
}
