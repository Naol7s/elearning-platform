// import { Navigate, Outlet, useLocation } from "react-router-dom";

// const ROLE_HOME = {
//   student: "/student",
//   instructor: "/instructor",
//   admin: "/admin",
// };

// function normalizeRole(role) {
//   if (!role) return "";
//   return String(role).trim().toLowerCase();
// }

// export default function ProtectedRoute({
//   user = null,
//   allowedRoles = [],
//   redirectTo = "/login",
//   children = null,
// }) {
//   const location = useLocation();
//   const userRole = normalizeRole(user?.role);

//   // Not signed in: send to login and preserve intended destination
//   if (!user || !userRole) {
//     return <Navigate to={redirectTo} state={{ from: location }} replace />;
//   }

//   // Signed in, but role is not allowed for this route group
//   if (Array.isArray(allowedRoles) && allowedRoles.length > 0) {
//     const normalizedAllowed = allowedRoles.map(normalizeRole);
//     if (!normalizedAllowed.includes(userRole)) {
//       const fallbackPath = ROLE_HOME[userRole] || "/";
//       return <Navigate to={fallbackPath} replace />;
//     }
//   }

//   return children ?? <Outlet />;
// }