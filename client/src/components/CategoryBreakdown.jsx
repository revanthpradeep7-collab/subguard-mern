import { PieChart } from 'lucide-react';
import { CATEGORY_COLORS, formatCurrency } from '../utils/format.js';

export function CategoryBreakdown({ byCategory = [], currency = 'USD' }) {
  return (
    <div className="card">
      <div className="card-header">
        <h2 className="card-title">
          <PieChart size={16} color="var(--primary)" />
          <span>Spend by category</span>
        </h2>
        <span style={{ fontSize: '0.78rem', color: 'var(--text-subtle)' }}>Active monthly eq.</span>
      </div>
      <div className="card-body">
        {byCategory.length === 0 ? (
          <div className="empty-state" style={{ padding: '1.5rem 0.5rem' }}>
            <p style={{ margin: 0 }}>Add an active subscription to see category insights.</p>
          </div>
        ) : (
          <div className="category-list">
            {byCategory.map((item) => {
              const color = CATEGORY_COLORS[item.category] || '#64748b';
              return (
                <div className="category-row" key={item.category}>
                  <div className="category-row-top">
                    <span className="category-name">
                      <span className="color-dot" style={{ backgroundColor: color }} />
                      {item.category}
                      <span style={{ color: 'var(--text-subtle)', fontSize: '0.76rem' }}>
                        ({item.count})
                      </span>
                    </span>
                    <span className="category-amount">
                      {formatCurrency(item.monthlyAmount, currency)}
                      <span className="category-pct">{item.percentage.toFixed(0)}%</span>
                    </span>
                  </div>
                  <div className="bar-track">
                    <div
                      className="bar-fill"
                      style={{
                        width: `${Math.max(3, item.percentage)}%`,
                        backgroundColor: color,
                      }}
                    />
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
