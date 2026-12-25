import {
  Edit2,
  ExternalLink,
  History,
  Plus,
  RefreshCw,
  Search,
  Trash2,
} from 'lucide-react';
import {
  BILLING_CYCLES,
  formatCurrency,
  formatDate,
  formatDaysUntil,
  SUBSCRIPTION_CATEGORIES,
  SUBSCRIPTION_STATUSES,
} from '../utils/format.js';

export function SubscriptionTable({
  items,
  loading,
  currency,
  filters,
  onFilterChange,
  onResetFilters,
  onAdd,
  onEdit,
  onDelete,
  onRenew,
  onViewHistory,
}) {
  const hasActiveFilters =
    Boolean(filters.search) ||
    filters.status !== 'all' ||
    filters.category !== 'all' ||
    filters.billingCycle !== 'all';

  return (
    <section className="card" aria-label="Subscriptions list">
      <div className="toolbar">
        <div className="search-box">
          <Search size={16} className="search-icon" />
          <input
            type="text"
            className="input"
            placeholder="Search name, provider, or notes…"
            value={filters.search}
            onChange={(e) => onFilterChange('search', e.target.value)}
            aria-label="Search subscriptions"
          />
        </div>

        <select
          className="input"
          value={filters.status}
          onChange={(e) => onFilterChange('status', e.target.value)}
          aria-label="Filter by status"
        >
          <option value="all">All statuses</option>
          {SUBSCRIPTION_STATUSES.map((s) => (
            <option key={s.value} value={s.value}>
              {s.label}
            </option>
          ))}
        </select>

        <select
          className="input"
          value={filters.category}
          onChange={(e) => onFilterChange('category', e.target.value)}
          aria-label="Filter by category"
        >
          <option value="all">All categories</option>
          {SUBSCRIPTION_CATEGORIES.map((category) => (
            <option key={category} value={category}>
              {category}
            </option>
          ))}
        </select>

        <select
          className="input"
          value={filters.billingCycle}
          onChange={(e) => onFilterChange('billingCycle', e.target.value)}
          aria-label="Filter by billing cycle"
        >
          <option value="all">All cycles</option>
          {BILLING_CYCLES.map((c) => (
            <option key={c.value} value={c.value}>
              {c.label}
            </option>
          ))}
        </select>

        <select
          className="input"
          value={filters.sort}
          onChange={(e) => onFilterChange('sort', e.target.value)}
          aria-label="Sort subscriptions"
        >
          <option value="renewal_asc">Renewal: Soonest</option>
          <option value="renewal_desc">Renewal: Latest</option>
          <option value="amount_desc">Amount: High to low</option>
          <option value="amount_asc">Amount: Low to high</option>
          <option value="name_asc">Name: A to Z</option>
          <option value="created_desc">Recently added</option>
        </select>

        {hasActiveFilters && (
          <button type="button" className="btn btn-ghost btn-sm" onClick={onResetFilters}>
            Clear filters
          </button>
        )}
      </div>

      {loading ? (
        <div className="empty-state">
          <div className="spinner" style={{ margin: '0 auto 0.75rem' }} />
          <p style={{ margin: 0 }}>Loading subscriptions…</p>
        </div>
      ) : items.length === 0 ? (
        <div className="empty-state">
          <h3>{hasActiveFilters ? 'No matching subscriptions' : 'No subscriptions yet'}</h3>
          <p>
            {hasActiveFilters
              ? 'Try adjusting your search or filter selections.'
              : 'Track your recurring software, media, and memberships in one place.'}
          </p>
          {hasActiveFilters ? (
            <button type="button" className="btn btn-secondary" onClick={onResetFilters}>
              Reset filters
            </button>
          ) : (
            <button type="button" className="btn btn-primary" onClick={onAdd}>
              <Plus size={16} />
              Add your first subscription
            </button>
          )}
        </div>
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Service</th>
                <th>Category</th>
                <th>Status</th>
                <th>Cost</th>
                <th>Next Renewal</th>
                <th className="text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {items.map((sub) => {
                const isDueSoon =
                  (sub.status === 'active' || sub.status === 'trial') &&
                  sub.daysUntilRenewal <= sub.reminderDays;

                return (
                  <tr key={sub.id}>
                    <td>
                      <div className="sub-cell-name">
                        <span>{sub.name}</span>
                        {sub.websiteUrl && (
                          <a
                            href={sub.websiteUrl}
                            target="_blank"
                            rel="noreferrer"
                            title="Open billing page"
                            aria-label={`Open ${sub.name} website`}
                            style={{ color: 'var(--text-subtle)', display: 'inline-flex' }}
                          >
                            <ExternalLink size={13} />
                          </a>
                        )}
                      </div>
                      <div className="sub-cell-provider">
                        {sub.provider || sub.notes || '—'}
                      </div>
                    </td>

                    <td>
                      <span className="badge badge-category">{sub.category}</span>
                    </td>

                    <td>
                      <span className={`badge badge-${sub.status}`}>{sub.status}</span>
                    </td>

                    <td>
                      <div className="amount-main">
                        {formatCurrency(sub.amount, currency)}{' '}
                        <span style={{ color: 'var(--text-subtle)', fontWeight: 400, fontSize: '0.78rem' }}>
                          / {sub.billingCycle}
                        </span>
                      </div>
                      {sub.billingCycle !== 'monthly' && (
                        <div className="amount-sub">
                          {formatCurrency(sub.monthlyEquivalent, currency)}/mo eq.
                        </div>
                      )}
                    </td>

                    <td>
                      <div>{formatDate(sub.nextRenewalDate)}</div>
                      {sub.status !== 'cancelled' && (
                        <div
                          className="amount-sub"
                          style={{
                            color: isDueSoon ? 'var(--danger)' : 'var(--text-subtle)',
                            fontWeight: isDueSoon ? 600 : 400,
                          }}
                        >
                          {formatDaysUntil(sub.daysUntilRenewal)}
                        </div>
                      )}
                    </td>

                    <td>
                      <div className="actions-cell">
                        {sub.status !== 'cancelled' && (
                          <button
                            type="button"
                            className="btn-icon success"
                            title="Mark renewed"
                            aria-label={`Mark ${sub.name} renewed`}
                            onClick={() => onRenew(sub)}
                          >
                            <RefreshCw size={15} />
                          </button>
                        )}
                        {sub.renewalHistory?.length > 0 && (
                          <button
                            type="button"
                            className="btn-icon"
                            title="View renewal history"
                            aria-label={`View ${sub.name} renewal history`}
                            onClick={() => onViewHistory(sub)}
                          >
                            <History size={15} />
                          </button>
                        )}
                        <button
                          type="button"
                          className="btn-icon"
                          title="Edit subscription"
                          aria-label={`Edit ${sub.name}`}
                          onClick={() => onEdit(sub)}
                        >
                          <Edit2 size={15} />
                        </button>
                        <button
                          type="button"
                          className="btn-icon danger"
                          title="Delete subscription"
                          aria-label={`Delete ${sub.name}`}
                          onClick={() => onDelete(sub)}
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
