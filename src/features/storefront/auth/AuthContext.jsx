import { createContext, useContext, useMemo } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "../api";

const sessionKey = ["session"];

// The signed-in user, or null for a guest. Failures are retried by the query
// client and count as signed out only if they persist.
const loadSession = () => api("GET", "/users/me");

const AuthContext = createContext({ user: null });
export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }) {
  const queryClient = useQueryClient();
  const session = useQuery({
    queryKey: sessionKey,
    queryFn: loadSession,
    staleTime: Infinity,
  });
  // undefined while the session is being checked, null when signed out.
  const user = session.isPending ? undefined : session.isError ? null : session.data;

  const value = useMemo(() => {
    const setUser = (next) => queryClient.setQueryData(sessionKey, next);
    return {
      user,
      signIn: async (credentials) => setUser(await api("POST", "/users/signin", credentials)),
      signUp: async (credentials) => setUser(await api("POST", "/users/signup", credentials)),
      // A fresh account for this visitor, with no email or password to type.
      signInToDemo: async () => setUser(await api("POST", "/demo/sign-in")),
      signOut: async () => {
        await api("POST", "/users/signout");
        // The next person on this device must never see the previous cart
        // or orders. A demo account is removed altogether on sign-out.
        for (const key of ["cart", "orders", "order", "admin"]) {
          queryClient.removeQueries({ queryKey: [key] });
        }
        setUser(null);
      },
    };
  }, [user, queryClient]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
