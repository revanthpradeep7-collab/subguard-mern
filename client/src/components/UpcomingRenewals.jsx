import { Calendar, RefreshCw } from 'lucide-react';
import { formatCurrency, formatDate, formatDaysUntil } from '../utils/format.js';

export function UpcomingRenewals({ items = [], currency = 'USD', onRenew }) {
  return (
    <div className="card">
      <div className="card-header">
        <h2 className="card-title">
          <Calendar size={16} color="var(--warning)" />
          <span>Upcoming renewals (30 days)</span>
        </h2>
        <span style={{ fontSize: '0.78rem', color: 'var(--text-subtle)' }}>Soonest first</span>
      </div>
      <div className="card-body">
        {items.length === 0 ? (
          <div className="empty-state" style={{ padding: '1.5rem 0.5rem' }}>
            <p style={{ margin: 0 }}>No renewals or trial expirations in the next 30 days.</p>
          </div>
        ) : (
          <div className="renewal-list">
            {items.map((item) => {
              const urgencyClass =
                item.daysUntilRenewal <= 3
                  ? 'urgent'
                  : item.daysUntilRenewal <= 10
                    ? 'soon'
                    : 'normal';

              return (
                <div className="renewal-item" key={item.id}>
                  <div className="renewal-info">
                    <div className="renewal-name">
                      {item.name}{' '}
                      {item.status === 'trial' && (
                        <span className="badge badge-trial" style={{ marginLeft: 4 }}>
                          Trial
                        </span>
                      )}
                    </div>
                    <div className="renewal-sub">
                      <span>{formatDate(item.nextRenewalDate)}</span>
                      <span>·</span>
                      <span>{item.billingCycle}</span>
                    </div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                    <div className="renewal-right">
                      <div className="renewal-amount">{formatCurrency(item.amount, currency)}</div>
                      <div className={`renewal-due ${urgencyClass}`}>
                        {formatDaysUntil(item.daysUntilRenewal)}
                      </div>
                    </div>
                    <button
                      type="button"
                      className="btn-icon success"
                      title="Mark renewed and advance next billing date"
                      onClick={() => onRenew(item)}
                    >
                      <RefreshCw size={15} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
