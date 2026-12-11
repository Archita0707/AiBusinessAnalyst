import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import {
  Database,
  Mail,
  Lock,
  User as UserIcon,
  ArrowRight,
  ShieldCheck,
  Sparkles,
  Eye,
  EyeOff,
  Sun,
  Moon,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import { login, register } from '../Services/api';
import { useTheme } from '../context/ThemeContext';

export default function Auth() {
  const navigate = useNavigate();
  const { theme, toggleTheme } = useTheme();

  const [isLogin, setIsLogin] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    password: '',
    role: 'BusinessUser',
  });

  if (localStorage.getItem('token')) {
    return <Navigate to="/dashboard" replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');
    setLoading(true);

    try {
      if (isLogin) {
        const res = await login(formData.email, formData.password);
        localStorage.setItem('token', res.data.token);
        localStorage.setItem(
          'user',
          JSON.stringify({
            email: res.data.email,
            fullName: res.data.fullName,
            role: res.data.role,
          })
        );
        navigate('/dashboard', { replace: true });
      } else {
        await register(
          formData.fullName.trim() || formData.email.split('@')[0],
          formData.email,
          formData.password,
          formData.role
        );
        setIsLogin(true);
        setSuccessMsg('Account registered successfully. Sign in with your credentials.');
      }
    } catch (err) {
      const data = err.response?.data;
      const msg =
        data?.message ||
        (Array.isArray(data) ? data.map((item) => item.description).join(' ') : null) ||
        'Authentication failed. Please check your credentials and API server.';
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-wrapper">
      {/* Left Hero Preview */}
      <div className="auth-hero">
        <div style={{ maxWidth: 540 }}>
          <span className="badge badge-accent" style={{ marginBottom: '1.25rem', padding: '0.4rem 0.85rem' }}>
            <Sparkles size={14} /> Glass-Box AI Business Intelligence
          </span>

          <h1 style={{ fontSize: '2.5rem', fontWeight: 800, lineHeight: 1.15, marginBottom: '1rem' }}>
            Ask Business Questions.{' '}
            <span style={{ color: 'var(--accent-text)' }}>Verify Every Query.</span>
          </h1>

          <p style={{ color: 'var(--text-secondary)', fontSize: '1.02rem', marginBottom: '2rem' }}>
            Translate natural language into schema-aware T-SQL grounded in your Business Glossary, inspect and edit queries before execution, and visualize answers instantly.
          </p>

          <div className="card card-pad" style={{ background: 'var(--bg-surface)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
              <span style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', fontWeight: 600, fontSize: '0.85rem' }}>
                <Database size={16} style={{ color: 'var(--accent-text)' }} /> Glass-Box SQL Preview
              </span>
              <span className="badge badge-success">Read-Only Verified</span>
            </div>
            <pre
              style={{
                background: 'var(--bg-code)',
                color: 'var(--text-code)',
                padding: '0.9rem',
                borderRadius: 8,
                fontSize: '0.8rem',
                overflowX: 'auto',
              }}
            >
{`SELECT pc.Name AS Category, SUM(sod.LineTotal) AS Revenue
FROM SalesLT.SalesOrderHeader soh
JOIN SalesLT.SalesOrderDetail sod ON soh.SalesOrderID = sod.SalesOrderID
JOIN SalesLT.Product p ON sod.ProductID = p.ProductID
JOIN SalesLT.ProductCategory pc ON p.ProductCategoryID = pc.ProductCategoryID
WHERE soh.Status = 5
GROUP BY pc.Name;`}
            </pre>
          </div>
        </div>
      </div>

      {/* Right Auth Form */}
      <div className="auth-panel">
        <div style={{ position: 'absolute', top: '1.25rem', right: '1.25rem' }}>
          <button
            type="button"
            onClick={toggleTheme}
            className="btn btn-secondary btn-sm"
            aria-label="Toggle day and night mode"
          >
            {theme === 'dark' ? <Sun size={15} /> : <Moon size={15} />}
            <span>{theme === 'dark' ? 'Day Mode' : 'Night Mode'}</span>
          </button>
        </div>

        <div className="card card-pad" style={{ width: '100%', maxWidth: 420, padding: '2rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '0.75rem' }}>
            <div className="brand-icon" style={{ width: 32, height: 32 }}>
              <Database size={16} />
            </div>
            <span style={{ fontWeight: 700, fontSize: '0.95rem', color: 'var(--accent-text)' }}>
              Schema-Aware AI Analyst
            </span>
          </div>

          <h2 style={{ fontSize: '1.5rem', fontWeight: 700 }}>
            {isLogin ? 'Welcome back' : 'Create an account'}
          </h2>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem', marginBottom: '1.25rem' }}>
            {isLogin
              ? 'Sign in to query your connected databases.'
              : 'Register with a password (8+ chars, at least 1 digit).'}
          </p>

          {/* Tabs */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: '0.4rem',
              padding: '0.3rem',
              background: 'var(--bg-subtle)',
              borderRadius: 10,
              marginBottom: '1.25rem',
            }}
          >
            <button
              type="button"
              className={`btn btn-sm ${isLogin ? 'btn-primary' : 'btn-secondary'}`}
              style={!isLogin ? { background: 'transparent', borderColor: 'transparent' } : undefined}
              onClick={() => {
                setIsLogin(true);
                setError('');
              }}
            >
              Sign In
            </button>
            <button
              type="button"
              className={`btn btn-sm ${!isLogin ? 'btn-primary' : 'btn-secondary'}`}
              style={isLogin ? { background: 'transparent', borderColor: 'transparent' } : undefined}
              onClick={() => {
                setIsLogin(false);
                setError('');
                setSuccessMsg('');
              }}
            >
              Register
            </button>
          </div>

          {error && (
            <div className="alert alert-error" style={{ marginBottom: '1rem' }}>
              <AlertCircle size={17} style={{ flexShrink: 0, marginTop: 2 }} />
              <span>{error}</span>
            </div>
          )}

          {successMsg && (
            <div className="alert alert-success" style={{ marginBottom: '1rem' }}>
              <CheckCircle2 size={17} style={{ flexShrink: 0, marginTop: 2 }} />
              <span>{successMsg}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '0.95rem' }}>
            {!isLogin && (
              <>
                <div>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, marginBottom: '0.35rem' }}>
                    Full Name
                  </label>
                  <div style={{ position: 'relative' }}>
                    <UserIcon
                      size={16}
                      style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }}
                    />
                    <input
                      type="text"
                      className="input"
                      style={{ paddingLeft: '2.35rem' }}
                      placeholder="Jane Analyst"
                      required
                      value={formData.fullName}
                      onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                    />
                  </div>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, marginBottom: '0.35rem' }}>
                    Role
                  </label>
                  <select
                    className="select"
                    value={formData.role}
                    onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                  >
                    <option value="BusinessUser">Business User (Analyst)</option>
                    <option value="Admin">System Administrator (Data Steward)</option>
                  </select>
                </div>
              </>
            )}

            <div>
              <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, marginBottom: '0.35rem' }}>
                Email Address
              </label>
              <div style={{ position: 'relative' }}>
                <Mail
                  size={16}
                  style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }}
                />
                <input
                  type="email"
                  className="input"
                  style={{ paddingLeft: '2.35rem' }}
                  placeholder="name@company.com"
                  required
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                />
              </div>
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, marginBottom: '0.35rem' }}>
                Password
              </label>
              <div style={{ position: 'relative' }}>
                <Lock
                  size={16}
                  style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }}
                />
                <input
                  type={showPassword ? 'text' : 'password'}
                  className="input"
                  style={{ paddingLeft: '2.35rem', paddingRight: '2.5rem' }}
                  placeholder="••••••••"
                  required
                  minLength={isLogin ? 1 : 8}
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  style={{
                    position: 'absolute',
                    right: 10,
                    top: '50%',
                    transform: 'translateY(-50%)',
                    background: 'transparent',
                    border: 'none',
                    cursor: 'pointer',
                    color: 'var(--text-muted)',
                  }}
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            <button type="submit" className="btn btn-primary" disabled={loading} style={{ width: '100%', padding: '0.72rem' }}>
              {loading ? 'Authenticating...' : isLogin ? 'Sign In' : 'Create Account'}
              <ArrowRight size={17} />
            </button>
          </form>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '0.45rem',
              marginTop: '1.25rem',
              paddingTop: '1rem',
              borderTop: '1px solid var(--border-subtle)',
              fontSize: '0.78rem',
              color: 'var(--text-muted)',
            }}
          >
            <ShieldCheck size={15} style={{ color: 'var(--success-text)' }} />
            <span>JWT Role-Based Access & Read-Only Execution</span>
          </div>
        </div>
      </div>
    </div>
  );
}
