import { Link } from 'react-router-dom';
import { BrainCircuit } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';

export default function PublicLayout({ children }) {
  const { isAuthenticated } = useAuth();

  return (
    <div>
      <header className="public-nav">
        <div className="container flex-between" style={{ height: '100%' }}>
          <Link to="/" className="flex-row">
            <div className="brand-logo">
              <BrainCircuit size={20} />
            </div>
            <div>
              <div className="brand-name">PDF2Quiz AI</div>
              <div className="brand-sub">Smart Learning Platform</div>
            </div>
          </Link>

          <nav className="flex-row">
            {isAuthenticated ? (
              <Link to="/dashboard" className="btn btn-primary btn-sm">
                Go to Dashboard
              </Link>
            ) : (
              <>
                <Link to="/login" className="btn btn-ghost btn-sm">
                  Login
                </Link>
                <Link to="/register" className="btn btn-primary btn-sm">
                  Get Started Free
                </Link>
              </>
            )}
          </nav>
        </div>
      </header>
      <main>{children}</main>
    </div>
  );
}
