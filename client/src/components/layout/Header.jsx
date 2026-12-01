import { Menu, Bell } from 'lucide-react';
import { useSelector } from 'react-redux';

export default function Header({ setSidebarOpen }) {
  const { user } = useSelector((state) => state.auth);

  return (
    <header className="sticky top-0 z-30 flex items-center justify-between h-16 px-4 bg-white border-b border-gray-200 lg:px-6">
      <button
        className="p-2 rounded-lg hover:bg-gray-100 lg:hidden"
        onClick={() => setSidebarOpen(true)}
      >
        <Menu className="w-5 h-5" />
      </button>

      <div className="hidden lg:block">
        <h1 className="text-lg font-semibold text-gray-900">
          Welcome back{user?.name ? `, ${user.name.split(' ')[0]}` : ''}
        </h1>
      </div>

      <div className="flex items-center gap-3">
        <button className="p-2 rounded-lg hover:bg-gray-100 relative">
          <Bell className="w-5 h-5 text-gray-600" />
        </button>
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-full bg-primary-100 text-primary-700 flex items-center justify-center text-sm font-semibold">
            {user?.name?.charAt(0)?.toUpperCase() || 'U'}
          </div>
          <span className="hidden sm:block text-sm font-medium text-gray-700">
            {user?.name || 'User'}
          </span>
        </div>
      </div>
    </header>
  );
}
