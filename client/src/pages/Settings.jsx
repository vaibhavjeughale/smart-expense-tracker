import { useSelector } from 'react-redux';

export default function Settings() {
  const { user } = useSelector((state) => state.auth);

  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Settings</h1>
        <p className="text-sm text-gray-500">Manage your account</p>
      </div>

      <div className="card">
        <h2 className="text-base font-semibold text-gray-900 mb-4">Profile</h2>
        <div className="space-y-3">
          <div>
            <label className="label">Name</label>
            <input className="input bg-gray-50" value={user?.name || ''} disabled />
          </div>
          <div>
            <label className="label">Email</label>
            <input className="input bg-gray-50" value={user?.email || ''} disabled />
          </div>
        </div>
      </div>

      <div className="card">
        <h2 className="text-base font-semibold text-gray-900 mb-2">About</h2>
        <p className="text-sm text-gray-500">
          Smart Expense Tracker — a full-stack MERN application for personal finance management.
          Built for the ZeeshanAli.org Junior MERN Stack Developer Internship Task.
        </p>
      </div>
    </div>
  );
}
