import { useEffect, useState, useRef } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import type { Audit, Site } from "../types/workspace";
import { read } from "../api/workspace";
import { useSubscriptionQuery } from "../features/billing/hooks/useBilling";
export const busy = (a: Audit) =>
  a.status === "pending" || a.status === "running";
export function useSites() {
  return useQuery({
    queryKey: ["workspace", "sites"],
    queryFn: ({ signal }) => read<Site[]>("/websites", signal),
    staleTime: 15000,
  });
}
export function useActivity(id?: string, websiteId?: string) {
  const client = useQueryClient();
  const [start] = useState(() => Date.now());
  const result = useQuery({
    queryKey: [
      "workspace",
      "audits",
      id ?? "list",
      ...(websiteId ? [websiteId] : []),
    ],
    queryFn: async ({ signal }) =>
      id
        ? [await read<Audit>("/audits/" + id, signal)]
        : read<Audit[]>(
            websiteId
              ? "/audits?websiteId=" + encodeURIComponent(websiteId)
              : "/audits",
            signal,
          ),
    staleTime: 0,
    retry: false,
    gcTime: id ? 0 : 300000,
    refetchInterval: (q) =>
      !q.state.error &&
      q.state.data?.some((a) => busy(a) || a.aiStatus === "pending") &&
      Date.now() - start < 180000
        ? 10000
        : false,
  });
  const active = result.data?.some(busy);
  const previous = useRef<boolean | undefined>(undefined);
  useEffect(() => {
    const finished = previous.current && active === false;
    previous.current = active;
    if (finished) {
      void client.invalidateQueries({
        queryKey: ["workspace", "sites"],
        refetchType: "active",
      });
      if (id)
        void client.invalidateQueries({
          queryKey: ["workspace", "audits", "list"],
        });
    }
  }, [active, id, client]);
  return result;
}
export function useClock() {
  const [now, set] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => set(Date.now()), 10000);
    return () => clearInterval(timer);
  }, []);
  return now;
}
export function useAccess() {
  const sub = useSubscriptionQuery();
  const now = useClock();
  const end = sub.data?.currentPeriodEnd;
  return {
    sub,
    allowed:
      sub.isSuccess &&
      sub.data.plan !== "free" &&
      sub.data.status === "active" &&
      sub.data.limits.aiEnabled &&
      !!end &&
      Date.parse(end) > now,
  };
}
