import { createContext, useContext, useEffect, useState } from 'react';
import * as client from '../api/client';
import type { Session } from '../api/client';

type AuthState = {
  ready: boolean;
  signedIn: boolean;
  demoMode: boolean;
  completeLogin: (s: Session) => Promise<void>;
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
      setSignedIn(await client.hasSession());
      setReady(true);
    })();
  }, []);

  const completeLogin = async (s: Session) => {
    await client.sessionStore.set(s);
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
    <Ctx.Provider value={{ ready, signedIn, demoMode, completeLogin, enterDemo, signOut }}>
      {children}
    </Ctx.Provider>
  );
}

export function useAuth() {
  const v = useContext(Ctx);
  if (!v) throw new Error('useAuth must be used within AuthProvider');
  return v;
}
