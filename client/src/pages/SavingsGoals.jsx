import { useEffect, useState } from 'react';
import { Plus, Trash2, Target } from 'lucide-react';
import toast from 'react-hot-toast';
import { getGoals, createGoal, updateGoal, deleteGoal } from '../api/savingsApi';
import Modal from '../components/common/Modal';
import LoadingSpinner from '../components/common/LoadingSpinner';
import EmptyState from '../components/common/EmptyState';

const formatCurrency = (n) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(n || 0);

export default function SavingsGoals() {
  const [goals, setGoals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [contributeOpen, setContributeOpen] = useState(null);
  const [contributeAmount, setContributeAmount] = useState('');
  const [form, setForm] = useState({ name: '', targetAmount: '', currentAmount: 0, targetDate: '', description: '' });
  const [submitting, setSubmitting] = useState(false);

  const fetch = async () => {
    setLoading(true);
    try {
      const res = await getGoals();
      setGoals(res.data.data.goals);
    } catch { toast.error('Failed'); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetch(); }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await createGoal(form);
      toast.success('Goal created');
      setModalOpen(false);
      fetch();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed');
    } finally { setSubmitting(false); }
  };

  const handleContribute = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const goal = contributeOpen;
      const newAmount = (goal.currentAmount || 0) + parseFloat(contributeAmount);
      await updateGoal(goal._id, { currentAmount: newAmount });
      toast.success('Contribution added');
      setContributeOpen(null);
      setContributeAmount('');
      fetch();
    } catch { toast.error('Failed'); }
    finally { setSubmitting(false); }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this goal?')) return;
    try {
      await deleteGoal(id);
      toast.success('Deleted');
      fetch();
    } catch { toast.error('Failed'); }
  };

  if (loading) return <div className="flex items-center justify-center h-64"><LoadingSpinner size="lg" /></div>;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Savings Goals</h1>
          <p className="text-sm text-gray-500">Track progress toward your goals</p>
        </div>
        <button onClick={() => setModalOpen(true)} className="btn-primary">
          <Plus className="w-4 h-4" /> Add Goal
        </button>
      </div>

      {goals.length === 0 ? (
        <EmptyState title="No savings goals" description="Set a goal like a new laptop or vacation."
          action={<button onClick={() => setModalOpen(true)} className="btn-primary mt-2"><Plus className="w-4 h-4" /> Add Goal</button>} />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {goals.map((g) => {
            const progress = g.targetAmount > 0 ? Math.min(100, Math.round((g.currentAmount / g.targetAmount) * 100)) : 0;
            return (
              <div key={g._id} className="card">
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-lg bg-primary-50 flex items-center justify-center">
                      <Target className="w-5 h-5 text-primary-600" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-gray-900">{g.name}</h3>
                      {g.targetDate && (
                        <p className="text-xs text-gray-500">Target: {new Date(g.targetDate).toLocaleDateString()}</p>
                      )}
                    </div>
                  </div>
                  <button onClick={() => handleDelete(g._id)} className="p-1.5 rounded-md hover:bg-red-50">
                    <Trash2 className="w-4 h-4 text-red-500" />
                  </button>
                </div>
                <div className="flex justify-between text-sm mb-1">
                  <span className="text-gray-500">{formatCurrency(g.currentAmount)} saved</span>
                  <span className="font-medium">{formatCurrency(g.targetAmount)}</span>
                </div>
                <div className="w-full h-2.5 bg-gray-100 rounded-full overflow-hidden">
                  <div className="h-full bg-primary-500 rounded-full transition-all" style={{ width: `${progress}%` }} />
                </div>
                <div className="flex justify-between items-center mt-3">
                  <span className="text-sm font-medium text-primary-600">{progress}%</span>
                  <button onClick={() => setContributeOpen(g)} className="btn-secondary text-xs py-1.5">
                    Add Contribution
                  </button>
                </div>
                {g.isCompleted && (
                  <p className="mt-2 text-xs font-medium text-emerald-600">🎉 Goal completed!</p>
                )}
              </div>
            );
          })}
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Create Savings Goal">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="label">Goal Name</label>
            <input className="input" required value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} placeholder="New Laptop" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label">Target Amount</label>
              <input type="number" step="0.01" className="input" required value={form.targetAmount}
                onChange={(e) => setForm((f) => ({ ...f, targetAmount: e.target.value }))} />
            </div>
            <div>
              <label className="label">Current Amount</label>
              <input type="number" step="0.01" className="input" value={form.currentAmount}
                onChange={(e) => setForm((f) => ({ ...f, currentAmount: e.target.value }))} />
            </div>
          </div>
          <div>
            <label className="label">Target Date</label>
            <input type="date" className="input" value={form.targetDate}
              onChange={(e) => setForm((f) => ({ ...f, targetDate: e.target.value }))} />
          </div>
          <div>
            <label className="label">Description</label>
            <input className="input" value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} />
          </div>
          <div className="flex gap-3 pt-2">
            <button type="button" className="btn-secondary flex-1" onClick={() => setModalOpen(false)}>Cancel</button>
            <button type="submit" className="btn-primary flex-1" disabled={submitting}>
              {submitting ? <LoadingSpinner size="sm" /> : 'Create'}
            </button>
          </div>
        </form>
      </Modal>

      <Modal open={!!contributeOpen} onClose={() => setContributeOpen(null)} title="Add Contribution">
        <form onSubmit={handleContribute} className="space-y-4">
          <div>
            <label className="label">Amount to add</label>
            <input type="number" step="0.01" min="0.01" className="input" required value={contributeAmount}
              onChange={(e) => setContributeAmount(e.target.value)} />
          </div>
          <div className="flex gap-3 pt-2">
            <button type="button" className="btn-secondary flex-1" onClick={() => setContributeOpen(null)}>Cancel</button>
            <button type="submit" className="btn-primary flex-1" disabled={submitting}>
              {submitting ? <LoadingSpinner size="sm" /> : 'Add'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
