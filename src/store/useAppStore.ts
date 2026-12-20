import { create } from "zustand";
import { getDataMode, setDataModeStorage } from "../api/tbibApi";
import type { ToastItem, ToastKind } from "../components/Toast";
import type { CurrentDoctorProfileDto, DataMode, Prescription } from "../types";

export type NavTab =
  | "dashboard"
  | "patients"
  | "visits"
  | "procedures"
  | "prescriptions"
  | "payments"
  | "backup"
  | "settings";

interface AppStoreState {
  tab: NavTab;
  months: number;
  activePatientId: string | null;
  activeVisitId: string | undefined;
  sidebarOpen: boolean;
  onboardingCompleted: boolean;
  dataMode: DataMode;
  cloudDoctor: CurrentDoctorProfileDto | null;
  cloudAuthOpen: boolean;

  printRx: Prescription | null;

  toasts: ToastItem[];

  setTab: (tab: NavTab) => void;
  setMonths: (months: number) => void;
  openPatient: (patientId: string, visitId?: string) => void;
  openNewPatientPage: () => void;
  closePatient: () => void;
  toggleSidebar: () => void;
  completeOnboarding: () => void;
  reopenOnboarding: () => void;
  setDataMode: (mode: DataMode) => void;
  setCloudDoctor: (doc: CurrentDoctorProfileDto | null) => void;
  setCloudAuthOpen: (open: boolean) => void;

  setPrintRx: (rx: Prescription | null) => void;
  closeAllModals: () => void;

  notify: (kind: ToastKind, message: string) => void;
  dismissToast: (id: string) => void;
}

const getInitialSidebar = (): boolean => {
  try {
    const saved = localStorage.getItem("tbib_sidebar_open");
    return saved === null ? true : saved === "true";
  } catch {
    return true;
  }
};

const getInitialOnboarding = (): boolean => {
  try {
    return localStorage.getItem("tbib_onboarding_completed") === "true";
  } catch {
    return false;
  }
};

export const useAppStore = create<AppStoreState>((set) => ({
  tab: "dashboard",
  months: 1,
  activePatientId: null,
  activeVisitId: undefined,
  sidebarOpen: getInitialSidebar(),
  onboardingCompleted: getInitialOnboarding(),
  dataMode: getDataMode(),
  cloudDoctor: null,
  cloudAuthOpen: false,

  printRx: null,

  toasts: [],

  setTab: (tab) => set({ tab, activePatientId: null, activeVisitId: undefined }),
  setMonths: (months) => set({ months }),
  openPatient: (patientId, visitId) =>
    set({ activePatientId: patientId, activeVisitId: visitId }),
  openNewPatientPage: () => set({ activePatientId: "new", activeVisitId: undefined }),
  closePatient: () => set({ activePatientId: null, activeVisitId: undefined }),

  toggleSidebar: () =>
    set((state) => {
      const next = !state.sidebarOpen;
      try {
        localStorage.setItem("tbib_sidebar_open", String(next));
      } catch {
        // ignore
      }
      return { sidebarOpen: next };
    }),

  completeOnboarding: () => {
    try {
      localStorage.setItem("tbib_onboarding_completed", "true");
    } catch {
      // ignore
    }
    set({ onboardingCompleted: true });
  },

  reopenOnboarding: () => {
    try {
      localStorage.setItem("tbib_onboarding_completed", "false");
    } catch {
      // ignore
    }
    set({ onboardingCompleted: false });
  },

  setDataMode: (mode) => {
    setDataModeStorage(mode);
    set({ dataMode: mode });
  },

  setCloudDoctor: (cloudDoctor) => set({ cloudDoctor }),
  setCloudAuthOpen: (cloudAuthOpen) => set({ cloudAuthOpen }),

  setPrintRx: (printRx) => set({ printRx }),
  closeAllModals: () =>
    set({
      printRx: null,
    }),

  notify: (kind, message) => {
    const id = crypto.randomUUID();
    set((state) => ({ toasts: [...state.toasts, { id, kind, message }] }));
    setTimeout(() => {
      set((state) => ({ toasts: state.toasts.filter((t) => t.id !== id) }));
    }, 3200);
  },

  dismissToast: (id) =>
    set((state) => ({ toasts: state.toasts.filter((t) => t.id !== id) })),
}));
