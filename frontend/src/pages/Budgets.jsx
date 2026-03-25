import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { getBudgets, createBudget, updateBudget, deleteBudget } from '../api/budgets';

const EXPENSE_CATEGORIES = ['FOOD', 'RENT', 'TRANSPORT', 'ENTERTAINMENT', 'HEALTH', 'OTHER'];

function formatCurrency(n) {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 2 }).format(Number(n));
}

function progressColor(ratio) {
  if (ratio >= 1) return 'bg-red-500';
  if (ratio >= 0.8) return 'bg-amber-500';
  return 'bg-green-500';
}

function currentMonth() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
}

export default function Budgets() {
  const [budgets, setBudgets] = useState([]);
  const [month, setMonth] = useState(currentMonth());
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);

  const { register, handleSubmit, reset, setValue } = useForm({
    defaultValues: {
      category: 'FOOD',
      monthlyLimit: '',
      month: currentMonth(),
    },
  });

  const load = () => {
    setLoading(true);
    getBudgets({ month: month || undefined })
      .then(({ data }) => setBudgets(data))
      .finally(() => setLoading(false));
  };

  useEffect(() => load(), [month]);

  const openAdd = () => {
    setEditingId(null);
    reset({ category: 'FOOD', monthlyLimit: '', month: month || currentMonth() });
    setModalOpen(true);
  };

  const openEdit = (b) => {
    setEditingId(b.id);
    setValue('category', b.category);
    setValue('monthlyLimit', b.monthlyLimit);
    setValue('month', b.month);
    setModalOpen(true);
  };

  const onSubmit = async (form) => {
    const payload = {
      category: form.category,
      monthlyLimit: Number(form.monthlyLimit),
      month: form.month,
    };
    try {
      if (editingId) {
        await updateBudget(editingId, payload);
      } else {
        await createBudget(payload);
      }
      setModalOpen(false);
      load();
    } catch (err) {
      console.error(err.response?.data?.message || 'Failed to save budget');
    }
  };

  const onDelete = async (id) => {
    if (!window.confirm('Delete this budget?')) return;
    try {
      await deleteBudget(id);
      load();
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold text-gray-800">Budgets</h1>
        <div className="flex items-center gap-3">
          <input
            type="month"
            value={month}
            onChange={(e) => setMonth(e.target.value)}
            className="px-3 py-2 border border-gray-300 rounded-lg text-sm"
          />
          <button
            onClick={openAdd}
            className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 font-medium"
          >
            Add Budget
          </button>
        </div>
      </div>

      {loading ? (
        <p className="text-gray-500">Loading...</p>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {budgets.map((b) => {
            const limit = Number(b.monthlyLimit);
            const spend = Number(b.currentSpend);
            const ratio = limit > 0 ? Math.min(spend / limit, 1.5) : 0;
            return (
              <div
                key={b.id}
                className="bg-white rounded-xl shadow-sm border border-gray-100 p-5 flex flex-col"
              >
                <div className="flex items-center justify-between mb-3">
                  <span className="font-medium text-gray-800">{b.category}</span>
                  <div className="flex gap-2">
                    <button onClick={() => openEdit(b)} className="text-indigo-600 hover:underline text-sm">Edit</button>
                    <button onClick={() => onDelete(b.id)} className="text-red-600 hover:underline text-sm">Delete</button>
                  </div>
                </div>
                <p className="text-sm text-gray-500 mb-1">
                  {formatCurrency(spend)} of {formatCurrency(limit)}
                </p>
                <div className="h-2.5 bg-gray-200 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all ${progressColor(ratio)}`}
                    style={{ width: `${Math.min(ratio * 100, 100)}%` }}
                  />
                </div>
                <p className="text-xs text-gray-400 mt-2">{b.month}</p>
              </div>
            );
          })}
        </div>
      )}

      {budgets.length === 0 && !loading && (
        <p className="text-gray-500">No budgets for this month. Add one to get started.</p>
      )}

      {modalOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-md w-full p-6">
            <h2 className="text-lg font-semibold text-gray-800 mb-4">
              {editingId ? 'Edit Budget' : 'Add Budget'}
            </h2>
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Category</label>
                <select {...register('category')} className="w-full px-4 py-2 border border-gray-300 rounded-lg">
                  {EXPENSE_CATEGORIES.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Monthly Limit ($)</label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  {...register('monthlyLimit', { required: true, min: 0 })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Month</label>
                <input type="month" {...register('month', { required: true })} className="w-full px-4 py-2 border border-gray-300 rounded-lg" />
              </div>
              <div className="flex gap-2 pt-2">
                <button type="submit" className="flex-1 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700">
                  {editingId ? 'Update' : 'Create'}
                </button>
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
