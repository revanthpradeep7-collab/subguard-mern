export const BILLING_CYCLES = ['weekly', 'monthly', 'quarterly', 'yearly'];

export const SUBSCRIPTION_STATUSES = ['active', 'trial', 'paused', 'cancelled'];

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

export const SUPPORTED_CURRENCIES = ['USD', 'INR', 'EUR', 'GBP', 'CAD', 'AUD'];

const MONTHLY_MULTIPLIERS = {
  weekly: 52 / 12,
  monthly: 1,
  quarterly: 1 / 3,
  yearly: 1 / 12,
};

/**
 * Normalize a subscription charge to its equivalent monthly cost.
 */
export function toMonthlyAmount(amount, billingCycle) {
  const numericAmount = Number(amount) || 0;
  const multiplier = MONTHLY_MULTIPLIERS[billingCycle] ?? 1;
  return roundCurrency(numericAmount * multiplier);
}

export function roundCurrency(value) {
  return Math.round((Number(value) + Number.EPSILON) * 100) / 100;
}

/**
 * Advance a renewal date forward by one billing cycle using UTC calendar arithmetic
 * so DST shifts never push a date off by a day.
 */
export function advanceRenewalDate(dateInput, billingCycle) {
  const current = new Date(dateInput);
  const next = new Date(Date.UTC(current.getUTCFullYear(), current.getUTCMonth(), current.getUTCDate()));

  switch (billingCycle) {
    case 'weekly':
      next.setUTCDate(next.getUTCDate() + 7);
      break;
    case 'quarterly':
      addMonthsClamped(next, 3);
      break;
    case 'yearly':
      addMonthsClamped(next, 12);
      break;
    case 'monthly':
    default:
      addMonthsClamped(next, 1);
      break;
  }

  return next;
}

function addMonthsClamped(date, months) {
  const originalDay = date.getUTCDate();
  date.setUTCDate(1);
  date.setUTCMonth(date.getUTCMonth() + months);
  const daysInTargetMonth = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 0)).getUTCDate();
  date.setUTCDate(Math.min(originalDay, daysInTargetMonth));
}

/**
 * Whole calendar days from today (UTC) until target date. Negative means overdue.
 */
export function daysUntil(dateInput, referenceDate = new Date()) {
  const startOfToday = Date.UTC(
    referenceDate.getUTCFullYear(),
    referenceDate.getUTCMonth(),
    referenceDate.getUTCDate()
  );
  const target = new Date(dateInput);
  const startOfTarget = Date.UTC(target.getUTCFullYear(), target.getUTCMonth(), target.getUTCDate());
  return Math.round((startOfTarget - startOfToday) / (1000 * 60 * 60 * 24));
}

/**
 * Neutralize CSV formula injection (Excel/Sheets) and quote safely per RFC 4180.
 */
export function escapeCsvCell(value) {
  const raw = value === null || value === undefined ? '' : String(value);
  const safe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  return `"${safe.replace(/"/g, '""')}"`;
}
