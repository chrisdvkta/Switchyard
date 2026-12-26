import {
  hashKey,
  type QueryKey,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import {
  createContext,
  type ReactNode,
  use,
  useCallback,
  useEffect,
  useMemo,
} from "react";
import { api, getAccessToken, setSessionLostHandler } from "@/api/client";
import type { Account } from "@/api/types";
import { keys } from "@/queries/keys";

type Session = {
  /** undefined while the session is being restored, null when signed out. */
  user: Account | null | undefined;
  error: Error | null;
  retry: () => void;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (name: string, email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  /** Forgets the local session, after the account itself is gone. */
  endSession: () => void;
};

const isSession = (queryKey: QueryKey) =>
  hashKey(queryKey) === hashKey(keys.me);

const SessionContext = createContext<Session | null>(null);

async function fetchMe(): Promise<Account | null> {
  if (!(await getAccessToken())) return null;
  return (await api.get<{ user: Account }>("/auth/me")).user;
}

export function SessionProvider({ children }: { children: ReactNode }) {
  const client = useQueryClient();
  const {
    data: user,
    error,
    refetch,
  } = useQuery({
    queryKey: keys.me,
    queryFn: fetchMe,
    staleTime: Number.POSITIVE_INFINITY,
  });

  const endSession = useCallback(() => {
    api.clearSession();
    // The session query itself has to stay: removing it would leave this
    // provider watching a query that no longer gets updates.
    client.setQueryData(keys.me, null);
    client.removeQueries({ predicate: ({ queryKey }) => !isSession(queryKey) });
  }, [client]);

  useEffect(() => {
    setSessionLostHandler(endSession);
  }, [endSession]);

  const session = useMemo<Session>(() => {
    const signIn = async (email: string, password: string) => {
      await api.login(email, password);
      client.setQueryData(keys.me, await fetchMe());
    };
    return {
      user,
      error,
      retry: () => void refetch(),
      signIn,
      signUp: async (name, email, password) => {
        await api.post("/auth/register", { name, email, password });
        await signIn(email, password);
      },
      signOut: async () => {
        await api.logout();
        endSession();
      },
      endSession,
    };
  }, [client, endSession, error, refetch, user]);

  return <SessionContext value={session}>{children}</SessionContext>;
}

export function useSession(): Session {
  const session = use(SessionContext);
  if (!session) throw new Error("useSession needs a SessionProvider");
  return session;
}

/** For pages behind the sign-in check. */
export function useCurrentUser(): Account {
  const { user } = useSession();
  if (!user) throw new Error("useCurrentUser needs a signed-in user");
  return user;
}
