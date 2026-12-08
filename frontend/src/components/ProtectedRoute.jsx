import { Navigate } from 'react-router';
import { useAuth } from '../context/AuthContext';

export default function ProtectedRoute({ children, requiredRole }) {
  const { user, token, role } = useAuth();

  if (!token || !user) {
    return <Navigate to="/" replace />;
  }

  if (requiredRole && role !== requiredRole) {
    if (requiredRole === 'doctor') {
      return <Navigate to="/my-appointments" replace />;
    }
    if (role === 'doctor') {
      return <Navigate to="/doctor" replace />;
    }
    return <Navigate to="/" replace />;
  }

  return children;
}
