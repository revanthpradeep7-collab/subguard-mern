import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { SUPPORTED_CURRENCIES } from '../utils/format.js';

export function BudgetModal({ isOpen, user, onClose, onSave, saving }) {
  const [name, setName] = useState('');
  const [monthlyBudget, setMonthlyBudget] = useState('');
  const [currency, setCurrency] = useState('USD');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen || !user) return;
    setName(user.name || '');
    setMonthlyBudget(String(user.monthlyBudget ?? 150));
    setCurrency(user.currency || 'USD');
    setError('');
  }, [isOpen, user]);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const budgetNum = Number(monthlyBudget);
    if (!name.trim() || name.trim().length < 2) {
      setError('Display name must be at least 2 characters.');
      return;
    }
    if (!budgetNum || budgetNum <= 0) {
      setError('Monthly budget must be greater than 0.');
      return;
    }

    try {
      await onSave({
        name: name.trim(),
        monthlyBudget: budgetNum,
        currency,
      });
    } catch (err) {
      setError(err.message || 'Failed to update settings.');
    }
  };

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="budget-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !saving) onClose();
      }}
    >
      <div className="modal modal-sm">
        <div className="modal-header">
          <h2 id="budget-modal-title">Budget &amp; preferences</h2>
          <button type="button" className="btn-icon" onClick={onClose} aria-label="Close modal">
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
            {error && (
              <div className="alert-banner danger" style={{ marginBottom: 0 }}>
                <span>{error}</span>
              </div>
            )}

            <div className="form-field">
              <label htmlFor="pref-name">Display name</label>
              <input
                id="pref-name"
                className="input"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>

            <div className="form-field">
              <label htmlFor="pref-budget">Monthly budget target</label>
              <input
                id="pref-budget"
                type="number"
                step="1"
                min="1"
                className="input"
                value={monthlyBudget}
                onChange={(e) => setMonthlyBudget(e.target.value)}
              />
              <span className="form-hint">
                You&apos;ll see a warning banner when active normalized spend exceeds this target.
              </span>
            </div>

            <div className="form-field">
              <label htmlFor="pref-currency">Display currency</label>
              <select
                id="pref-currency"
                className="input"
                value={currency}
                onChange={(e) => setCurrency(e.target.value)}
              >
                {SUPPORTED_CURRENCIES.map((code) => (
                  <option key={code} value={code}>
                    {code}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose} disabled={saving}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? 'Saving…' : 'Save preferences'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
