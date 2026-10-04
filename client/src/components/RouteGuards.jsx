import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { PageLoader } from "./ui/Feedback";
import { useToast } from "../context/ToastContext";
import { useEffect } from "react";

/**
 * Client-side mirror of the server middleware, used only for a fast redirect.
 * The server still enforces every rule (middleware.js) on each API call.
 */
export function RequireUser() {
  const { user, shop, isAdmin, loading } = useAuth();
  const toast = useToast();
  const loc = useLocation();
  const blocked = !loading && !user;
  useEffect(() => {
    if (blocked) toast.error(shop ? "User access required." : isAdmin ? "You are already logged in as an admin." : "Please login first.");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [blocked]);

  if (loading) return <PageLoader />;
  if (!user) return <Navigate to={shop ? "/medicare/medical-shop/dashboard" : "/medicare/user/login"} replace state={{ from: loc.pathname }} />;
  if (user.status === "suspended" && loc.pathname !== "/medicare/user/suspended")
    return <Navigate to="/medicare/user/suspended" replace />;
  return <Outlet />;
}

export function RequireShop() {
  const { user, shop, loading } = useAuth();
  const toast = useToast();
  const blocked = !loading && !shop;
  useEffect(() => {
    if (blocked) toast.error(user ? "Medical shop access required." : "Please login as a medical shop first.");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [blocked]);

  if (loading) return <PageLoader />;
  if (!shop) return <Navigate to={user ? "/medicare/user/dashboard" : "/medicare/medical-shop/login"} replace />;
  return <Outlet />;
}

export function RequireAdmin() {
  const { user, shop, isAdmin, loading } = useAuth();
  const toast = useToast();
  const blocked = !loading && !isAdmin;
  useEffect(() => {
    if (blocked)
      toast.error(user ? "You are already logged in as a user." : shop ? "You are already logged in as a medical shop." : "Admin access required.");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [blocked]);

  if (loading) return <PageLoader />;
  if (!isAdmin) return <Navigate to={user ? "/medicare/user/dashboard" : shop ? "/medicare/medical-shop/dashboard" : "/medicare/admin/login"} replace />;
  return <Outlet />;
}
