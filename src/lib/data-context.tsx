"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { useSession } from "next-auth/react";

async function api<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, init);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error((data as { error?: string }).error || `Request failed (${res.status})`);
  return data as T;
}

interface DataContextValue {
  loading: boolean;
  refresh: () => Promise<void>;
  calls: unknown[];
  announcements: unknown[];
  resources: unknown[];
  events: unknown[];
  proposals: unknown[];
  queries: unknown[];
  eoi: unknown[];
  trials: unknown[];
  grievances: unknown[];
  notifications: unknown[];
  auditLogs: unknown[];
  users: unknown[];
}

const DataContext = createContext<DataContextValue | null>(null);

export function DataProvider({ children }: { children: ReactNode }) {
  const { data: session, status } = useSession();
  const [loading, setLoading] = useState(true);
  const [calls, setCalls] = useState<unknown[]>([]);
  const [announcements, setAnnouncements] = useState<unknown[]>([]);
  const [resources, setResources] = useState<unknown[]>([]);
  const [events, setEvents] = useState<unknown[]>([]);
  const [proposals, setProposals] = useState<unknown[]>([]);
  const [queries, setQueries] = useState<unknown[]>([]);
  const [eoi, setEoi] = useState<unknown[]>([]);
  const [trials, setTrials] = useState<unknown[]>([]);
  const [grievances, setGrievances] = useState<unknown[]>([]);
  const [notifications, setNotifications] = useState<unknown[]>([]);
  const [auditLogs, setAuditLogs] = useState<unknown[]>([]);
  const [users, setUsers] = useState<unknown[]>([]);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const [cms, callRes, eoiRes] = await Promise.all([
        api<{ announcements: unknown[]; resources: unknown[]; events: unknown[] }>(
          "/api/cms"
        ),
        api<{ calls: unknown[] }>("/api/calls"),
        api<{ profiles: unknown[] }>("/api/eoi"),
      ]);
      setAnnouncements(cms.announcements);
      setResources(cms.resources);
      setEvents(cms.events);
      setCalls(callRes.calls);
      setEoi(eoiRes.profiles);

      if (status === "authenticated" && session?.user) {
        const [propRes, queryRes, grievRes, notifRes] = await Promise.all([
          api<{ proposals: unknown[] }>("/api/proposals"),
          api<{ queries: unknown[] }>("/api/queries"),
          api<{ grievances: unknown[] }>("/api/grievances"),
          api<{ notifications: unknown[] }>("/api/notifications"),
        ]);
        setProposals(propRes.proposals);
        setQueries(queryRes.queries);
        setGrievances(grievRes.grievances);
        setNotifications(notifRes.notifications);

        if (session.user.role === "ADMIN") {
          const [reg, audit, userRes, eoiAll] = await Promise.all([
            api<{ trials: unknown[] }>("/api/registry"),
            api<{ logs: unknown[] }>("/api/audit"),
            api<{ users: unknown[] }>("/api/users"),
            api<{ profiles: unknown[] }>("/api/eoi?all=1"),
          ]);
          setTrials(reg.trials);
          setAuditLogs(audit.logs);
          setUsers(userRes.users);
          setEoi(eoiAll.profiles);
        }
      } else {
        setProposals([]);
        setQueries([]);
        setGrievances([]);
        setNotifications([]);
        setTrials([]);
        setAuditLogs([]);
        setUsers([]);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [session, status]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const value = useMemo(
    () => ({
      loading,
      refresh,
      calls,
      announcements,
      resources,
      events,
      proposals,
      queries,
      eoi,
      trials,
      grievances,
      notifications,
      auditLogs,
      users,
    }),
    [
      loading,
      refresh,
      calls,
      announcements,
      resources,
      events,
      proposals,
      queries,
      eoi,
      trials,
      grievances,
      notifications,
      auditLogs,
      users,
    ]
  );

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
}

export function useData() {
  const ctx = useContext(DataContext);
  if (!ctx) throw new Error("useData must be used within DataProvider");
  return ctx;
}

export { api };
