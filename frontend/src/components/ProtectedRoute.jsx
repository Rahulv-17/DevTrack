import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

// Frontend route guard. While the session is being restored we show a
// simple loading message; signed-out visitors are sent to /login.
function ProtectedRoute() {
  const { user, loading } = useAuth();

  if (loading) {
    return <p className="max-w-7xl mx-auto px-4 py-8 text-gray-600">Loading…</p>;
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return <Outlet />;
}

export default ProtectedRoute;
