import { NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  MessageSquare,
  BookOpen,
  Database,
  LogOut,
  Sun,
  Moon,
  X,
} from 'lucide-react';
import { useTheme } from '../context/ThemeContext';

export default function Sidebar({ isOpen, onClose }) {
  const navigate = useNavigate();
  const { theme, toggleTheme } = useTheme();

  let user = { fullName: 'Analyst', email: '', role: 'BusinessUser' };
  try {
    const stored = localStorage.getItem('user');
    if (stored) user = { ...user, ...JSON.parse(stored) };
  } catch {
    // ignore invalid JSON
  }

  const navItems = [
    { path: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { path: '/chat', label: 'AI Analyst', icon: MessageSquare },
    { path: '/glossary', label: 'Business Glossary', icon: BookOpen },
    { path: '/datasources', label: 'Data Sources', icon: Database },
  ];

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    navigate('/login', { replace: true });
  };

  return (
    <aside className={`sidebar ${isOpen ? 'open' : ''}`}>
      <div>
        <div className="sidebar-brand" style={{ justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.7rem' }}>
            <div className="brand-icon">
              <Database size={18} />
            </div>
            <div>
              <div className="brand-title">Schema-Aware AI</div>
              <div className="brand-sub">Business Analyst</div>
            </div>
          </div>
          {onClose && (
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={onClose}
              aria-label="Close navigation menu"
              style={{ display: isOpen ? 'inline-flex' : 'none' }}
            >
              <X size={16} />
            </button>
          )}
        </div>

        <nav className="nav-list">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.path}
                to={item.path}
                onClick={onClose}
                className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
              >
                <Icon size={18} />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>
      </div>

      <div className="sidebar-footer">
        <button
          type="button"
          onClick={toggleTheme}
          className="btn btn-secondary"
          style={{ width: '100%', justifyContent: 'space-between' }}
          aria-label="Toggle day and night mode"
        >
          <span style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
            {theme === 'dark' ? 'Day Mode' : 'Night Mode'}
          </span>
          <span className="badge badge-neutral" style={{ fontSize: '0.7rem' }}>
            {theme === 'dark' ? 'Night' : 'Day'}
          </span>
        </button>

        <div className="user-pill">
          <div className="user-pill-name">{user.fullName || user.email || 'Analyst'}</div>
          <div className="user-pill-meta">
            <span>{user.email}</span>
            <span className={`badge ${user.role === 'Admin' ? 'badge-accent' : 'badge-neutral'}`}>
              {user.role || 'User'}
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={handleLogout}
          className="btn btn-danger-ghost"
          style={{ width: '100%', justifyContent: 'flex-start' }}
        >
          <LogOut size={17} />
          <span>Sign Out</span>
        </button>
      </div>
    </aside>
  );
}
