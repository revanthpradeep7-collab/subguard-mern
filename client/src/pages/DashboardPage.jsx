import { useCallback, useEffect, useRef, useState } from 'react';
import { AlertTriangle, Download, Plus } from 'lucide-react';
import { api } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { Navbar } from '../components/Navbar.jsx';
import { SummaryCards } from '../components/SummaryCards.jsx';
import { CategoryBreakdown } from '../components/CategoryBreakdown.jsx';
import { UpcomingRenewals } from '../components/UpcomingRenewals.jsx';
import { SubscriptionTable } from '../components/SubscriptionTable.jsx';
import { SubscriptionModal } from '../components/SubscriptionModal.jsx';
import { BudgetModal } from '../components/BudgetModal.jsx';
import { ConfirmDialog } from '../components/ConfirmDialog.jsx';
import { HistoryModal } from '../components/HistoryModal.jsx';
import { ToastContainer } from '../components/Toast.jsx';
import { formatCurrency, formatDaysUntil } from '../utils/format.js';

const DEFAULT_FILTERS = {
  search: '',
  status: 'all',
  category: 'all',
  billingCycle: 'all',
  sort: 'renewal_asc',
};

export function DashboardPage() {
  const { user, updateProfile } = useAuth();

  const [summary, setSummary] = useState(null);
  const [subscriptions, setSubscriptions] = useState([]);
  const [loadingList, setLoadingList] = useState(true);
  const [errorBanner, setErrorBanner] = useState('');

  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [debouncedSearch, setDebouncedSearch] = useState('');

  const [subModalOpen, setSubModalOpen] = useState(false);
  const [editingSub, setEditingSub] = useState(null);
  const [savingSub, setSavingSub] = useState(false);

  const [budgetModalOpen, setBudgetModalOpen] = useState(false);
  const [savingBudget, setSavingBudget] = useState(false);

  const [deletingSub, setDeletingSub] = useState(null);
  const [deleteBusy, setDeleteBusy] = useState(false);

  const [historySub, setHistorySub] = useState(null);
  const [exporting, setExporting] = useState(false);

  const [toasts, setToasts] = useState([]);
  const toastIdRef = useRef(1);

  const pushToast = useCallback((message, type = 'success') => {
    const id = toastIdRef.current++;
    setToasts((prev) => [...prev, { id, message, type }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3500);
  }, []);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // Debounce free-text search to avoid excessive API calls while typing.
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(filters.search.trim());
    }, 250);
    return () => window.clearTimeout(timer);
  }, [filters.search]);

  const loadSummary = useCallback(async () => {
    const res = await api.getSummary();
    setSummary(res.data);
  }, []);

  const loadSubscriptions = useCallback(async () => {
    setLoadingList(true);
    try {
      const res = await api.listSubscriptions({
        search: debouncedSearch,
        status: filters.status,
        category: filters.category,
        billingCycle: filters.billingCycle,
        sort: filters.sort,
      });
      setSubscriptions(res.data);
      setErrorBanner('');
    } catch (err) {
      setErrorBanner(err.message || 'Unable to load subscriptions.');
    } finally {
      setLoadingList(false);
    }
  }, [debouncedSearch, filters.status, filters.category, filters.billingCycle, filters.sort]);

  const refreshAll = useCallback(async () => {
    try {
      await Promise.all([loadSummary(), loadSubscriptions()]);
    } catch (err) {
      setErrorBanner(err.message || 'Failed to refresh dashboard data.');
    }
  }, [loadSummary, loadSubscriptions]);

  useEffect(() => {
    loadSummary().catch((err) => setErrorBanner(err.message || 'Unable to load summary.'));
  }, [loadSummary]);

  useEffect(() => {
    loadSubscriptions();
  }, [loadSubscriptions]);

  const handleFilterChange = (key, value) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
  };

  const handleResetFilters = () => {
    setFilters(DEFAULT_FILTERS);
    setDebouncedSearch('');
  };

  const handleOpenAdd = () => {
    setEditingSub(null);
    setSubModalOpen(true);
  };

  const handleOpenEdit = (sub) => {
    setEditingSub(sub);
    setSubModalOpen(true);
  };

  const handleSaveSubscription = async (payload) => {
    setSavingSub(true);
    try {
      if (editingSub) {
        await api.updateSubscription(editingSub.id, payload);
        pushToast(`Updated ${payload.name}.`);
      } else {
        await api.createSubscription(payload);
        pushToast(`Added ${payload.name}.`);
      }
      setSubModalOpen(false);
      setEditingSub(null);
      await refreshAll();
    } finally {
      setSavingSub(false);
    }
  };

  const handleRenew = async (sub) => {
    try {
      const res = await api.renewSubscription(sub.id);
      pushToast(res.message || `Renewed ${sub.name}.`);
      await refreshAll();
    } catch (err) {
      pushToast(err.message || 'Could not renew subscription.', 'error');
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingSub) return;
    setDeleteBusy(true);
    try {
      await api.deleteSubscription(deletingSub.id);
      pushToast(`Deleted ${deletingSub.name}.`);
      setDeletingSub(null);
      await refreshAll();
    } catch (err) {
      pushToast(err.message || 'Could not delete subscription.', 'error');
    } finally {
      setDeleteBusy(false);
    }
  };

  const handleSaveBudget = async (payload) => {
    setSavingBudget(true);
    try {
      await updateProfile(payload);
      setBudgetModalOpen(false);
      pushToast('Budget preferences saved.');
      await loadSummary();
    } finally {
      setSavingBudget(false);
    }
  };

  const handleExportCsv = async () => {
    setExporting(true);
    try {
      const response = await api.exportCsv();
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'subguard-subscriptions.csv';
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
      pushToast('Exported subscriptions to CSV.');
    } catch (err) {
      pushToast(err.message || 'CSV export failed.', 'error');
    } finally {
      setExporting(false);
    }
  };

  const currency = user?.currency || summary?.currency || 'USD';
  const trialsEnding = summary?.trialsEndingSoon || [];

  return (
    <div className="app-shell">
      <Navbar onOpenSettings={() => setBudgetModalOpen(true)} />

      <main className="container">
        <div className="page-header">
          <div>
            <h1 className="page-title">Subscription overview</h1>
            <p className="page-subtitle">
              Track recurring expenses, trial expirations, and upcoming billing dates.
            </p>
          </div>
          <div className="header-buttons">
            <button
              type="button"
              className="btn btn-secondary"
              onClick={handleExportCsv}
              disabled={exporting}
            >
              <Download size={16} />
              {exporting ? 'Exporting…' : 'Export CSV'}
            </button>
            <button type="button" className="btn btn-primary" onClick={handleOpenAdd}>
              <Plus size={16} />
              Add subscription
            </button>
          </div>
        </div>

        {errorBanner && (
          <div className="alert-banner danger" role="alert">
            <AlertTriangle size={18} style={{ flexShrink: 0, marginTop: 1 }} />
            <span>{errorBanner}</span>
          </div>
        )}

        {summary?.isOverBudget && (
          <div className="alert-banner danger" role="alert">
            <AlertTriangle size={18} style={{ flexShrink: 0, marginTop: 1 }} />
            <span>
              <strong>Over monthly budget:</strong> Active spend is{' '}
              {formatCurrency(summary.monthlySpend, currency)}, which is{' '}
              {formatCurrency(summary.monthlySpend - summary.monthlyBudget, currency)} above your{' '}
              {formatCurrency(summary.monthlyBudget, currency)} target.
            </span>
          </div>
        )}

        {trialsEnding.length > 0 && (
          <div className="alert-banner warning" role="status">
            <AlertTriangle size={18} style={{ flexShrink: 0, marginTop: 1 }} />
            <span>
              <strong>Free trial ending soon:</strong>{' '}
              {trialsEnding
                .map((trial) => `${trial.name} (${formatDaysUntil(trial.daysUntilRenewal)})`)
                .join(', ')}
              . Review before it converts to a paid charge.
            </span>
          </div>
        )}

        <SummaryCards summary={summary} />

        <section className="insights-grid" aria-label="Insights">
          <CategoryBreakdown byCategory={summary?.byCategory} currency={currency} />
          <UpcomingRenewals
            items={summary?.upcomingRenewals}
            currency={currency}
            onRenew={handleRenew}
          />
        </section>

        <SubscriptionTable
          items={subscriptions}
          loading={loadingList}
          currency={currency}
          filters={filters}
          onFilterChange={handleFilterChange}
          onResetFilters={handleResetFilters}
          onAdd={handleOpenAdd}
          onEdit={handleOpenEdit}
          onDelete={setDeletingSub}
          onRenew={handleRenew}
          onViewHistory={setHistorySub}
        />
      </main>

      <footer className="footer">
        SubGuard · MERN Stack Technical Assessment Project
      </footer>

      <SubscriptionModal
        isOpen={subModalOpen}
        initialData={editingSub}
        onClose={() => {
          setSubModalOpen(false);
          setEditingSub(null);
        }}
        onSubmit={handleSaveSubscription}
        submitting={savingSub}
      />

      <BudgetModal
        isOpen={budgetModalOpen}
        user={user}
        onClose={() => setBudgetModalOpen(false)}
        onSave={handleSaveBudget}
        saving={savingBudget}
      />

      <ConfirmDialog
        isOpen={Boolean(deletingSub)}
        title="Delete subscription"
        message={
          deletingSub
            ? `Are you sure you want to remove "${deletingSub.name}" and its renewal history? This action cannot be undone.`
            : ''
        }
        confirmLabel="Delete subscription"
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeletingSub(null)}
        loading={deleteBusy}
      />

      <HistoryModal
        subscription={historySub}
        currency={currency}
        onClose={() => setHistorySub(null)}
      />

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
