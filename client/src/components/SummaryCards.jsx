import { CalendarClock, CreditCard, Layers, TrendingUp } from 'lucide-react';
import { formatCurrency } from '../utils/format.js';

export function SummaryCards({ summary }) {
  const currency = summary?.currency || 'USD';
  const monthlySpend = summary?.monthlySpend ?? 0;
  const yearlyProjected = summary?.yearlyProjectedSpend ?? 0;
  const monthlyBudget = summary?.monthlyBudget ?? 100;
  const usedPercent = Math.min(100, summary?.budgetUsedPercent ?? 0);
  const rawPercent = summary?.budgetUsedPercent ?? 0;
  const dueIn30Days = summary?.dueIn30DaysTotal ?? 0;
  const counts = summary?.counts || { total: 0, active: 0, trial: 0, paused: 0, cancelled: 0 };

  let budgetTone = '';
  if (rawPercent > 100) budgetTone = 'danger';
  else if (rawPercent >= 85) budgetTone = 'warning';

  return (
    <section className="summary-grid" aria-label="Spending summary">
      <div className="stat-card">
        <div className="stat-top">
          <span>Monthly spend</span>
          <span className={`stat-icon ${budgetTone}`}>
            <CreditCard size={16} />
          </span>
        </div>
        <div className="stat-value">{formatCurrency(monthlySpend, currency)}</div>
        <div className="stat-meta">
          {rawPercent.toFixed(0)}% of {formatCurrency(monthlyBudget, currency)} budget
        </div>
        <div className="progress-track" aria-label={`Budget usage ${rawPercent.toFixed(0)}%`}>
          <div className={`progress-fill ${budgetTone}`} style={{ width: `${usedPercent}%` }} />
        </div>
      </div>

      <div className="stat-card">
        <div className="stat-top">
          <span>Annual projection</span>
          <span className="stat-icon">
            <TrendingUp size={16} />
          </span>
        </div>
        <div className="stat-value">{formatCurrency(yearlyProjected, currency)}</div>
        <div className="stat-meta">Normalized across all active cycles</div>
      </div>

      <div className="stat-card">
        <div className="stat-top">
          <span>Due in next 30 days</span>
          <span className="stat-icon warning">
            <CalendarClock size={16} />
          </span>
        </div>
        <div className="stat-value">{formatCurrency(dueIn30Days, currency)}</div>
        <div className="stat-meta">
          {summary?.upcomingRenewalsCount ?? summary?.upcomingRenewals?.length ?? 0} upcoming renewal
          {(summary?.upcomingRenewalsCount ?? summary?.upcomingRenewals?.length ?? 0) === 1 ? '' : 's'}
        </div>
      </div>

      <div className="stat-card">
        <div className="stat-top">
          <span>Tracked services</span>
          <span className="stat-icon success">
            <Layers size={16} />
          </span>
        </div>
        <div className="stat-value">{counts.total}</div>
        <div className="stat-meta">
          {counts.active} active · {counts.trial} trial · {counts.paused} paused
          {counts.cancelled > 0 ? ` · ${counts.cancelled} cancelled` : ''}
        </div>
      </div>
    </section>
  );
}
