import { useEffect, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { getBudgets, createBudget, deleteBudget } from '../api/budgetApi';
import { getCategories } from '../api/categoryApi';
import Modal from '../components/common/Modal';
import LoadingSpinner from '../components/common/LoadingSpinner';
import EmptyState from '../components/common/EmptyState';

const formatCurrency = (n) =>
  new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(n || 0);

export default function Budgets() {
  const [budgets, setBudgets] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({
    amount: '',
    month: new Date().getMonth() + 1,
    year: new Date().getFullYear(),
    category: '',
  });
  const [submitting, setSubmitting] = useState(false);

  const fetchBudgets = async () => {
    setLoading(true);
    try {
      const res = await getBudgets();
      setBudgets(res.data.data.budgets);
    } catch {
      toast.error('Failed to load budgets');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBudgets();
    getCategories({ type: 'expense' }).then((r) => setCategories(r.data.data.categories)).catch(() => {});
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await createBudget({
        ...form,
        category: form.category || null,
      });
      toast.success('Budget created');
      setModalOpen(false);
      fetchBudgets();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this budget?')) return;
    try {
      await deleteBudget(id);
      toast.success('Deleted');
      fetchBudgets();
    } catch {
      toast.error('Failed');
    }
  };

  const getProgressColor = (pct) => {
    if (pct >= 100) return 'bg-red-500';
    if (pct >= 90) return 'bg-amber-500';
    if (pct >= 75) return 'bg-yellow-400';
    return 'bg-primary-500';
  };

  if (loading) return <div className="flex items-center justify-center h-64"><LoadingSpinner size="lg" /></div>;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Budgets</h1>
          <p className="text-sm text-gray-500">Track monthly spending limits</p>
        </div>
        <button onClick={() => setModalOpen(true)} className="btn-primary">
          <Plus className="w-4 h-4" /> Add Budget
        </button>
      </div>

      {budgets.length === 0 ? (
        <EmptyState title="No budgets set" description="Create a monthly budget to track spending." action={
          <button onClick={() => setModalOpen(true)} className="btn-primary mt-2"><Plus className="w-4 h-4" /> Add Budget</button>
        } />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {budgets.map((b) => (
            <div key={b._id} className="card">
              <div className="flex items-start justify-between mb-3">
                <div>
                  <h3 className="font-semibold text-gray-900">
                    {b.category?.name || 'Overall Monthly'} Budget
                  </h3>
                  <p className="text-xs text-gray-500">{b.month}/{b.year}</p>
                </div>
                <button onClick={() => handleDelete(b._id)} className="p-1.5 rounded-md hover:bg-red-50">
                  <Trash2 className="w-4 h-4 text-red-500" />
                </button>
              </div>
              <div className="flex justify-between text-sm mb-1">
                <span className="text-gray-500">{formatCurrency(b.spent)} spent</span>
                <span className="font-medium">{formatCurrency(b.amount)}</span>
              </div>
              <div className="w-full h-2.5 bg-gray-100 rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all ${getProgressColor(b.percentage)}`}
                  style={{ width: `${Math.min(100, b.percentage)}%` }}
                />
              </div>
              <div className="flex justify-between mt-2 text-xs">
                <span className={b.percentage >= 90 ? 'text-red-600 font-medium' : 'text-gray-500'}>
                  {b.percentage}% used
                </span>
                <span className="text-gray-500">{formatCurrency(b.remaining)} left</span>
              </div>
              {b.percentage >= 50 && (
                <p className={`mt-2 text-xs font-medium ${
                  b.percentage >= 100 ? 'text-red-600' : b.percentage >= 90 ? 'text-amber-600' : 'text-blue-600'
                }`}>
                  {b.percentage >= 100
                    ? `Budget exceeded by ${formatCurrency(b.spent - b.amount)}.`
                    : `You have used ${b.percentage}% of your budget.`}
                </p>
              )}
            </div>
          ))}
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Create Budget">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="label">Amount</label>
            <input type="number" step="0.01" min="1" className="input" required value={form.amount}
              onChange={(e) => setForm((f) => ({ ...f, amount: e.target.value }))} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label">Month</label>
              <select className="input" value={form.month} onChange={(e) => setForm((f) => ({ ...f, month: +e.target.value }))}>
                {Array.from({ length: 12 }, (_, i) => (
                  <option key={i + 1} value={i + 1}>{new Date(0, i).toLocaleString('default', { month: 'long' })}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="label">Year</label>
              <input type="number" className="input" value={form.year}
                onChange={(e) => setForm((f) => ({ ...f, year: +e.target.value }))} />
            </div>
          </div>
          <div>
            <label className="label">Category (optional — leave empty for overall)</label>
            <select className="input" value={form.category} onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}>
              <option value="">Overall Monthly Budget</option>
              {categories.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}
            </select>
          </div>
          <div className="flex gap-3 pt-2">
            <button type="button" className="btn-secondary flex-1" onClick={() => setModalOpen(false)}>Cancel</button>
            <button type="submit" className="btn-primary flex-1" disabled={submitting}>
              {submitting ? <LoadingSpinner size="sm" /> : 'Create'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
