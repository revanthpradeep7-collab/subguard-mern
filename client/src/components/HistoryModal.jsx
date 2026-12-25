import { X } from 'lucide-react';
import { formatCurrency, formatDate } from '../utils/format.js';

export function HistoryModal({ subscription, currency, onClose }) {
  if (!subscription) return null;

  const history = subscription.renewalHistory || [];

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="history-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal modal-sm">
        <div className="modal-header">
          <h2 id="history-modal-title">Renewal history · {subscription.name}</h2>
          <button type="button" className="btn-icon" onClick={onClose} aria-label="Close modal">
            <X size={18} />
          </button>
        </div>
        <div className="modal-body">
          {history.length === 0 ? (
            <p style={{ margin: 0, color: 'var(--text-subtle)' }}>No renewals recorded yet.</p>
          ) : (
            <div className="history-list">
              {history.map((entry, index) => (
                <div className="history-item" key={`${entry.renewedAt}-${index}`}>
                  <div>
                    <div style={{ fontWeight: 600 }}>
                      {formatDate(entry.previousRenewalDate)} → {formatDate(entry.nextRenewalDate)}
                    </div>
                    <div style={{ fontSize: '0.76rem', color: 'var(--text-subtle)' }}>
                      Logged {formatDate(entry.renewedAt)} · {entry.billingCycle}
                    </div>
                  </div>
                  <span style={{ fontWeight: 600 }}>
                    {formatCurrency(entry.amount, currency)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
        <div className="modal-footer">
          <button type="button" className="btn btn-secondary" onClick={onClose}>
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
