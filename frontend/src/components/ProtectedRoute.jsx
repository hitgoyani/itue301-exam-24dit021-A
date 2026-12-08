import { LogOut, ShieldAlert } from 'lucide-react';
import { Navigate } from 'react-router';
import { useAuth } from '../context/AuthContext';

export default function ProtectedRoute({ children, requiredRole }) {
  const { user, token, role, logout } = useAuth();

  if (!token || !user) {
    return <Navigate to="/" replace />;
  }

  if (role !== 'patient' && role !== 'doctor') {
    return (
      <main className="container py-5">
        <div className="ms-card-elevated mx-auto p-4 p-sm-5 text-center" style={{ maxWidth: 480 }}>
          <div
            className="d-inline-flex align-items-center justify-content-center rounded-circle mb-3"
            style={{ width: 48, height: 48, backgroundColor: '#FEF3C7', color: '#92400E' }}
          >
            <ShieldAlert size={24} aria-hidden="true" />
          </div>
          <h1 className="h4 fw-bold mb-2">Unsupported Account Role</h1>
          <p className="ms-text-secondary small mb-4">
            Signed in as <strong>{user.name || user.email}</strong> ({role || 'unknown'}). This
            portal supports patient and doctor accounts only.
          </p>
          <button
            type="button"
            onClick={logout}
            className="btn btn-ms-primary d-inline-flex align-items-center gap-2"
          >
            <LogOut size={16} aria-hidden="true" />
            <span>Sign Out</span>
          </button>
        </div>
      </main>
    );
  }

  if (requiredRole && role !== requiredRole) {
    if (requiredRole === 'doctor') {
      return <Navigate to="/my-appointments" replace />;
    }
    if (role === 'doctor') {
      return <Navigate to="/doctor" replace />;
    }
    return <Navigate to="/book" replace />;
  }

  return children;
}
