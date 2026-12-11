import { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  FileText,
  Sparkles,
  BookOpenCheck,
  BarChart3,
  History,
  User,
  Settings,
  LogOut,
  Menu,
  X,
  BrainCircuit,
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/pdfs', label: 'My PDFs', icon: FileText },
  { to: '/generate-quiz', label: 'Generate Quiz', icon: Sparkles },
  { to: '/quizzes', label: 'My Quizzes', icon: BookOpenCheck },
  { to: '/performance', label: 'Performance Analysis', icon: BarChart3 },
  { to: '/history', label: 'Study History', icon: History },
  { to: '/profile', label: 'Profile', icon: User },
  { to: '/settings', label: 'Settings', icon: Settings },
];

export default function DashboardLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { user, logout } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    toast.info('You have been logged out.');
    navigate('/login');
  };

  return (
    <div className="app-shell">
      <div
        className={`sidebar-backdrop ${sidebarOpen ? 'open' : ''}`}
        onClick={() => setSidebarOpen(false)}
      />

      <aside className={`sidebar ${sidebarOpen ? 'open' : ''}`}>
        <div className="sidebar-brand">
          <div className="brand-logo">
            <BrainCircuit size={20} />
          </div>
          <div className="brand-text">
            <span className="brand-name">PDF2Quiz AI</span>
            <span className="brand-sub">Smart Learning SaaS</span>
          </div>
          <button
            type="button"
            className="mobile-menu-btn"
            style={{ marginLeft: 'auto' }}
            onClick={() => setSidebarOpen(false)}
            aria-label="Close sidebar"
          >
            <X size={18} />
          </button>
        </div>

        <nav className="sidebar-nav">
          {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
            >
              <Icon size={18} />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="sidebar-footer">
          <button type="button" className="sidebar-link" onClick={handleLogout}>
            <LogOut size={18} color="#fca5a5" />
            <span style={{ color: '#fca5a5' }}>Logout</span>
          </button>
        </div>
      </aside>

      <div className="main-area">
        <header className="topbar">
          <div className="flex-row">
            <button
              type="button"
              className="mobile-menu-btn"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open menu"
            >
              <Menu size={20} />
            </button>
            <span className="text-sm text-muted">
              Welcome back, <strong style={{ color: 'var(--text-primary)' }}>{user?.name}</strong>
            </span>
          </div>
          <div className="flex-row">
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => navigate('/generate-quiz')}
            >
              <Sparkles size={15} />
              New Quiz
            </button>
          </div>
        </header>

        <main className="page-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
