import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { authApi } from "../services/medicareApi";

const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

const EMPTY = { isAdmin: false, user: null, shop: null };

export function AuthProvider({ children }) {
  const [auth, setAuth] = useState(EMPTY);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Replaces the EJS res.locals (isUserLoggedIn, userName, shopName, ...)
  const refresh = useCallback(async () => {
    try {
      const data = await authApi.me();
      setAuth({ isAdmin: !!data.isAdmin, user: data.user, shop: data.shop });
      setError(null);
      return data;
    } catch (e) {
      setAuth(EMPTY);
      setError(e);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const value = useMemo(
    () => ({ ...auth, loading, error, refresh, isUser: !!auth.user, isShop: !!auth.shop }),
    [auth, loading, error, refresh]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
