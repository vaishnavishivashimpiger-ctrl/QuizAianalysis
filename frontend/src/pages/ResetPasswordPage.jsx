import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ShieldCheck } from 'lucide-react';
import { authService } from '../services/authService';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';
import PublicLayout from '../layouts/PublicLayout';

export default function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const [token, setToken] = useState(searchParams.get('token') || '');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const { setSession } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (password.length < 6) {
      return setError('Password must be at least 6 characters.');
    }
    if (password !== confirmPassword) {
      return setError('Passwords do not match.');
    }

    setLoading(true);
    try {
      const data = await authService.resetPassword({ token, password, confirmPassword });
      setSession(data.token, data.user);
      toast.success('Password reset complete.');
      navigate('/dashboard');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <PublicLayout>
      <div className="auth-form-panel" style={{ minHeight: 'calc(100vh - 74px)' }}>
        <div className="auth-card stack-md">
          <div className="flex-row">
            <div className="stat-icon">
              <ShieldCheck size={18} />
            </div>
            <div>
              <h2>Set New Password</h2>
              <p className="text-muted text-sm">Enter your reset token and choose a new password.</p>
            </div>
          </div>

          {error && (
            <div className="badge badge-danger" style={{ borderRadius: 8, padding: '10px 12px' }}>
              {error}
            </div>
          )}

          <form className="stack-md" onSubmit={handleSubmit}>
            <div className="form-group">
              <label className="form-label" htmlFor="rp-token">Reset Token</label>
              <input
                id="rp-token"
                className="form-input"
                type="text"
                value={token}
                onChange={(e) => setToken(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="rp-pass">New Password</label>
              <input
                id="rp-pass"
                className="form-input"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="rp-confirm">Confirm New Password</label>
              <input
                id="rp-confirm"
                className="form-input"
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
              />
            </div>

            <button type="submit" className="btn btn-primary" disabled={loading}>
              {loading ? 'Updating Password...' : 'Reset Password'}
            </button>
          </form>

          <Link to="/login" className="text-sm text-muted" style={{ textAlign: 'center' }}>
            Back to Sign In
          </Link>
        </div>
      </div>
    </PublicLayout>
  );
}
