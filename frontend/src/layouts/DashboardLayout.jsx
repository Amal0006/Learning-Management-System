import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  GraduationCap,
  LayoutDashboard,
  BookOpen,
  Users,
  Bell,
  Calendar,
  Award,
  MessageSquare,
  UserCircle,
  LogOut,
  Menu,
  X,
  FolderKanban,
  Megaphone,
  PlusCircle,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { WakeupBanner } from '../components/WakeupBanner.jsx';
import { BackButton } from '../components/BackButton.jsx';
import { ScrollToTopButton } from '../components/ScrollToTopButton.jsx';

const navByRole = {
  admin: [
    { to: '/admin', label: 'Overview', icon: LayoutDashboard, end: true },
    { to: '/admin/users', label: 'Users & Roles', icon: Users },
    { to: '/admin/courses', label: 'Courses', icon: BookOpen },
    { to: '/admin/categories', label: 'Categories', icon: FolderKanban },
    { to: '/admin/announcements', label: 'Announcements', icon: Megaphone },
    { to: '/calendar', label: 'Academic Calendar', icon: Calendar },
  ],
  instructor: [
    { to: '/instructor', label: 'Overview', icon: LayoutDashboard, end: true },
    { to: '/instructor/courses', label: 'My Courses', icon: BookOpen },
    { to: '/instructor/courses/new', label: 'Create Course', icon: PlusCircle },
    { to: '/instructor/grading', label: 'Grading Queue', icon: MessageSquare },
    { to: '/calendar', label: 'Academic Calendar', icon: Calendar },
  ],
  student: [
    { to: '/student', label: 'Overview', icon: LayoutDashboard, end: true },
    { to: '/courses', label: 'Course Catalog', icon: BookOpen },
    { to: '/student/my-courses', label: 'My Learning', icon: GraduationCap },
    { to: '/student/certificates', label: 'Certificates', icon: Award },
    { to: '/calendar', label: 'Academic Calendar', icon: Calendar },
  ],
};

export function DashboardLayout({ children, title, unreadCount = 0 }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const navItems = navByRole[user?.role] || navByRole.student;

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const SidebarContent = () => (
    <div className="flex flex-col h-full bg-[#0F1E36] text-[#FAF8F4]">
      <div className="h-16 px-6 flex items-center justify-between border-b border-white/10">
        <Link to="/" className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-[#1D4ED8] flex items-center justify-center">
            <GraduationCap className="w-5 h-5 text-white" />
          </div>
          <span className="font-editorial text-2xl tracking-tight">Athenaeum</span>
        </Link>
        <button
          onClick={() => setSidebarOpen(false)}
          className="lg:hidden text-white/70 hover:text-white"
          aria-label="Close sidebar"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <div className="px-4 py-5 flex-1 overflow-y-auto space-y-1">
        <p className="px-3 mb-2 text-[11px] font-semibold uppercase tracking-widest text-white/40">
          {user?.role} Portal
        </p>
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-[#1D4ED8] text-white'
                    : 'text-white/75 hover:bg-white/10 hover:text-white'
                }`
              }
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span>{item.label}</span>
            </NavLink>
          );
        })}
      </div>

      <div className="p-4 border-t border-white/10 space-y-1">
        <NavLink
          to="/notifications"
          onClick={() => setSidebarOpen(false)}
          className={({ isActive }) =>
            `flex items-center justify-between px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
              isActive ? 'bg-[#1D4ED8] text-white' : 'text-white/75 hover:bg-white/10 hover:text-white'
            }`
          }
        >
          <span className="flex items-center gap-3">
            <Bell className="w-4 h-4" />
            Notifications
          </span>
          {unreadCount > 0 && (
            <span className="px-2 py-0.5 text-xs rounded-full bg-amber-400 text-[#0F1E36] font-semibold">
              {unreadCount}
            </span>
          )}
        </NavLink>
        <NavLink
          to="/profile"
          onClick={() => setSidebarOpen(false)}
          className={({ isActive }) =>
            `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
              isActive ? 'bg-[#1D4ED8] text-white' : 'text-white/75 hover:bg-white/10 hover:text-white'
            }`
          }
        >
          <UserCircle className="w-4 h-4" />
          <span>Profile & Security</span>
        </NavLink>
        <button
          onClick={handleLogout}
          className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-white/75 hover:bg-red-500/20 hover:text-red-200 transition-colors cursor-pointer"
        >
          <LogOut className="w-4 h-4" />
          <span>Sign Out</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#FAF8F4] flex flex-col">
      <WakeupBanner />
      <div className="flex flex-1">
        <aside className="hidden lg:block w-64 shrink-0">
          <div className="fixed inset-y-0 left-0 w-64 z-30">
            <SidebarContent />
          </div>
        </aside>

        {sidebarOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex">
            <div className="w-64 h-full">
              <SidebarContent />
            </div>
            <div className="flex-1 bg-black/40" onClick={() => setSidebarOpen(false)} />
          </div>
        )}

        <div className="flex-1 flex flex-col min-w-0">
          <header className="h-16 bg-white/90 backdrop-blur-sm border-b border-[#E5E0D8] px-4 sm:px-8 flex items-center justify-between sticky top-0 z-20">
            <div className="flex items-center gap-3 min-w-0">
              <button
                onClick={() => setSidebarOpen(true)}
                className="lg:hidden p-2 rounded-lg text-[#0F1E36] hover:bg-[#F2EFE9]"
                aria-label="Open menu"
              >
                <Menu className="w-5 h-5" />
              </button>
              <BackButton className="hidden sm:inline-flex" />
              <h1 className="text-xl sm:text-2xl font-editorial text-[#0F1E36] truncate">{title}</h1>
            </div>

            <div className="flex items-center gap-4">
              <Link
                to="/notifications"
                className="relative p-2 rounded-lg text-[#5B6472] hover:bg-[#F2EFE9] hover:text-[#0F1E36]"
                aria-label="Notifications"
              >
                <Bell className="w-5 h-5" />
                {unreadCount > 0 && (
                  <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-[#1D4ED8]" />
                )}
              </Link>
              <Link to="/profile" className="flex items-center gap-2.5 pl-2 border-l border-[#E5E0D8]">
                <div className="w-8 h-8 rounded-full bg-[#0F1E36] text-white flex items-center justify-center text-xs font-semibold">
                  {user?.name?.charAt(0)?.toUpperCase() || 'U'}
                </div>
                <div className="hidden sm:block text-left">
                  <p className="text-sm font-medium text-[#0F1E36] leading-none">{user?.name}</p>
                  <p className="text-xs text-[#5B6472] capitalize mt-0.5">{user?.role}</p>
                </div>
              </Link>
            </div>
          </header>

          <main className="flex-1 p-4 sm:p-8 max-w-7xl w-full mx-auto">{children}</main>
        </div>
      </div>
      <ScrollToTopButton />
    </div>
  );
}
