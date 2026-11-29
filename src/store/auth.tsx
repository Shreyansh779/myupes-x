import { createContext, useContext, useEffect, useState } from 'react';
import * as client from '../api/client';
import { clearAll, hydrate } from '../api/cache';
import { onSessionExpired } from '../api/diag';
import { clearLms } from '../api/lms';
import { clearCache } from '../api/services';

type AuthState = {
  ready: boolean;
  signedIn: boolean;
  signIn: (userId: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
};

const Ctx = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [signedIn, setSignedIn] = useState(false);

  useEffect(() => {
    (async () => {
      await hydrate();
      const has = await client.hasSession();
      setSignedIn(has);
      setReady(true);
      // Validate in the background; if the token is dead, drop to the login screen.
      if (has) {
        const ok = await client.validateSession();
        if (!ok) setSignedIn(false);
      }
    })();
    // Any API call that hits an unrecoverable 401 sends us back to login.
    return onSessionExpired(() => setSignedIn(false));
  }, []);

  const signIn = async (userId: string, password: string) => {
    clearCache();
    await client.login(userId, password);
    setSignedIn(true);
  };

  const signOut = async () => {
    clearCache();
    await clearLms();
    await clearAll();
    await client.logout();
    setSignedIn(false);
  };

  return <Ctx.Provider value={{ ready, signedIn, signIn, signOut }}>{children}</Ctx.Provider>;
}

export function useAuth() {
  const v = useContext(Ctx);
  if (!v) throw new Error('useAuth must be used within AuthProvider');
  return v;
}
