import { useState } from 'react';
import { Link } from 'react-router-dom';
import { KeyRound, ArrowLeft } from 'lucide-react';
import { authService } from '../services/authService';
import PublicLayout from '../layouts/PublicLayout';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const data = await authService.forgotPassword(email);
      setResult(data);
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
              <KeyRound size={18} />
            </div>
            <div>
              <h2>Reset Password</h2>
              <p className="text-muted text-sm">Enter your account email to generate a reset link.</p>
            </div>
          </div>

          {error && (
            <div className="badge badge-danger" style={{ borderRadius: 8, padding: '10px 12px' }}>
              {error}
            </div>
          )}

          {result ? (
            <div className="stack-md">
              <div className="badge badge-success" style={{ borderRadius: 8, padding: '10px 12px' }}>
                {result.message}
              </div>
              {result.resetPath && (
                <Link to={result.resetPath} className="btn btn-primary">
                  Open Password Reset Page
                </Link>
              )}
            </div>
          ) : (
            <form className="stack-md" onSubmit={handleSubmit}>
              <div className="form-group">
                <label className="form-label" htmlFor="fp-email">Email Address</label>
                <input
                  id="fp-email"
                  className="form-input"
                  type="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>
              <button type="submit" className="btn btn-primary" disabled={loading}>
                {loading ? 'Sending...' : 'Request Reset Link'}
              </button>
            </form>
          )}

          <Link to="/login" className="flex-row text-sm text-muted">
            <ArrowLeft size={15} /> Back to login
          </Link>
        </div>
      </div>
    </PublicLayout>
  );
}
