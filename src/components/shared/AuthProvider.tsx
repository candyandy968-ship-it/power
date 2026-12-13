import { useEffect } from "react";
import { useQueryClient, type QueryKey } from "@tanstack/react-query";
import { useAuth } from "@/store/auth";

const publicQueryKeys = new Set([
  "products",
  "categories",
  "add_ons",
  "offers",
  "storefront-settings",
]);

function isPublicQuery([scope, projection]: QueryKey) {
  if (typeof scope === "string" && publicQueryKeys.has(scope)) return true;
  return (
    scope === "reviews" &&
    (projection === "approved" || projection === "product")
  );
}

export function AuthProvider() {
  const queryClient = useQueryClient();

  useEffect(() => {
    const unsubscribe = useAuth.subscribe((current, previous) => {
      if (current.userId === previous.userId && current.role === previous.role)
        return;

      const privateQueries = {
        predicate: (query: { queryKey: QueryKey }) =>
          !isPublicQuery(query.queryKey),
      };
      void queryClient.cancelQueries(privateQueries);
      queryClient.removeQueries(privateQueries);
      queryClient.getMutationCache().clear();
    });
    const disposeAuth = useAuth.getState().init();

    return () => {
      disposeAuth();
      unsubscribe();
    };
  }, [queryClient]);

  return null;
}
