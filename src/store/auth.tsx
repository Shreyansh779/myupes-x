import { createContext, useContext, useEffect, useState } from 'react';
import * as client from '../api/client';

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
      setSignedIn(await client.hasSession());
      setReady(true);
    })();
  }, []);

  const signIn = async (userId: string, password: string) => {
    await client.login(userId, password);
    setSignedIn(true);
  };

  const signOut = async () => {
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
