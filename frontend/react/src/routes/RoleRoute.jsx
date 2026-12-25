import { Navigate, Outlet, useLocation } from "react-router-dom";

const ROLE_DASHBOARDS = {
  student: "/student",
  instructor: "/instructor",
  admin: "/admin",
};

function normalizeRole(role) {
  if (!role) return "";
  return String(role).trim().toLowerCase();
}

export function getDashboardPathForRole(role) {
  const normalized = normalizeRole(role);
  return ROLE_DASHBOARDS[normalized] || "/";
}

export default function RoleRoute({
  user = null,
  allowedRoles = [],
  unauthorizedTo = null,
  unauthenticatedTo = "/login",
  children = null,
}) {
  const location = useLocation();
  const normalizedUserRole = normalizeRole(user?.role);

  // Send unauthenticated visitors to login while saving where they tried to go
  if (!user || !normalizedUserRole) {
    return (
      <Navigate
        to={unauthenticatedTo}
        state={{ from: location }}
        replace
      />
    );
  }

  // Verify role when allowedRoles is provided
  if (Array.isArray(allowedRoles) && allowedRoles.length > 0) {
    const normalizedAllowed = allowedRoles.map(normalizeRole);
    const hasAccess = normalizedAllowed.includes(normalizedUserRole);

    if (!hasAccess) {
      const targetPath =
        unauthorizedTo || getDashboardPathForRole(normalizedUserRole);
      return <Navigate to={targetPath} replace />;
    }
  }

  return children ?? <Outlet />;
}