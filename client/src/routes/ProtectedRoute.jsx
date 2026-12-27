import { useEffect, useRef } from "react";
import { Navigate, useLocation } from "react-router-dom";
import useAuthStore from "@/store/useAuthStore";
import { authService } from "@/services/authService";

/**
 * Guards authenticated pages. The persisted session is trusted for the
 * first paint (no full-screen loader flash), then verified once against
 * GET /auth/me: the profile is refreshed and an invalid/expired token
 * triggers the axios 401 handler, which clears storage and redirects.
 */
export default function ProtectedRoute({ children }) {
  const { isAuthenticated, token, updateUser } = useAuthStore();
  const location = useLocation();
  const verifiedFor = useRef(null);

  useEffect(() => {
    if (!token || verifiedFor.current === token) return;
    verifiedFor.current = token;
    let cancelled = false;
    authService
      .getMe()
      .then((res) => {
        if (!cancelled && res.data?.user) {
          updateUser(res.data.user);
        }
      })
      .catch(() => {
        // 401s are handled centrally by the axios interceptor.
        // Network errors leave the persisted session untouched.
      });
    return () => {
      cancelled = true;
    };
  }, [token, updateUser]);

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return children;
}
