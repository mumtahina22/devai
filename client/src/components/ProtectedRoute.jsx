import { Navigate } from 'react-router-dom';
import { useAuth } from '../AuthContext';

// Wrap any page that needs a logged-in user
export default function ProtectedRoute({ children }) {
  const { user, loading } = useAuth();
  if (loading) return <p className="empty">Loading...</p>;
  if (!user) return <Navigate to="/login" replace />;
  return children;
}
