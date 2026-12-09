import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import Loader from './Loader';

export default function ProtectedRoute({ children, allowedRoles }) {
  const { user, loading, isAuthenticated } = useAuth();
  const location = useLocation();

  if (loading) {
    return <Loader label="Verifying your session…" />;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <div className="rounded-2xl border border-rose-500/30 bg-[#1F2937] p-8">
          <h1 className="text-xl font-bold text-[#F8FAFC]">Access Restricted</h1>
          <p className="mt-2 text-sm text-slate-300">
            Your current role (<code className="text-[#22D3EE]">{user.role}</code>) does not have
            permission to open this area.
          </p>
        </div>
      </div>
    );
  }

  return children;
}
