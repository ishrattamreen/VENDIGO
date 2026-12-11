import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback, useEffect, useMemo, useState } from "react";
import { getStatus } from "../../lib/errors";
import { queryKeys } from "../../lib/queryKeys";
import { SESSION_EXPIRED_EVENT } from "../../lib/http";
import { tokenStorage } from "../../lib/tokenStorage";
import { getMyVendor } from "../vendors/api";
import { toVendor } from "../vendors/model";
import * as authApi from "./api";
import { AuthContext } from "./authContext";

/**
 * status: loading | unauthenticated | needs_profile | authenticated | error
 *
 * Derived from the server: a valid token plus a vendor profile means signed in; a valid
 * token with no profile (404) means "finish registration". A page refresh mid-registration
 * therefore resumes at the profile step instead of stranding a verified phone number.
 */
export function AuthProvider({ children }) {
  const queryClient = useQueryClient();
  const [hasToken, setHasToken] = useState(() => Boolean(tokenStorage.getAccess()));

  const me = useQuery({
    queryKey: queryKeys.me,
    queryFn: async () => toVendor(await getMyVendor()),
    enabled: hasToken,
    retry: false,
    staleTime: 5 * 60_000,
  });

  useEffect(() => {
    const onExpired = () => {
      setHasToken(false);
      queryClient.clear();
    };
    window.addEventListener(SESSION_EXPIRED_EVENT, onExpired);
    return () => window.removeEventListener(SESSION_EXPIRED_EVENT, onExpired);
  }, [queryClient]);

  const completeSignIn = useCallback(() => {
    setHasToken(true);
    return queryClient.invalidateQueries({ queryKey: queryKeys.me });
  }, [queryClient]);

  const signOut = useCallback(async () => {
    try {
      const refreshToken = tokenStorage.getRefresh();
      if (refreshToken) await authApi.logout(refreshToken);
    } catch {
      // Signing out locally must work even if the server call fails.
    } finally {
      tokenStorage.clear();
      setHasToken(false);
      queryClient.clear();
    }
  }, [queryClient]);

  let status;
  if (!hasToken) status = "unauthenticated";
  else if (me.isPending) status = "loading";
  else if (me.isError) {
    const code = getStatus(me.error);
    status = code === 401 ? "unauthenticated" : code === 404 ? "needs_profile" : "error";
  } else status = "authenticated";

  const value = useMemo(
    () => ({ status, vendor: me.data ?? null, completeSignIn, signOut, retry: me.refetch }),
    [status, me.data, completeSignIn, signOut, me.refetch],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
