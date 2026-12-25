export const SUBSCRIPTION_CATEGORIES = [
  'Entertainment',
  'Productivity',
  'Cloud & Dev',
  'Fitness & Health',
  'Utilities',
  'Finance',
  'Education',
  'Other',
];

export const BILLING_CYCLES = [
  { value: 'weekly', label: 'Weekly' },
  { value: 'monthly', label: 'Monthly' },
  { value: 'quarterly', label: 'Quarterly' },
  { value: 'yearly', label: 'Yearly' },
];

export const SUBSCRIPTION_STATUSES = [
  { value: 'active', label: 'Active' },
  { value: 'trial', label: 'Trial' },
  { value: 'paused', label: 'Paused' },
  { value: 'cancelled', label: 'Cancelled' },
];

export const SUPPORTED_CURRENCIES = ['USD', 'INR', 'EUR', 'GBP', 'CAD', 'AUD'];

export const CATEGORY_COLORS = {
  'Cloud & Dev': '#4f46e5',
  Entertainment: '#ec4899',
  Productivity: '#0891b2',
  'Fitness & Health': '#059669',
  Utilities: '#64748b',
  Finance: '#d97706',
  Education: '#7c3aed',
  Other: '#94a3b8',
};

export function formatCurrency(amount, currency = 'USD') {
  const num = Number(amount) || 0;
  try {
    return new Intl.NumberFormat(undefined, {
      style: 'currency',
      currency,
      maximumFractionDigits: 2,
    }).format(num);
  } catch {
    return `${currency} ${num.toFixed(2)}`;
  }
}

export function formatDate(dateInput) {
  if (!dateInput) return '—';
  const date = new Date(dateInput);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  });
}

export function toDateInputValue(dateInput) {
  if (!dateInput) {
    const today = new Date();
    return today.toISOString().slice(0, 10);
  }
  const date = new Date(dateInput);
  if (Number.isNaN(date.getTime())) return '';
  return date.toISOString().slice(0, 10);
}

export function formatDaysUntil(days) {
  if (days < 0) {
    const abs = Math.abs(days);
    return `${abs}d overdue`;
  }
  if (days === 0) return 'Due today';
  if (days === 1) return 'Tomorrow';
  return `In ${days} days`;
}
