import { useEffect, useState } from 'react';
import { Plus, Trash2, Pause, Play } from 'lucide-react';
import toast from 'react-hot-toast';
import { getRecurring, createRecurring, updateRecurring, deleteRecurring } from '../api/recurringApi';
import { getCategories } from '../api/categoryApi';
import { getAccounts } from '../api/accountApi';
import Modal from '../components/common/Modal';
import LoadingSpinner from '../components/common/LoadingSpinner';
import EmptyState from '../components/common/EmptyState';

const formatCurrency = (n) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(n || 0);

export default function RecurringTransactions() {
  const [items, setItems] = useState([]);
  const [categories, setCategories] = useState([]);
  const [accounts, setAccounts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({
    type: 'expense', amount: '', category: '', account: '', note: '',
    frequency: 'monthly', startDate: new Date().toISOString().split('T')[0],
  });
  const [submitting, setSubmitting] = useState(false);

  const fetch = async () => {
    setLoading(true);
    try {
      const res = await getRecurring();
      setItems(res.data.data.recurrings);
    } catch { toast.error('Failed to load'); }
    finally { setLoading(false); }
  };

  useEffect(() => {
    fetch();
    Promise.all([getCategories(), getAccounts()]).then(([c, a]) => {
      setCategories(c.data.data.categories);
      setAccounts(a.data.data.accounts);
    }).catch(() => {});
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await createRecurring(form);
      toast.success('Recurring transaction created');
      setModalOpen(false);
      fetch();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed');
    } finally { setSubmitting(false); }
  };

  const toggleActive = async (item) => {
    try {
      await updateRecurring(item._id, { isActive: !item.isActive });
      toast.success(item.isActive ? 'Paused' : 'Resumed');
      fetch();
    } catch { toast.error('Failed'); }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this recurring transaction?')) return;
    try {
      await deleteRecurring(id);
      toast.success('Deleted');
      fetch();
    } catch { toast.error('Failed'); }
  };

  if (loading) return <div className="flex items-center justify-center h-64"><LoadingSpinner size="lg" /></div>;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Recurring Transactions</h1>
          <p className="text-sm text-gray-500">Automatic transactions on schedule</p>
        </div>
        <button onClick={() => setModalOpen(true)} className="btn-primary">
          <Plus className="w-4 h-4" /> Add Recurring
        </button>
      </div>

      {items.length === 0 ? (
        <EmptyState title="No recurring transactions" description="Set up salary, rent, subscriptions, etc."
          action={<button onClick={() => setModalOpen(true)} className="btn-primary mt-2"><Plus className="w-4 h-4" /> Add Recurring</button>} />
      ) : (
        <div className="space-y-3">
          {items.map((item) => (
            <div key={item._id} className="card flex items-center justify-between">
              <div>
                <div className="flex items-center gap-2">
                  <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${item.type === 'income' ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'}`}>
                    {item.type}
                  </span>
                  <span className="text-xs text-gray-500 capitalize">{item.frequency}</span>
                  {!item.isActive && <span className="text-xs bg-gray-100 text-gray-500 px-2 py-0.5 rounded-full">Paused</span>}
                </div>
                <p className="font-semibold text-gray-900 mt-1">{item.category?.name} — {formatCurrency(item.amount)}</p>
                <p className="text-xs text-gray-500">Next: {new Date(item.nextOccurrence).toLocaleDateString()} · {item.account?.name}</p>
              </div>
              <div className="flex gap-1">
                <button onClick={() => toggleActive(item)} className="p-2 rounded-md hover:bg-gray-100" title={item.isActive ? 'Pause' : 'Resume'}>
                  {item.isActive ? <Pause className="w-4 h-4 text-gray-500" /> : <Play className="w-4 h-4 text-primary-600" />}
                </button>
                <button onClick={() => handleDelete(item._id)} className="p-2 rounded-md hover:bg-red-50">
                  <Trash2 className="w-4 h-4 text-red-500" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Add Recurring Transaction">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label">Type</label>
              <select className="input" value={form.type} onChange={(e) => setForm((f) => ({ ...f, type: e.target.value, category: '' }))}>
                <option value="expense">Expense</option>
                <option value="income">Income</option>
              </select>
            </div>
            <div>
              <label className="label">Amount</label>
              <input type="number" step="0.01" className="input" required value={form.amount}
                onChange={(e) => setForm((f) => ({ ...f, amount: e.target.value }))} />
            </div>
          </div>
          <div>
            <label className="label">Category</label>
            <select className="input" required value={form.category} onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}>
              <option value="">Select</option>
              {categories.filter((c) => c.type === form.type).map((c) => (
                <option key={c._id} value={c._id}>{c.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="label">Account</label>
            <select className="input" required value={form.account} onChange={(e) => setForm((f) => ({ ...f, account: e.target.value }))}>
              <option value="">Select</option>
              {accounts.map((a) => <option key={a._id} value={a._id}>{a.name}</option>)}
            </select>
          </div>
          <div>
            <label className="label">Frequency</label>
            <select className="input" value={form.frequency} onChange={(e) => setForm((f) => ({ ...f, frequency: e.target.value }))}>
              <option value="daily">Daily</option>
              <option value="weekly">Weekly</option>
              <option value="monthly">Monthly</option>
              <option value="yearly">Yearly</option>
            </select>
          </div>
          <div>
            <label className="label">Start Date</label>
            <input type="date" className="input" required value={form.startDate}
              onChange={(e) => setForm((f) => ({ ...f, startDate: e.target.value }))} />
          </div>
          <div>
            <label className="label">Note</label>
            <input className="input" value={form.note} onChange={(e) => setForm((f) => ({ ...f, note: e.target.value }))} />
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
