import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import * as client from '../api/client';

type AuthState = {
  ready: boolean;
  signedIn: boolean;
  demoMode: boolean;
  signIn: (userId: string, password: string) => Promise<void>;
  enterDemo: () => void;
  signOut: () => Promise<void>;
};

const Ctx = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [signedIn, setSignedIn] = useState(false);
  const [demoMode, setDemoMode] = useState(false);

  useEffect(() => {
    (async () => {
      const { access } = await client.tokenStore.get();
      setSignedIn(!!access);
      setReady(true);
    })();
  }, []);

  const signIn = async (userId: string, password: string) => {
    await client.login(userId, password);
    setDemoMode(false);
    setSignedIn(true);
  };

  const enterDemo = () => {
    setDemoMode(true);
    setSignedIn(true);
  };

  const signOut = async () => {
    await client.logout();
    setSignedIn(false);
    setDemoMode(false);
  };

  return (
    <Ctx.Provider value={{ ready, signedIn, demoMode, signIn, enterDemo, signOut }}>
      {children}
    </Ctx.Provider>
  );
}

export function useAuth() {
  const v = useContext(Ctx);
  if (!v) throw new Error('useAuth must be used within AuthProvider');
  return v;
}
