import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { BrainCircuit, UserPlus } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';

export default function RegisterPage() {
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
  });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const { register } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (form.name.trim().length < 2) {
      return setError('Full name must be at least 2 characters.');
    }
    if (!/^\S+@\S+\.\S+$/.test(form.email.trim())) {
      return setError('Please enter a valid email address.');
    }
    if (form.password.length < 6) {
      return setError('Password must be at least 6 characters.');
    }
    if (form.password !== form.confirmPassword) {
      return setError('Passwords do not match.');
    }

    setSubmitting(true);
    try {
      await register(form);
      toast.success('Welcome to PDF2Quiz AI! Your account is ready.');
      navigate('/dashboard');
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
          <h2 style={{ fontSize: '2rem' }}>Build smarter study habits from your own PDFs.</h2>
          <p className="text-secondary">
            Extract structured chapter summaries, take timed adaptive quizzes, and track your
            topic-level growth over time.
          </p>
        </div>

        <div className="text-xs text-muted">Secure JWT authentication • Personal cloud workspace</div>
      </div>

      <div className="auth-form-panel">
        <div className="auth-card stack-md">
          <div>
            <h2>Create your account</h2>
            <p className="text-muted text-sm">Start converting PDFs into quizzes in seconds.</p>
          </div>

          {error && (
            <div className="badge badge-danger" style={{ borderRadius: 8, padding: '10px 12px' }}>
              {error}
            </div>
          )}

          <form className="stack-md" onSubmit={handleSubmit}>
            <div className="form-group">
              <label className="form-label" htmlFor="reg-name">Full Name</label>
              <input
                id="reg-name"
                className="form-input"
                type="text"
                placeholder="Vaishnavi Sharma"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="reg-email">Email Address</label>
              <input
                id="reg-email"
                className="form-input"
                type="email"
                placeholder="you@example.com"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="reg-password">Password</label>
              <input
                id="reg-password"
                className="form-input"
                type="password"
                placeholder="Minimum 6 characters"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="reg-confirm">Confirm Password</label>
              <input
                id="reg-confirm"
                className="form-input"
                type="password"
                placeholder="Re-enter your password"
                value={form.confirmPassword}
                onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
                required
              />
            </div>

            <button type="submit" className="btn btn-primary" disabled={submitting}>
              <UserPlus size={17} />
              {submitting ? 'Creating Account...' : 'Create Account'}
            </button>
          </form>

          <p className="text-sm text-muted" style={{ textAlign: 'center' }}>
            Already have an account?{' '}
            <Link to="/login" style={{ color: 'var(--purple-400)', fontWeight: 600 }}>
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
