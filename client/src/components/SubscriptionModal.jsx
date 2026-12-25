import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import {
  BILLING_CYCLES,
  SUBSCRIPTION_CATEGORIES,
  SUBSCRIPTION_STATUSES,
  toDateInputValue,
} from '../utils/format.js';

const DEFAULT_FORM = {
  name: '',
  provider: '',
  category: 'Productivity',
  amount: '',
  billingCycle: 'monthly',
  nextRenewalDate: toDateInputValue(new Date()),
  status: 'active',
  reminderDays: 7,
  websiteUrl: '',
  notes: '',
};

export function SubscriptionModal({ isOpen, initialData, onClose, onSubmit, submitting }) {
  const [form, setForm] = useState(DEFAULT_FORM);
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    if (initialData) {
      setForm({
        name: initialData.name || '',
        provider: initialData.provider || '',
        category: initialData.category || 'Other',
        amount: String(initialData.amount ?? ''),
        billingCycle: initialData.billingCycle || 'monthly',
        nextRenewalDate: toDateInputValue(initialData.nextRenewalDate),
        status: initialData.status || 'active',
        reminderDays: initialData.reminderDays ?? 7,
        websiteUrl: initialData.websiteUrl || '',
        notes: initialData.notes || '',
      });
    } else {
      setForm({
        ...DEFAULT_FORM,
        nextRenewalDate: toDateInputValue(new Date()),
      });
    }
    setErrors({});
    setServerError('');
  }, [isOpen, initialData]);

  if (!isOpen) return null;

  const setField = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
  };

  const validate = () => {
    const nextErrors = {};
    if (!form.name.trim()) nextErrors.name = 'Subscription name is required.';
    const amountNum = Number(form.amount);
    if (!form.amount || Number.isNaN(amountNum) || amountNum <= 0) {
      nextErrors.amount = 'Enter a valid amount greater than 0.';
    }
    if (!form.nextRenewalDate) nextErrors.nextRenewalDate = 'Select a next renewal date.';
    const reminderNum = Number(form.reminderDays);
    if (Number.isNaN(reminderNum) || reminderNum < 0 || reminderNum > 90) {
      nextErrors.reminderDays = 'Reminder days must be between 0 and 90.';
    }
    if (form.websiteUrl.trim()) {
      try {
        const parsed = new URL(form.websiteUrl.trim());
        if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
          nextErrors.websiteUrl = 'URL must start with http:// or https://';
        }
      } catch {
        nextErrors.websiteUrl = 'Enter a valid URL (e.g. https://example.com).';
      }
    }
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setServerError('');
    if (!validate()) return;

    const payload = {
      name: form.name.trim(),
      provider: form.provider.trim(),
      category: form.category,
      amount: Number(form.amount),
      billingCycle: form.billingCycle,
      nextRenewalDate: form.nextRenewalDate,
      status: form.status,
      reminderDays: Number(form.reminderDays),
      websiteUrl: form.websiteUrl.trim(),
      notes: form.notes.trim(),
    };

    try {
      await onSubmit(payload);
    } catch (err) {
      setServerError(err.message || 'Unable to save subscription.');
      if (Array.isArray(err.details)) {
        const fieldErrs = {};
        err.details.forEach((d) => {
          if (d.field) fieldErrs[d.field] = d.message;
        });
        setErrors((prev) => ({ ...prev, ...fieldErrs }));
      }
    }
  };

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="sub-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !submitting) onClose();
      }}
    >
      <div className="modal">
        <div className="modal-header">
          <h2 id="sub-modal-title">
            {initialData ? 'Edit subscription' : 'Add subscription'}
          </h2>
          <button type="button" className="btn-icon" onClick={onClose} aria-label="Close modal">
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate>
          <div className="modal-body">
            {serverError && (
              <div className="alert-banner danger" style={{ marginBottom: '1rem' }}>
                <span>{serverError}</span>
              </div>
            )}

            <div className="form-grid">
              <div className="form-field">
                <label htmlFor="sub-name">Service name *</label>
                <input
                  id="sub-name"
                  className={`input ${errors.name ? 'error' : ''}`}
                  placeholder="e.g. GitHub Pro"
                  value={form.name}
                  onChange={(e) => setField('name', e.target.value)}
                  maxLength={80}
                />
                {errors.name && <span className="field-error">{errors.name}</span>}
              </div>

              <div className="form-field">
                <label htmlFor="sub-provider">Provider</label>
                <input
                  id="sub-provider"
                  className="input"
                  placeholder="e.g. GitHub Inc."
                  value={form.provider}
                  onChange={(e) => setField('provider', e.target.value)}
                  maxLength={80}
                />
              </div>

              <div className="form-field">
                <label htmlFor="sub-amount">Amount *</label>
                <input
                  id="sub-amount"
                  type="number"
                  step="0.01"
                  min="0.01"
                  className={`input ${errors.amount ? 'error' : ''}`}
                  placeholder="0.00"
                  value={form.amount}
                  onChange={(e) => setField('amount', e.target.value)}
                />
                {errors.amount && <span className="field-error">{errors.amount}</span>}
              </div>

              <div className="form-field">
                <label htmlFor="sub-cycle">Billing cycle</label>
                <select
                  id="sub-cycle"
                  className="input"
                  value={form.billingCycle}
                  onChange={(e) => setField('billingCycle', e.target.value)}
                >
                  {BILLING_CYCLES.map((c) => (
                    <option key={c.value} value={c.value}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-field">
                <label htmlFor="sub-category">Category</label>
                <select
                  id="sub-category"
                  className="input"
                  value={form.category}
                  onChange={(e) => setField('category', e.target.value)}
                >
                  {SUBSCRIPTION_CATEGORIES.map((category) => (
                    <option key={category} value={category}>
                      {category}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-field">
                <label htmlFor="sub-status">Status</label>
                <select
                  id="sub-status"
                  className="input"
                  value={form.status}
                  onChange={(e) => setField('status', e.target.value)}
                >
                  {SUBSCRIPTION_STATUSES.map((s) => (
                    <option key={s.value} value={s.value}>
                      {s.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-field">
                <label htmlFor="sub-date">Next renewal date *</label>
                <input
                  id="sub-date"
                  type="date"
                  className={`input ${errors.nextRenewalDate ? 'error' : ''}`}
                  value={form.nextRenewalDate}
                  onChange={(e) => setField('nextRenewalDate', e.target.value)}
                />
                {errors.nextRenewalDate && (
                  <span className="field-error">{errors.nextRenewalDate}</span>
                )}
              </div>

              <div className="form-field">
                <label htmlFor="sub-reminder">Reminder window (days)</label>
                <input
                  id="sub-reminder"
                  type="number"
                  min="0"
                  max="90"
                  className={`input ${errors.reminderDays ? 'error' : ''}`}
                  value={form.reminderDays}
                  onChange={(e) => setField('reminderDays', e.target.value)}
                />
                {errors.reminderDays && (
                  <span className="field-error">{errors.reminderDays}</span>
                )}
              </div>

              <div className="form-field full">
                <label htmlFor="sub-url">Billing / website URL</label>
                <input
                  id="sub-url"
                  type="url"
                  className={`input ${errors.websiteUrl ? 'error' : ''}`}
                  placeholder="https://example.com/billing"
                  value={form.websiteUrl}
                  onChange={(e) => setField('websiteUrl', e.target.value)}
                />
                {errors.websiteUrl && <span className="field-error">{errors.websiteUrl}</span>}
              </div>

              <div className="form-field full">
                <label htmlFor="sub-notes">Notes</label>
                <textarea
                  id="sub-notes"
                  className="input"
                  placeholder="Cancellation terms, seat info, or plan details…"
                  value={form.notes}
                  onChange={(e) => setField('notes', e.target.value)}
                  maxLength={500}
                />
              </div>
            </div>
          </div>

          <div className="modal-footer">
            <button
              type="button"
              className="btn btn-secondary"
              onClick={onClose}
              disabled={submitting}
            >
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? 'Saving…' : initialData ? 'Save changes' : 'Add subscription'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
