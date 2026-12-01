import { useEffect, useState } from 'react';
import {
  PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend,
  LineChart, Line, XAxis, YAxis, CartesianGrid, BarChart, Bar,
} from 'recharts';
import toast from 'react-hot-toast';
import { getCategoryBreakdown, getTrends, getIncomeExpense } from '../api/analyticsApi';
import LoadingSpinner from '../components/common/LoadingSpinner';

const COLORS = ['#6366f1', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#06b6d4', '#ec4899', '#84cc16'];
const formatCurrency = (n) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(n || 0);

export default function Analytics() {
  const [period, setPeriod] = useState('month');
  const [categoryData, setCategoryData] = useState([]);
  const [trendsData, setTrendsData] = useState([]);
  const [incomeExpense, setIncomeExpense] = useState([]);
  const [loading, setLoading] = useState(true);
  const [totals, setTotals] = useState({ income: 0, expense: 0 });

  useEffect(() => {
    const fetch = async () => {
      setLoading(true);
      try {
        const [catRes, trendRes, ieRes] = await Promise.all([
          getCategoryBreakdown({ period, type: 'expense' }),
          getTrends({ period }),
          getIncomeExpense({ period }),
        ]);
        setCategoryData(catRes.data.data.data || []);
        setTotals({
          income: 0,
          expense: catRes.data.data.grandTotal || 0,
        });

        const trends = (trendRes.data.data.data || []).map((d) => ({
          name: `${d._id.month}/${d._id.day}`,
          amount: d.total,
        }));
        setTrendsData(trends);

        const ieMap = {};
        (ieRes.data.data.data || []).forEach((item) => {
          const key = `${item._id.month}/${item._id.day || item._id.year}`;
          if (!ieMap[key]) ieMap[key] = { name: key, income: 0, expense: 0 };
          if (item._id.type === 'income') ieMap[key].income = item.total;
          else ieMap[key].expense = item.total;
        });
        const ieArr = Object.values(ieMap);
        setIncomeExpense(ieArr);
        setTotals((t) => ({
          ...t,
          income: ieArr.reduce((s, d) => s + d.income, 0),
        }));
      } catch {
        toast.error('Failed to load analytics');
      } finally {
        setLoading(false);
      }
    };
    fetch();
  }, [period]);

  if (loading) return <div className="flex items-center justify-center h-64"><LoadingSpinner size="lg" /></div>;

  const netSavings = totals.income - totals.expense;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Analytics</h1>
          <p className="text-sm text-gray-500">Insights from your transactions</p>
        </div>
        <div className="flex gap-1 bg-gray-100 rounded-lg p-1">
          {['week', 'month', '3months', 'year'].map((p) => (
            <button
              key={p}
              onClick={() => setPeriod(p)}
              className={`px-3 py-1.5 text-sm font-medium rounded-md transition-colors ${
                period === p ? 'bg-white text-primary-700 shadow-sm' : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              {p === '3months' ? '3 Months' : p.charAt(0).toUpperCase() + p.slice(1)}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="card text-center">
          <p className="text-sm text-gray-500">Total Income</p>
          <p className="text-2xl font-bold text-emerald-600 mt-1">{formatCurrency(totals.income)}</p>
        </div>
        <div className="card text-center">
          <p className="text-sm text-gray-500">Total Expenses</p>
          <p className="text-2xl font-bold text-red-600 mt-1">{formatCurrency(totals.expense)}</p>
        </div>
        <div className="card text-center">
          <p className="text-sm text-gray-500">Net Savings</p>
          <p className={`text-2xl font-bold mt-1 ${netSavings >= 0 ? 'text-primary-600' : 'text-red-600'}`}>
            {formatCurrency(netSavings)}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card">
          <h2 className="text-base font-semibold mb-4">Expense by Category</h2>
          {categoryData.length > 0 ? (
            <ResponsiveContainer width="100%" height={280}>
              <PieChart>
                <Pie data={categoryData} dataKey="total" nameKey="name" cx="50%" cy="50%" innerRadius={60} outerRadius={100} paddingAngle={2}>
                  {categoryData.map((_, i) => (
                    <Cell key={i} fill={COLORS[i % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip formatter={(v) => formatCurrency(v)} />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-64 flex items-center justify-center text-gray-400 text-sm">No data</div>
          )}
        </div>

        <div className="card">
          <h2 className="text-base font-semibold mb-4">Spending Trends</h2>
          {trendsData.length > 0 ? (
            <ResponsiveContainer width="100%" height={280}>
              <LineChart data={trendsData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip formatter={(v) => formatCurrency(v)} />
                <Line type="monotone" dataKey="amount" stroke="#6366f1" strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-64 flex items-center justify-center text-gray-400 text-sm">No data</div>
          )}
        </div>

        <div className="card lg:col-span-2">
          <h2 className="text-base font-semibold mb-4">Income vs Expense</h2>
          {incomeExpense.length > 0 ? (
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={incomeExpense}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip formatter={(v) => formatCurrency(v)} />
                <Legend />
                <Bar dataKey="income" fill="#10b981" radius={[4, 4, 0, 0]} name="Income" />
                <Bar dataKey="expense" fill="#ef4444" radius={[4, 4, 0, 0]} name="Expense" />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-64 flex items-center justify-center text-gray-400 text-sm">No data</div>
          )}
        </div>
      </div>
    </div>
  );
}
