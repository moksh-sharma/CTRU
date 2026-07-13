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
import {
  DEMO_USERS,
  EOI_PROFILES,
  INITIAL_GRIEVANCES,
  INITIAL_PROPOSALS,
  INITIAL_QUERIES,
  TRIALS,
} from "./mock-data";
import type {
  EOIProfile,
  Grievance,
  Proposal,
  ProposalStatus,
  Query,
  TrialRecord,
  User,
} from "./types";

const STORAGE_KEY = "ctru-portal-state-v1";

interface PortalState {
  user: User | null;
  proposals: Proposal[];
  queries: Query[];
  eoi: EOIProfile[];
  trials: TrialRecord[];
  grievances: Grievance[];
}

interface PortalContextValue extends PortalState {
  loginAs: (userId: string) => void;
  logout: () => void;
  saveProposal: (p: Proposal) => void;
  updateProposalStatus: (
    id: string,
    status: ProposalStatus,
    by: string,
    note?: string
  ) => void;
  addQuery: (q: Omit<Query, "id" | "createdAt" | "status">) => void;
  respondQuery: (id: string, response: string) => void;
  addEOI: (e: Omit<EOIProfile, "id" | "status">) => void;
  updateEOIStatus: (id: string, status: EOIProfile["status"]) => void;
  addGrievance: (g: Omit<Grievance, "id" | "ref" | "createdAt" | "status">) => void;
  updateGrievance: (id: string, status: Grievance["status"]) => void;
  assignReviewer: (proposalId: string, reviewerId: string) => void;
  submitReview: (
    proposalId: string,
    score: number,
    recommendation: string
  ) => void;
  publishToRegistry: (proposalId: string) => void;
}

const PortalContext = createContext<PortalContextValue | null>(null);

function loadState(): PortalState {
  if (typeof window === "undefined") {
    return {
      user: null,
      proposals: INITIAL_PROPOSALS,
      queries: INITIAL_QUERIES,
      eoi: EOI_PROFILES,
      trials: TRIALS,
      grievances: INITIAL_GRIEVANCES,
    };
  }
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw) as PortalState;
  } catch {
    /* ignore */
  }
  return {
    user: null,
    proposals: INITIAL_PROPOSALS,
    queries: INITIAL_QUERIES,
    eoi: EOI_PROFILES,
    trials: TRIALS,
    grievances: INITIAL_GRIEVANCES,
  };
}

export function PortalProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<PortalState>(() => ({
    user: null,
    proposals: INITIAL_PROPOSALS,
    queries: INITIAL_QUERIES,
    eoi: EOI_PROFILES,
    trials: TRIALS,
    grievances: INITIAL_GRIEVANCES,
  }));
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    setState(loadState());
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }, [state, hydrated]);

  const loginAs = useCallback((userId: string) => {
    const user = DEMO_USERS.find((u) => u.id === userId) ?? null;
    setState((s) => ({ ...s, user }));
  }, []);

  const logout = useCallback(() => {
    setState((s) => ({ ...s, user: null }));
  }, []);

  const saveProposal = useCallback((p: Proposal) => {
    setState((s) => {
      const exists = s.proposals.some((x) => x.id === p.id);
      return {
        ...s,
        proposals: exists
          ? s.proposals.map((x) => (x.id === p.id ? p : x))
          : [p, ...s.proposals],
      };
    });
  }, []);

  const updateProposalStatus = useCallback(
    (id: string, status: ProposalStatus, by: string, note?: string) => {
      setState((s) => ({
        ...s,
        proposals: s.proposals.map((p) =>
          p.id === id
            ? {
                ...p,
                status,
                updatedAt: new Date().toISOString().slice(0, 10),
                history: [
                  ...p.history,
                  { at: new Date().toISOString().slice(0, 10), status, by, note },
                ],
              }
            : p
        ),
      }));
    },
    []
  );

  const addQuery = useCallback(
    (q: Omit<Query, "id" | "createdAt" | "status">) => {
      const id = `q${Date.now()}`;
      setState((s) => ({
        ...s,
        queries: [
          {
            ...q,
            id,
            status: "Pending",
            createdAt: new Date().toISOString().slice(0, 10),
          },
          ...s.queries,
        ],
        proposals: s.proposals.map((p) =>
          p.id === q.proposalId
            ? {
                ...p,
                status: "Query Raised" as ProposalStatus,
                updatedAt: new Date().toISOString().slice(0, 10),
                history: [
                  ...p.history,
                  {
                    at: new Date().toISOString().slice(0, 10),
                    status: "Query Raised",
                    by: q.raisedBy,
                    note: q.question.slice(0, 80),
                  },
                ],
              }
            : p
        ),
      }));
    },
    []
  );

  const respondQuery = useCallback((id: string, response: string) => {
    setState((s) => {
      const query = s.queries.find((q) => q.id === id);
      return {
        ...s,
        queries: s.queries.map((q) =>
          q.id === id ? { ...q, response, status: "Responded" as const } : q
        ),
        proposals: s.proposals.map((p) =>
          query && p.id === query.proposalId
            ? {
                ...p,
                status: "Response Submitted" as ProposalStatus,
                updatedAt: new Date().toISOString().slice(0, 10),
                history: [
                  ...p.history,
                  {
                    at: new Date().toISOString().slice(0, 10),
                    status: "Response Submitted",
                    by: s.user?.name ?? "Applicant",
                  },
                ],
              }
            : p
        ),
      };
    });
  }, []);

  const addEOI = useCallback((e: Omit<EOIProfile, "id" | "status">) => {
    setState((s) => ({
      ...s,
      eoi: [
        { ...e, id: `e${Date.now()}`, status: "Pending" },
        ...s.eoi,
      ],
    }));
  }, []);

  const updateEOIStatus = useCallback(
    (id: string, status: EOIProfile["status"]) => {
      setState((s) => ({
        ...s,
        eoi: s.eoi.map((x) => (x.id === id ? { ...x, status } : x)),
      }));
    },
    []
  );

  const addGrievance = useCallback(
    (g: Omit<Grievance, "id" | "ref" | "createdAt" | "status">) => {
      const n = Date.now().toString().slice(-4);
      setState((s) => ({
        ...s,
        grievances: [
          {
            ...g,
            id: `g${Date.now()}`,
            ref: `GRV-2026-${n}`,
            status: "Open",
            createdAt: new Date().toISOString().slice(0, 10),
          },
          ...s.grievances,
        ],
      }));
    },
    []
  );

  const updateGrievance = useCallback(
    (id: string, status: Grievance["status"]) => {
      setState((s) => ({
        ...s,
        grievances: s.grievances.map((g) =>
          g.id === id ? { ...g, status } : g
        ),
      }));
    },
    []
  );

  const assignReviewer = useCallback((proposalId: string, reviewerId: string) => {
    setState((s) => ({
      ...s,
      proposals: s.proposals.map((p) =>
        p.id === proposalId
          ? {
              ...p,
              reviewerId,
              status: "Under Scientific Review" as ProposalStatus,
              updatedAt: new Date().toISOString().slice(0, 10),
              history: [
                ...p.history,
                {
                  at: new Date().toISOString().slice(0, 10),
                  status: "Under Scientific Review",
                  by: s.user?.name ?? "Admin",
                  note: `Assigned reviewer ${reviewerId}`,
                },
              ],
            }
          : p
      ),
    }));
  }, []);

  const submitReview = useCallback(
    (proposalId: string, score: number, recommendation: string) => {
      setState((s) => ({
        ...s,
        proposals: s.proposals.map((p) =>
          p.id === proposalId
            ? {
                ...p,
                score,
                recommendation,
                status: "Committee Review" as ProposalStatus,
                updatedAt: new Date().toISOString().slice(0, 10),
                history: [
                  ...p.history,
                  {
                    at: new Date().toISOString().slice(0, 10),
                    status: "Committee Review",
                    by: s.user?.name ?? "Reviewer",
                    note: `Score ${score}/100 - ${recommendation}`,
                  },
                ],
              }
            : p
        ),
      }));
    },
    []
  );

  const publishToRegistry = useCallback((proposalId: string) => {
    setState((s) => {
      const p = s.proposals.find((x) => x.id === proposalId);
      if (!p) return s;
      const trial: TrialRecord = {
        id: `MH-CT-${String(s.trials.length + 1).padStart(4, "0")}`,
        ctriNumber: p.ctriNumber || "Pending CTRI",
        title: p.title,
        pi: p.piName,
        sponsor: "CTRU / CHAKRA",
        site: p.institution,
        district: "Mumbai",
        phase: p.studyType.includes("Phase") ? p.studyType : "N/A",
        therapeuticArea: p.thematicArea,
        status: "Ongoing",
        recruitment: "Enrolling",
        startDate: new Date().toISOString().slice(0, 10),
        endDate: "",
        synopsis: p.abstract,
      };
      return {
        ...s,
        trials: [trial, ...s.trials],
        proposals: s.proposals.map((x) =>
          x.id === proposalId
            ? {
                ...x,
                status: "Published" as ProposalStatus,
                history: [
                  ...x.history,
                  {
                    at: new Date().toISOString().slice(0, 10),
                    status: "Published",
                    by: s.user?.name ?? "Admin",
                    note: `Registry ID ${trial.id}`,
                  },
                ],
              }
            : x
        ),
      };
    });
  }, []);

  const value = useMemo(
    () => ({
      ...state,
      loginAs,
      logout,
      saveProposal,
      updateProposalStatus,
      addQuery,
      respondQuery,
      addEOI,
      updateEOIStatus,
      addGrievance,
      updateGrievance,
      assignReviewer,
      submitReview,
      publishToRegistry,
    }),
    [
      state,
      loginAs,
      logout,
      saveProposal,
      updateProposalStatus,
      addQuery,
      respondQuery,
      addEOI,
      updateEOIStatus,
      addGrievance,
      updateGrievance,
      assignReviewer,
      submitReview,
      publishToRegistry,
    ]
  );

  return (
    <PortalContext.Provider value={value}>{children}</PortalContext.Provider>
  );
}

export function usePortal() {
  const ctx = useContext(PortalContext);
  if (!ctx) throw new Error("usePortal must be used within PortalProvider");
  return ctx;
}
