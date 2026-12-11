import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { BrainCircuit, LogIn } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const { login } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = location.state?.from?.pathname || '/dashboard';

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await login({ email, password });
      toast.success('Signed in successfully.');
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-banner">
        <Link to="/" className="flex-row">
          <div className="brand-logo">
            <BrainCircuit size={20} />
          </div>
          <div>
            <div className="brand-name">PDF2Quiz AI</div>
            <div className="brand-sub">Smart Learning & Performance Analysis</div>
          </div>
        </Link>

        <div className="stack-md">
          <h2 style={{ fontSize: '2rem' }}>Welcome back to your personal exam studio.</h2>
          <p className="text-secondary">
            Pick up where you left off — review your weak topics, retake quizzes, and inspect your
            latest PDF analyses.
          </p>
        </div>

        <div className="text-xs text-muted">Private user-isolated quizzes & analytics</div>
      </div>

      <div className="auth-form-panel">
        <div className="auth-card stack-md">
          <div>
            <h2>Sign in</h2>
            <p className="text-muted text-sm">Enter your credentials to access your dashboard.</p>
          </div>

          {error && (
            <div className="badge badge-danger" style={{ borderRadius: 8, padding: '10px 12px' }}>
              {error}
            </div>
          )}

          <form className="stack-md" onSubmit={handleSubmit}>
            <div className="form-group">
              <label className="form-label" htmlFor="login-email">Email Address</label>
              <input
                id="login-email"
                className="form-input"
                type="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <div className="flex-between">
                <label className="form-label" htmlFor="login-password">Password</label>
                <Link to="/forgot-password" className="text-xs" style={{ color: 'var(--purple-400)' }}>
                  Forgot password?
                </Link>
              </div>
              <input
                id="login-password"
                className="form-input"
                type="password"
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>

            <button type="submit" className="btn btn-primary" disabled={submitting}>
              <LogIn size={17} />
              {submitting ? 'Signing in...' : 'Sign In'}
            </button>
          </form>

          <p className="text-sm text-muted" style={{ textAlign: 'center' }}>
            Don&apos;t have an account?{' '}
            <Link to="/register" style={{ color: 'var(--purple-400)', fontWeight: 600 }}>
              Create one
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
