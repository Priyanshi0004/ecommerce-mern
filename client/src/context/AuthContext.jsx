import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { meApi, loginApi, logoutApi, registerApi } from '../api/auth.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  // Starts true: on a hard refresh we do not yet know whether the cookie is
  // valid. Rendering routes before this resolves is what bounces logged-in
  // users to /login on every refresh.
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const controller = new AbortController();
    // The JWT lives in an httpOnly cookie, so JS cannot read it. The only way to
    // learn who we are on page load is to ask the server.
    //
    // StrictMode double-invokes this in dev, so the first run is aborted. Guard
    // on `aborted` so the discarded run never writes state. (The double fetch is
    // expected and does not happen in a production build — don't "fix" it.)
    meApi({ signal: controller.signal })
      .then((data) => setUser(data.user))
      .catch(() => {
        if (!controller.signal.aborted) setUser(null); // a 401 means "not logged in"
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, []);

  const login = useCallback(async (email, password) => {
    const { user } = await loginApi(email, password);
    setUser(user);
    return user;
  }, []);

  const register = useCallback(async (name, email, password) => {
    const { user } = await registerApi(name, email, password);
    setUser(user);
    return user;
  }, []);

  const logout = useCallback(async () => {
    await logoutApi();
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}
