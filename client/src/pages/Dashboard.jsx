import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Wallet,
  TrendingUp,
  TrendingDown,
  PiggyBank,
  Plus,
  ArrowUpRight,
  ArrowDownRight,
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts';
import toast from 'react-hot-toast';
import { getDashboard, getIncomeExpense } from '../api/analyticsApi';
import StatCard from '../components/common/StatCard';
import LoadingSpinner from '../components/common/LoadingSpinner';
import EmptyState from '../components/common/EmptyState';

const formatCurrency = (n) =>
  new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(n || 0);

export default function Dashboard() {
  const [data, setData] = useState(null);
  const [chartData, setChartData] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [dashRes, chartRes] = await Promise.all([
          getDashboard(),
          getIncomeExpense({ period: 'month' }),
        ]);
        setData(dashRes.data.data);

        // Transform chart data
        const raw = chartRes.data.data.data || [];
        const map = {};
        raw.forEach((item) => {
          const key = `${item._id.month}/${item._id.day || item._id.year}`;
          if (!map[key]) map[key] = { name: key, income: 0, expense: 0 };
          if (item._id.type === 'income') map[key].income = item.total;
          else map[key].expense = item.total;
        });
        setChartData(Object.values(map));
      } catch (err) {
        toast.error('Failed to load dashboard');
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  if (!data) {
    return <EmptyState title="Unable to load dashboard" description="Please try again later." />;
  }

  const budgetWarning =
    data.budgetPercentage >= 100
      ? `Budget exceeded by ${formatCurrency(data.currentMonthExpenses - data.monthlyBudget)}`
      : data.budgetPercentage >= 90
      ? `You have used ${data.budgetPercentage}% of your monthly budget.`
      : data.budgetPercentage >= 75
      ? `Budget usage is high (${data.budgetPercentage}%).`
      : data.budgetPercentage >= 50
      ? `You have used ${data.budgetPercentage}% of your monthly budget.`
      : null;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
          <p className="text-sm text-gray-500">Your financial overview</p>
        </div>
        <Link to="/transactions" className="btn-primary">
          <Plus className="w-4 h-4" />
          Add Transaction
        </Link>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        <StatCard
          title="Total Balance"
          value={formatCurrency(data.totalBalance)}
          icon={Wallet}
          color="primary"
        />
        <StatCard
          title="Total Income"
          value={formatCurrency(data.totalIncome)}
          icon={TrendingUp}
          color="green"
        />
        <StatCard
          title="Total Expenses"
          value={formatCurrency(data.totalExpenses)}
          icon={TrendingDown}
          color="red"
        />
        <StatCard
          title="Monthly Budget"
          value={formatCurrency(data.monthlyBudget)}
          icon={PiggyBank}
          color="amber"
        />
        <StatCard
          title="Remaining Budget"
          value={formatCurrency(data.remainingBudget)}
          subtitle={`${data.budgetPercentage}% used`}
          icon={PiggyBank}
          color={data.budgetPercentage >= 90 ? 'red' : 'primary'}
        />
        <StatCard
          title="Budget Used"
          value={`${data.budgetPercentage}%`}
          subtitle={formatCurrency(data.currentMonthExpenses) + ' spent'}
          icon={PiggyBank}
          color={data.budgetPercentage >= 90 ? 'red' : data.budgetPercentage >= 75 ? 'amber' : 'green'}
        />
      </div>

      {budgetWarning && (
        <div
          className={`p-4 rounded-lg text-sm font-medium ${
            data.budgetPercentage >= 100
              ? 'bg-red-50 text-red-700'
              : data.budgetPercentage >= 90
              ? 'bg-amber-50 text-amber-700'
              : 'bg-blue-50 text-blue-700'
          }`}
        >
          {budgetWarning}
        </div>
      )}

      {/* Chart + Recent */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 card">
          <h2 className="text-base font-semibold text-gray-900 mb-4">Income vs Expenses</h2>
          {chartData.length > 0 ? (
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip formatter={(v) => formatCurrency(v)} />
                <Legend />
                <Bar dataKey="income" fill="#10b981" radius={[4, 4, 0, 0]} name="Income" />
                <Bar dataKey="expense" fill="#ef4444" radius={[4, 4, 0, 0]} name="Expense" />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-64 flex items-center justify-center text-gray-400 text-sm">
              No transaction data yet
            </div>
          )}
        </div>

        <div className="card">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-semibold text-gray-900">Recent Transactions</h2>
            <Link to="/transactions" className="text-sm text-primary-600 hover:text-primary-700">
              View all
            </Link>
          </div>
          <div className="space-y-3">
            {data.recentTransactions?.length > 0 ? (
              data.recentTransactions.map((tx) => (
                <div
                  key={tx._id}
                  className="flex items-center justify-between py-2 border-b border-gray-50 last:border-0"
                >
                  <div className="flex items-center gap-3">
                    <div
                      className={`w-8 h-8 rounded-full flex items-center justify-center ${
                        tx.type === 'income' ? 'bg-emerald-50' : 'bg-red-50'
                      }`}
                    >
                      {tx.type === 'income' ? (
                        <ArrowUpRight className="w-4 h-4 text-emerald-600" />
                      ) : (
                        <ArrowDownRight className="w-4 h-4 text-red-600" />
                      )}
                    </div>
                    <div>
                      <p className="text-sm font-medium text-gray-900">
                        {tx.category?.name || 'Uncategorized'}
                      </p>
                      <p className="text-xs text-gray-500">
                        {new Date(tx.date).toLocaleDateString()}
                      </p>
                    </div>
                  </div>
                  <span
                    className={`text-sm font-semibold ${
                      tx.type === 'income' ? 'text-emerald-600' : 'text-red-600'
                    }`}
                  >
                    {tx.type === 'income' ? '+' : '-'}
                    {formatCurrency(tx.amount)}
                  </span>
                </div>
              ))
            ) : (
              <p className="text-sm text-gray-400 text-center py-8">No transactions yet</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
