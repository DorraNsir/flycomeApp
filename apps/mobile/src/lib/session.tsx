import type { Account, LoginRequest, LoginResponse, RepairerAccount } from '@flycome/shared';
import * as SecureStore from 'expo-secure-store';
import {
  createContext,
  type ReactNode,
  use,
  useCallback,
  useEffect,
  useMemo,
  useState,
} from 'react';

import * as api from './api';

const STORAGE_KEY = 'session';

type Session = LoginResponse;

interface SessionContextValue {
  /** True until the saved session has been read from the phone. */
  isLoading: boolean;
  account: Account | null;
  /** Authenticated calls. Logs out when the API no longer accepts the session. */
  client: api.ApiClient;
  signIn: (credentials: LoginRequest) => Promise<void>;
  signOut: () => Promise<void>;
}

const SessionContext = createContext<SessionContextValue | null>(null);

async function readSession(): Promise<Session | null> {
  try {
    const saved = await SecureStore.getItemAsync(STORAGE_KEY);
    if (!saved) return null;
    const { token, account } = JSON.parse(saved) as Session;
    // Sessions saved before the roles existed all belong to repairers.
    return { token, account: { ...account, role: account.role ?? 'REPAIRER' } as Account };
  } catch {
    // Unreadable, e.g. after restoring a backup on another phone: log in again.
    return null;
  }
}

export function SessionProvider({ children }: { children: ReactNode }) {
  const [isLoading, setIsLoading] = useState(true);
  const [session, setSession] = useState<Session | null>(null);

  const save = useCallback(async (next: Session | null) => {
    if (next) await SecureStore.setItemAsync(STORAGE_KEY, JSON.stringify(next));
    else await SecureStore.deleteItemAsync(STORAGE_KEY);
    setSession(next);
  }, []);

  useEffect(() => {
    async function restore() {
      const saved = await readSession();
      setSession(saved);
      setIsLoading(false);
      if (!saved) return;
      try {
        await save({ token: saved.token, account: await api.fetchAccount(saved.token) });
      } catch (error) {
        // Without network the user stays logged in. Only the API can end the session.
        if (error instanceof api.ApiError && error.status === 401) await save(null);
      }
    }
    void restore();
  }, [save]);

  const token = session?.token ?? '';
  // Only changes with the token, so screens can use it as a dependency.
  const client = useMemo(() => api.createApiClient(token, () => void save(null)), [token, save]);

  async function signIn(credentials: LoginRequest) {
    await save(await api.login(credentials));
  }

  async function signOut() {
    await save(null);
    // Best effort: the phone has already forgotten the token.
    if (token) await api.logout(token).catch(() => undefined);
  }

  return (
    <SessionContext
      value={{ isLoading, account: session?.account ?? null, client, signIn, signOut }}
    >
      {children}
    </SessionContext>
  );
}

export function useSession(): SessionContextValue {
  const value = use(SessionContext);
  if (!value) throw new Error('useSession must be used inside SessionProvider');
  return value;
}

/** The account in the screens of the repairer. Null for a moment while logging out. */
export function useRepairer(): RepairerAccount | null {
  const { account } = useSession();
  return account?.role === 'REPAIRER' ? account : null;
}
