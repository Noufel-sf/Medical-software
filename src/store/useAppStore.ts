import { create } from "zustand";
import type { ToastItem, ToastKind } from "../components/Toast";
import type { Patient, Prescription } from "../types";

export type NavTab =
  | "dashboard"
  | "patients"
  | "visits"
  | "procedures"
  | "prescriptions"
  | "backup"
  | "settings";

interface AppStoreState {
  tab: NavTab;
  months: number;
  activePatientId: string | null;
  activeVisitId: string | undefined;
  sidebarOpen: boolean;
  onboardingCompleted: boolean;

  patientModalOpen: boolean;
  editingPatient: Patient | null;
  printRx: Prescription | null;
  quickVisitOpen: boolean;

  toasts: ToastItem[];

  setTab: (tab: NavTab) => void;
  setMonths: (months: number) => void;
  openPatient: (patientId: string, visitId?: string) => void;
  closePatient: () => void;
  toggleSidebar: () => void;
  completeOnboarding: () => void;
  reopenOnboarding: () => void;

  openNewPatientModal: () => void;
  openEditPatientModal: (patient: Patient) => void;
  closePatientModal: () => void;
  setPrintRx: (rx: Prescription | null) => void;
  setQuickVisitOpen: (open: boolean) => void;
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

  patientModalOpen: false,
  editingPatient: null,
  printRx: null,
  quickVisitOpen: false,

  toasts: [],

  setTab: (tab) => set({ tab, activePatientId: null, activeVisitId: undefined }),
  setMonths: (months) => set({ months }),
  openPatient: (patientId, visitId) =>
    set({ activePatientId: patientId, activeVisitId: visitId }),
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

  openNewPatientModal: () => set({ editingPatient: null, patientModalOpen: true }),
  openEditPatientModal: (patient) =>
    set({ editingPatient: patient, patientModalOpen: true }),
  closePatientModal: () => set({ patientModalOpen: false, editingPatient: null }),
  setPrintRx: (printRx) => set({ printRx }),
  setQuickVisitOpen: (quickVisitOpen) => set({ quickVisitOpen }),
  closeAllModals: () =>
    set({
      patientModalOpen: false,
      editingPatient: null,
      printRx: null,
      quickVisitOpen: false,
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
