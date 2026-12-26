import React, { useEffect, useRef, useState } from "react";
import {
  CalendarDays,
  ChevronRight,
  Cloud,
  CloudOff,
  DollarSign,
  Globe,
  HardDriveDownload,
  LayoutDashboard,
  PanelLeft,
  Pill,
  Plus,
  Search,
  Settings,
  Stethoscope,
  Users,
} from "lucide-react";
import { cloudApi } from "./api/cloudApi";
import { BackupSettingsView } from "./components/BackupSettingsView";
import { CloudAuthModal } from "./components/CloudAuthModal";
import { ConfirmModal } from "./components/ConfirmModal";
import { DashboardView, getInitials } from "./components/DashboardView";
import { PatientsPage } from "./components/pages/PatientsPage";
import { PrescriptionsPage } from "./components/pages/PrescriptionsPage";
import { ProceduresPage } from "./components/pages/ProceduresPage";
import { VisitsPage } from "./components/pages/VisitsPage";
import { PatientProfileView } from "./components/PatientProfileView";
import { PaymentsView } from "./components/PaymentsView";
import { PrescriptionPrintModal } from "./components/PrescriptionPrintModal";
import { SettingsView } from "./components/SettingsView";
import { TbibLogo } from "./components/TbibLogo";
import { ToastContainer } from "./components/Toast";
import { WelcomeWizard } from "./components/WelcomeWizard";
import {
  useDashboardStats,
  useDeletePatient,
  useDeletePayment,
  useDeletePrescription,
  useDeleteProcedure,
  useDeleteVisit,
  useDoctorProfile,
  usePatients,
  usePayments,
  usePrescriptions,
  useProcedures,
  useUpdateDoctorProfile,
  useVisits,
} from "./hooks/useTbibQueries";
import { translations } from "./i18n";
import { useAppStore, type NavTab } from "./store/useAppStore";
import type { DoctorProfile, Language } from "./types";

const EMPTY_PROFILE: DoctorProfile = {
  id: 1,
  doctorName: "",
  specialty: "",
  clinicName: "",
  phone: "",
  address: "",
  headerNote: "",
  logoBase64: null,
  language: "fr",
  autoBackupEnabled: true,
  autoBackupPath: "",
  autoBackupKeepCount: 7,
  cloudBackupEnabled: true,
  cloudEndpoint: "",
  updatedAt: "",
};

export function App() {
  // Zustand client state
  const {
    tab,
    months,
    activePatientId,
    activeVisitId,
    sidebarOpen,
    onboardingCompleted,
    dataMode,
    cloudDoctor,
    printRx,
    toasts,
    setTab,
    setMonths,
    openPatient,
    openNewPatientPage,
    closePatient,
    toggleSidebar,
    setCloudDoctor,
    setCloudAuthOpen,
    setPrintRx,
    closeAllModals,
    notify,
    dismissToast,
  } = useAppStore();

  // Ephemeral input states
  const [searchQuery, setSearchQuery] = useState("");
  const [searchFocused, setSearchFocused] = useState(false);
  const [langMenuOpen, setLangMenuOpen] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState<
    | { kind: "patient"; id: string; label: string }
    | { kind: "visit"; id: string; label: string }
    | { kind: "procedure"; id: string; label: string }
    | { kind: "prescription"; id: string; label: string }
    | { kind: "payment"; id: string; label: string }
    | null
  >(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  // TanStack React Query server state
  const { data: profile } = useDoctorProfile();
  const { data: stats } = useDashboardStats(months);
  const { data: patients = [] } = usePatients();
  const { data: searchResults = [] } = usePatients(searchQuery.trim() || undefined);
  const { data: visits = [] } = useVisits();
  const { data: procedures = [] } = useProcedures();
  const { data: prescriptions = [] } = usePrescriptions();
  const { data: payments = [] } = usePayments();

  useEffect(() => {
    if (dataMode === "cloud" && !cloudDoctor) {
      cloudApi
        .getMe()
        .then((me) => setCloudDoctor(me))
        .catch(() => {
          setCloudAuthOpen(true);
        });
    }
  }, [dataMode, cloudDoctor, setCloudDoctor, setCloudAuthOpen]);

  const deletePatient = useDeletePatient();
  const deleteVisit = useDeleteVisit();
  const deleteProcedure = useDeleteProcedure();
  const deletePrescription = useDeletePrescription();
  const deletePayment = useDeletePayment();
  const updateProfile = useUpdateDoctorProfile();

  const effectiveProfile = profile ?? EMPTY_PROFILE;
  const lang: Language = effectiveProfile.language ?? "fr";
  const t = translations[lang] ?? translations.fr;
  const isRtl = lang === "ar";

  useEffect(() => {
    document.documentElement.dir = isRtl ? "rtl" : "ltr";
    document.documentElement.lang = lang;
  }, [isRtl, lang]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        searchInputRef.current?.focus();
      } else if (e.key === "Escape") {
        closeAllModals();
        setSearchFocused(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [closeAllModals]);

  const handleOpenPatient = (patientId: string, visitId?: string) => {
    openPatient(patientId, visitId);
    setSearchQuery("");
    setSearchFocused(false);
  };

  const handleQuickLang = async (nextLang: Language) => {
    setLangMenuOpen(false);
    await updateProfile.mutateAsync({ ...effectiveProfile, language: nextLang });
    notify("info", `Langue: ${nextLang.toUpperCase()}`);
  };

  const navItems: { id: NavTab; label: string; icon: React.ElementType }[] = [
    { id: "dashboard", label: t.dashboard, icon: LayoutDashboard },
    { id: "patients", label: t.patients, icon: Users },
    { id: "visits", label: t.visits, icon: CalendarDays },
    { id: "procedures", label: t.procedures, icon: Stethoscope },
    { id: "prescriptions", label: t.prescriptions, icon: Pill },
    { id: "payments", label: t.payments, icon: DollarSign },
    { id: "backup", label: t.backup, icon: HardDriveDownload },
    { id: "settings", label: t.settings, icon: Settings },
  ];

  const currentTitle =
    activePatientId === "new"
      ? t.addPatient
      : activePatientId
      ? patients.find((p) => p.id === activePatientId)?.fullName ?? t.patients
      : navItems.find((n) => n.id === tab)?.label ?? t.dashboard;

  const confirmDeleteModal = (
    <ConfirmModal
      open={confirmDelete !== null}
      title={
        confirmDelete?.kind === "patient"
          ? "Supprimer le dossier patient"
          : confirmDelete?.kind === "visit"
          ? "Supprimer la visite"
          : confirmDelete?.kind === "procedure"
          ? "Supprimer l'acte"
          : confirmDelete?.kind === "payment"
          ? "Supprimer le paiement"
          : "Supprimer l'ordonnance"
      }
      message={`Êtes-vous sûr de vouloir supprimer « ${confirmDelete?.label ?? ""} » ? Cette action est irréversible.`}
      confirmLabel="Supprimer"
      cancelLabel={t.cancel}
      variant="danger"
      onConfirm={async () => {
        if (!confirmDelete) return;
        if (confirmDelete.kind === "patient") {
          await deletePatient.mutateAsync(confirmDelete.id);
        } else if (confirmDelete.kind === "visit") {
          await deleteVisit.mutateAsync(confirmDelete.id);
        } else if (confirmDelete.kind === "procedure") {
          await deleteProcedure.mutateAsync(confirmDelete.id);
        } else if (confirmDelete.kind === "prescription") {
          await deletePrescription.mutateAsync(confirmDelete.id);
        } else if (confirmDelete.kind === "payment") {
          await deletePayment.mutateAsync(confirmDelete.id);
        }
        notify("info", `« ${confirmDelete.label} » supprimé.`);
        setConfirmDelete(null);
      }}
      onCancel={() => setConfirmDelete(null)}
    />
  );

  if (!onboardingCompleted && profile) {
    return (
      <>
        <WelcomeWizard profile={profile} />
        {confirmDeleteModal}
        <ToastContainer toasts={toasts} onDismiss={dismissToast} />
      </>
    );
  }

  return (
    <div className="min-h-screen flex bg-slate-50 text-slate-900">
      {/* DentDz-style Sharp Collapsible Sidebar */}
      <aside
        aria-hidden={!sidebarOpen}
        style={{ width: sidebarOpen ? "15rem" : 0 }}
        className={`no-print sticky top-0 h-screen shrink-0 min-w-0 bg-white border-slate-200 overflow-hidden transition-[width,opacity] duration-300 ease-in-out ${
          sidebarOpen ? "border-e opacity-100" : "border-e-0 opacity-0 pointer-events-none"
        }`}
      >
        <div className="w-60 h-full flex flex-col justify-between">
          <div className="flex flex-col min-h-0 flex-1">
            <div className="h-14 px-4 border-b border-slate-200 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2.5 min-w-0">
                <TbibLogo size="sm" />
                <span className="text-base font-extrabold tracking-tight text-slate-900 truncate">
                  {t.appTitle}
                </span>
              </div>
              <button
                type="button"
                onClick={toggleSidebar}
                title="Fermer le menu"
                className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition cursor-pointer shrink-0"
              >
                <PanelLeft className="w-4 h-4" />
              </button>
            </div>

            <nav className="py-3 space-y-0.5 flex-1 overflow-y-auto">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = !activePatientId && tab === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => setTab(item.id)}
                    className={`w-full flex items-center gap-3 px-4 py-2.5 text-sm font-semibold transition cursor-pointer border-s-2 ${
                      active
                        ? "bg-primary-soft text-primary border-primary"
                        : "text-slate-600 border-transparent hover:bg-slate-50 hover:text-slate-900"
                    }`}
                  >
                    <Icon className={`w-4 h-4 ${active ? "text-primary" : "text-slate-400"}`} />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </nav>
          </div>

          <div className="p-3 border-t border-slate-200 space-y-2">
            <button
              type="button"
              onClick={() => setCloudAuthOpen(true)}
              className={`w-full flex items-center justify-between px-2.5 py-1.5 border text-[11px] font-semibold transition cursor-pointer ${
                dataMode === "cloud"
                  ? "border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                  : "border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100"
              }`}
            >
              <span className="flex items-center gap-1.5 truncate">
                {dataMode === "cloud" ? (
                  <Cloud className="w-3.5 h-3.5 shrink-0" />
                ) : (
                  <CloudOff className="w-3.5 h-3.5 shrink-0" />
                )}
                {dataMode === "cloud"
                  ? cloudDoctor?.email || "Cloud Connecté"
                  : "Mode Local (Hors-ligne)"}
              </span>
              <span className="text-[10px] underline shrink-0">
                {dataMode === "cloud" ? "Gérer" : "Cloud"}
              </span>
            </button>
            {profile && (
              <button
                type="button"
                onClick={() => setTab("settings")}
                className="w-full flex items-center gap-2.5 p-2 border border-border bg-canvas hover:bg-primary-soft hover:border-primary-border transition cursor-pointer text-start"
              >
                <span className="w-8 h-8 rounded-full bg-primary text-primary-foreground text-xs font-bold flex items-center justify-center shrink-0">
                  {getInitials(profile.doctorName)}
                </span>
                <div className="min-w-0 leading-tight">
                  <p className="text-xs font-bold text-slate-900 truncate">{profile.doctorName}</p>
                  <p className="text-[10px] text-slate-500 truncate">{profile.specialty}</p>
                </div>
              </button>
            )}
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* DentDz-style Top Header Bar */}
        <header className="no-print sticky top-0 z-30 h-14 bg-white border-b border-slate-200 px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-4 min-w-0 flex-1">
            <button
              type="button"
              onClick={toggleSidebar}
              title={sidebarOpen ? "Fermer le menu" : "Ouvrir le menu"}
              className={`border border-slate-200 bg-slate-50 text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-all duration-300 cursor-pointer shrink-0 overflow-hidden ${
                sidebarOpen
                  ? "w-0 p-0 border-0 opacity-0 pointer-events-none -me-4"
                  : "w-8 h-8 flex items-center justify-center opacity-100"
              }`}
            >
              <PanelLeft className="w-4 h-4" />
            </button>
            <h2 className="text-base font-bold text-slate-900 shrink-0">{currentTitle}</h2>

            <div className="relative flex-1 max-w-sm">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute start-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                ref={searchInputRef}
                type="text"
                value={searchQuery}
                onFocus={() => setSearchFocused(true)}
                onBlur={() => setTimeout(() => setSearchFocused(false), 180)}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t.searchPlaceholder}
                className="w-full ps-9 pe-14 py-1.5 border border-slate-200 bg-slate-50 text-xs focus:bg-white focus:outline-none focus:border-primary transition-colors"
              />
              <span className="hidden sm:inline-flex items-center px-1.5 py-0.5 text-[10px] font-bold text-slate-400 bg-white border border-slate-200 absolute end-2 top-1/2 -translate-y-1/2 pointer-events-none">
                Ctrl K
              </span>
              {searchFocused && searchQuery.trim() !== "" && (
                <div className="absolute mt-1 w-full bg-white border border-slate-200 shadow-lg overflow-hidden z-40">
                  {searchResults.length === 0 ? (
                    <div className="px-3.5 py-2.5 text-xs text-slate-500">Aucun patient trouvé</div>
                  ) : (
                    searchResults.slice(0, 8).map((p) => (
                      <button
                        key={p.id}
                        onMouseDown={() => handleOpenPatient(p.id)}
                        className="w-full text-start px-3.5 py-2 hover:bg-primary-soft flex items-center justify-between text-xs border-b border-slate-100 last:border-none cursor-pointer"
                      >
                        <div>
                          <p className="font-bold text-slate-900">{p.fullName}</p>
                          <p className="text-[11px] text-slate-500">{p.phone || "—"}</p>
                        </div>
                        <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
                      </button>
                    ))
                  )}
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              onClick={openNewPatientPage}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-primary text-white text-xs font-semibold hover:bg-primary-hover transition cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              {t.addPatient}
            </button>

            {/* Compact Single Globe Dropdown */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setLangMenuOpen((v) => !v)}
                onBlur={() => setTimeout(() => setLangMenuOpen(false), 150)}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 border border-border bg-surface text-xs font-bold text-slate-700 hover:bg-surface-subtle transition cursor-pointer uppercase"
              >
                <Globe className="w-3.5 h-3.5 text-slate-500" />
                {lang}
              </button>
              {langMenuOpen && (
                <div className="absolute end-0 mt-1 w-28 bg-surface border border-border shadow-lg z-40">
                  {(
                    [
                      { code: "fr", label: "Français" },
                      { code: "ar", label: "العربية" },
                      { code: "en", label: "English" },
                    ] as { code: Language; label: string }[]
                  ).map((opt) => (
                    <button
                      key={opt.code}
                      type="button"
                      onMouseDown={() => handleQuickLang(opt.code)}
                      className={`w-full text-start px-3 py-2 text-xs font-semibold border-b border-slate-100 last:border-none cursor-pointer ${
                        lang === opt.code
                          ? "bg-primary-soft text-primary"
                          : "text-slate-700 hover:bg-slate-50"
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Body */}
        <main key={activePatientId ?? tab} className="animate-view-in flex-1 p-6 max-w-7xl 2xl:max-w-[1680px] w-full mx-auto">
          {dataMode === "cloud" && !cloudDoctor && (
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900">
              <div>
                <span className="font-bold">Connexion Cloud requise :</span>{" "}
                Connectez-vous à votre compte médecin pour charger et enregistrer les données réelles du serveur.
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setCloudAuthOpen(true)}
                  className="bg-primary px-3 py-1.5 text-xs font-semibold text-white hover:bg-primary-hover cursor-pointer"
                >
                  Se connecter au Cloud
                </button>
              </div>
            </div>
          )}
          {activePatientId ? (
            <PatientProfileView
              patientId={activePatientId}
              initialVisitId={activeVisitId}
              profile={effectiveProfile}
              t={t}
              onBack={closePatient}
            />
          ) : tab === "dashboard" ? (
            <DashboardView
              stats={stats ?? null}
              payments={payments}
              months={months}
              onChangeMonths={setMonths}
              onOpenPatient={handleOpenPatient}
              onOpenPayments={() => setTab("payments")}
              t={t}
            />
          ) : tab === "patients" ? (
            <PatientsPage
              patients={patients}
              t={t}
              onOpenPatient={handleOpenPatient}
              onEditPatient={(id) => openPatient(id)}
              onDeletePatient={(p) =>
                setConfirmDelete({ kind: "patient", id: p.id, label: p.fullName })
              }
            />
          ) : tab === "visits" ? (
            <VisitsPage
              visits={visits}
              t={t}
              onOpenVisit={handleOpenPatient}
              onDeleteVisit={(v) =>
                setConfirmDelete({
                  kind: "visit",
                  id: v.id,
                  label: `${v.patientName ?? "Patient"} (${v.visitDate})`,
                })
              }
            />
          ) : tab === "procedures" ? (
            <ProceduresPage
              procedures={procedures}
              t={t}
              onOpenVisit={handleOpenPatient}
              onDeleteProcedure={(pr) =>
                setConfirmDelete({
                  kind: "procedure",
                  id: pr.id,
                  label: pr.procedureTypeName,
                })
              }
            />
          ) : tab === "prescriptions" ? (
            <PrescriptionsPage
              prescriptions={prescriptions}
              t={t}
              onOpenVisit={handleOpenPatient}
              onPrintRx={setPrintRx}
              onDeleteRx={(rx) =>
                setConfirmDelete({
                  kind: "prescription",
                  id: rx.id,
                  label: rx.title,
                })
              }
            />
          ) : tab === "payments" ? (
            <PaymentsView
              payments={payments}
              t={t}
              onDeletePayment={(pay) =>
                setConfirmDelete({
                  kind: "payment",
                  id: pay.id,
                  label: `${pay.title} (${pay.amountDa} DA)`,
                })
              }
            />
          ) : tab === "backup" ? (
            <BackupSettingsView profile={effectiveProfile} t={t} />
          ) : tab === "settings" ? (
            <SettingsView profile={effectiveProfile} t={t} />
          ) : null}
        </main>
      </div>

      {printRx && (
        <PrescriptionPrintModal
          prescription={printRx}
          patient={patients.find((p) => p.id === printRx.patientId)}
          profile={effectiveProfile}
          t={t}
          onClose={() => setPrintRx(null)}
        />
      )}

      {confirmDeleteModal}

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
      <CloudAuthModal />
    </div>
  );
}

export default App;
