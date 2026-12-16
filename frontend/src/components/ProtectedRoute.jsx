import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

// Frontend route guard. While the session is being restored we show a
// sleek obsidian loading card; signed-out visitors are sent to /login.
function ProtectedRoute() {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="mx-auto max-w-md px-4 py-16 text-center">
        <div className="bento-card inline-flex items-center gap-3 px-6 py-4">
          <span className="h-2.5 w-2.5 animate-ping rounded-full bg-teal-400" />
          <span className="font-mono text-sm text-slate-300">Restoring session…</span>
        </div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return <Outlet />;
}

export default ProtectedRoute;
