import React, { useEffect, useRef, useState } from "react";
import {
  CalendarDays,
  ChevronRight,
  DollarSign,
  Edit3,
  Eye,
  Globe,
  HardDriveDownload,
  LayoutDashboard,
  PanelLeft,
  Pill,
  Plus,
  Printer,
  Search,
  Settings,
  Stethoscope,
  Trash2,
  Users,
} from "lucide-react";
import { BackupSettingsView } from "./components/BackupSettingsView";
import { ConfirmModal } from "./components/ConfirmModal";
import { DashboardView, getAvatarColor, getInitials } from "./components/DashboardView";
import { DataTableShell } from "./components/DataTableShell";
import { PatientProfileView } from "./components/PatientProfileView";
import {
  computePatientAgeLabel,
  PrescriptionPrintModal,
} from "./components/PrescriptionPrintModal";
import { SettingsView } from "./components/SettingsView";
import { TbibLogo } from "./components/TbibLogo";
import { ToastContainer } from "./components/Toast";
import { WelcomeWizard } from "./components/WelcomeWizard";
import {
  useCreatePayment,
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
import type { Language, PaymentKind } from "./types";

export function App() {
  // Zustand client state
  const {
    tab,
    months,
    activePatientId,
    activeVisitId,
    sidebarOpen,
    onboardingCompleted,
    printRx,
    toasts,
    setTab,
    setMonths,
    openPatient,
    openNewPatientPage,
    closePatient,
    toggleSidebar,
    setPrintRx,
    closeAllModals,
    notify,
    dismissToast,
  } = useAppStore();

  // Ephemeral input states
  const [searchQuery, setSearchQuery] = useState("");
  const [searchFocused, setSearchFocused] = useState(false);
  const [langMenuOpen, setLangMenuOpen] = useState(false);
  const [showAddPayment, setShowAddPayment] = useState(false);
  const [payTitle, setPayTitle] = useState("");
  const [payAmount, setPayAmount] = useState("");
  const [payKind, setPayKind] = useState<PaymentKind>("income");
  const [payMethod, setPayMethod] = useState("Espèces");
  const [payError, setPayError] = useState("");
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

  const deletePatient = useDeletePatient();
  const deleteVisit = useDeleteVisit();
  const deleteProcedure = useDeleteProcedure();
  const deletePrescription = useDeletePrescription();
  const createPayment = useCreatePayment();
  const deletePayment = useDeletePayment();
  const updateProfile = useUpdateDoctorProfile();

  const lang: Language = profile?.language ?? "fr";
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
    if (!profile) return;
    await updateProfile.mutateAsync({ ...profile, language: nextLang });
    notify("info", `Langue: ${nextLang.toUpperCase()}`);
  };

  const handleAddPaymentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const num = Number(payAmount);
    if (!payTitle.trim() || !payAmount.trim() || Number.isNaN(num) || num <= 0) {
      setPayError("Renseignez un libellé et un montant valide (> 0 DA).");
      return;
    }
    setPayError("");
    const signed = payKind === "income" ? Math.round(num) : -Math.round(num);
    await createPayment.mutateAsync({
      title: payTitle.trim(),
      amountDa: signed,
      kind: payKind,
      method: payMethod,
    });
    setPayTitle("");
    setPayAmount("");
    setShowAddPayment(false);
    notify("success", "Paiement enregistré.");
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

  if (!onboardingCompleted && profile) {
    return (
      <>
        <WelcomeWizard profile={profile} />
        <ConfirmModal
        open={confirmDelete !== null}
        title={
          confirmDelete?.kind === "patient"
            ? "Supprimer le dossier patient"
            : confirmDelete?.kind === "visit"
            ? "Supprimer la visite"
            : confirmDelete?.kind === "procedure"
            ? "Supprimer l'acte"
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
          }
          notify("info", `« ${confirmDelete.label} » supprimé.`);
          setConfirmDelete(null);
        }}
        onCancel={() => setConfirmDelete(null)}
      />

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
      </>
    );
  }

  return (
    <div className="min-h-screen flex bg-slate-50 text-slate-900">
      {/* DentDz-style Sharp Collapsible Sidebar */}
      <aside
        aria-hidden={!sidebarOpen}
        style={{ width: sidebarOpen ? 240 : 0 }}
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
                    className={`w-full flex items-center gap-3 px-4 py-2.5 text-[13px] font-semibold transition cursor-pointer border-s-2 ${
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

          <div className="p-3 border-t border-slate-200">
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
        <main key={activePatientId ?? tab} className="animate-view-in flex-1 p-6 max-w-7xl w-full mx-auto">
          {activePatientId && profile ? (
            <PatientProfileView
              patientId={activePatientId}
              initialVisitId={activeVisitId}
              profile={profile}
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
            <DataTableShell
              title={t.patients}
              icon={<Users className="w-4 h-4 text-primary" />}
              items={patients}
              exportFileName="tbib-patients"
              filterOptions={[
                { value: "all", label: "Tous les patients" },
                { value: "M", label: t.male },
                { value: "F", label: t.female },
                { value: "has_visits", label: "Avec visites" },
              ]}
              onFilter={(p, f) =>
                f === "has_visits" ? (p.visitCount ?? 0) > 0 : p.gender === f
              }
              sortOptions={[
                { value: "recent", label: "Plus récent", compare: (a, b) => b.updatedAt.localeCompare(a.updatedAt) },
                { value: "az", label: "Nom (A → Z)", compare: (a, b) => a.fullName.localeCompare(b.fullName) },
                { value: "visits", label: "Plus de visites", compare: (a, b) => (b.visitCount ?? 0) - (a.visitCount ?? 0) },
              ]}
              exportColumns={[
                { header: "Nom", value: (p) => p.fullName },
                { header: "Âge", value: (p) => computePatientAgeLabel(p, t.yearsOld) },
                { header: "Téléphone", value: (p) => p.phone },
                { header: "Adresse", value: (p) => p.address },
                { header: "Visites", value: (p) => p.visitCount ?? 0 },
              ]}
            >
              {(visiblePatients) => (
                <table className="w-full text-start border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50/70 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                      <th className="py-3 px-4 text-start">Patient</th>
                      <th className="py-3 px-4 text-start">{t.age}</th>
                      <th className="py-3 px-4 text-start">{t.phone}</th>
                      <th className="py-3 px-4 text-start">{t.address}</th>
                      <th className="py-3 px-4 text-start">{t.visits}</th>
                      <th className="py-3 px-4 text-end">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 text-xs">
                    {visiblePatients.map((p) => (
                      <tr
                        key={p.id}
                        onClick={() => handleOpenPatient(p.id)}
                        className="hover:bg-slate-50 cursor-pointer transition"
                      >
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-2.5">
                            <span
                              className={`w-7 h-7 rounded-full text-white text-[11px] font-bold flex items-center justify-center shrink-0 ${getAvatarColor(
                                p.fullName
                              )}`}
                            >
                              {getInitials(p.fullName)}
                            </span>
                            <span className="font-bold text-slate-900">{p.fullName}</span>
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-slate-600">
                          {computePatientAgeLabel(p, t.yearsOld) || "—"}
                        </td>
                        <td className="py-3.5 px-4 text-slate-600">{p.phone || "—"}</td>
                        <td className="py-3.5 px-4 text-slate-600">{p.address || "—"}</td>
                        <td className="py-3.5 px-4">
                          <span className="px-2.5 py-1 text-[11px] font-semibold bg-primary-soft text-primary border border-primary-border">
                            {p.visitCount ?? 0} {t.visits}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-end" onClick={(e) => e.stopPropagation()}>
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => openPatient(p.id)}
                              title="Modifier"
                              className="p-1.5 border border-border bg-surface text-slate-600 hover:text-primary hover:border-primary transition cursor-pointer"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setConfirmDelete({ kind: "patient", id: p.id, label: p.fullName })
                              }
                              title="Supprimer"
                              className="p-1.5 border border-border bg-surface text-danger hover:bg-danger-soft hover:border-danger-border transition cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </DataTableShell>
          ) : tab === "visits" ? (
            <DataTableShell
              title={t.visits}
              icon={<CalendarDays className="w-4 h-4 text-primary" />}
              items={visits}
              exportFileName="tbib-visits"
              filterOptions={[
                { value: "all", label: "Toutes les visites" },
                { value: "with_note", label: "Avec note clinique" },
                { value: "with_proc", label: "Avec actes" },
                { value: "with_rx", label: "Avec ordonnance" },
              ]}
              onFilter={(v, f) =>
                f === "with_note"
                  ? v.note.trim() !== ""
                  : f === "with_proc"
                  ? (v.proceduresCount ?? 0) > 0
                  : (v.prescriptionsCount ?? 0) > 0
              }
              sortOptions={[
                { value: "newest", label: "Plus récent", compare: (a, b) => b.visitDate.localeCompare(a.visitDate) },
                { value: "oldest", label: "Plus ancien", compare: (a, b) => a.visitDate.localeCompare(b.visitDate) },
              ]}
              exportColumns={[
                { header: "Patient", value: (v) => v.patientName ?? "" },
                { header: "Date", value: (v) => v.visitDate },
                { header: "Note", value: (v) => v.note },
                { header: "Actes", value: (v) => v.proceduresCount ?? 0 },
                { header: "Ordonnances", value: (v) => v.prescriptionsCount ?? 0 },
              ]}
            >
              {(visibleVisits) => (
                <table className="w-full text-start border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50/70 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                      <th className="py-3 px-4 text-start">Patient</th>
                      <th className="py-3 px-4 text-start">{t.visitNote}</th>
                      <th className="py-3 px-4 text-start">{t.visitDate}</th>
                      <th className="py-3 px-4 text-start">{t.procedures}</th>
                      <th className="py-3 px-4 text-end">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 text-xs">
                    {visibleVisits.map((v) => (
                      <tr
                        key={v.id}
                        onClick={() => handleOpenPatient(v.patientId, v.id)}
                        className="hover:bg-slate-50 cursor-pointer transition"
                      >
                        <td className="py-3.5 px-4 font-bold text-slate-900">{v.patientName}</td>
                        <td className="py-3.5 px-4 text-slate-600">{v.note || "—"}</td>
                        <td className="py-3.5 px-4 text-slate-600">{v.visitDate}</td>
                        <td className="py-3.5 px-4">
                          <span className="px-2.5 py-1 text-[11px] font-semibold bg-primary-soft text-primary border border-primary-border">
                            {v.proceduresCount ?? 0} actes • {v.prescriptionsCount ?? 0} ord.
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-end" onClick={(e) => e.stopPropagation()}>
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleOpenPatient(v.patientId, v.id)}
                              title="Ouvrir la visite"
                              className="p-1.5 border border-border bg-surface text-slate-600 hover:text-primary hover:border-primary transition cursor-pointer"
                            >
                              <Eye className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setConfirmDelete({
                                  kind: "visit",
                                  id: v.id,
                                  label: `${v.patientName ?? "Patient"} (${v.visitDate})`,
                                })
                              }
                              title="Supprimer"
                              className="p-1.5 border border-border bg-surface text-danger hover:bg-danger-soft hover:border-danger-border transition cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </DataTableShell>
          ) : tab === "procedures" ? (
            <DataTableShell
              title={t.procedures}
              icon={<Stethoscope className="w-4 h-4 text-primary" />}
              items={procedures}
              exportFileName="tbib-procedures"
              filterOptions={[
                { value: "all", label: "Tous les actes" },
                { value: "has_results", label: "Avec résultats" },
                { value: "pending_results", label: "Sans résultat" },
              ]}
              onFilter={(pr, f) =>
                f === "has_results" ? pr.results.length > 0 : pr.results.length === 0
              }
              sortOptions={[
                { value: "newest", label: "Plus récent", compare: (a, b) => b.createdAt.localeCompare(a.createdAt) },
                { value: "oldest", label: "Plus ancien", compare: (a, b) => a.createdAt.localeCompare(b.createdAt) },
              ]}
              exportColumns={[
                { header: "Acte", value: (pr) => pr.procedureTypeName },
                { header: "Patient", value: (pr) => pr.patientName ?? "" },
                { header: "Détails", value: (pr) => pr.details },
                { header: "Résultats", value: (pr) => pr.results.length },
              ]}
            >
              {(visibleProcs) => (
                <table className="w-full text-start border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50/70 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                      <th className="py-3 px-4 text-start">{t.procedures}</th>
                      <th className="py-3 px-4 text-start">Patient</th>
                      <th className="py-3 px-4 text-start">Détails</th>
                      <th className="py-3 px-4 text-start">{t.resultHistory}</th>
                      <th className="py-3 px-4 text-end">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 text-xs">
                    {visibleProcs.map((pr) => (
                      <tr
                        key={pr.id}
                        onClick={() => handleOpenPatient(pr.patientId, pr.visitId)}
                        className="hover:bg-slate-50 cursor-pointer transition"
                      >
                        <td className="py-3.5 px-4 font-bold text-slate-900">
                          {pr.procedureTypeName}
                        </td>
                        <td className="py-3.5 px-4 text-primary font-semibold">{pr.patientName}</td>
                        <td className="py-3.5 px-4 text-slate-600">{pr.details || "—"}</td>
                        <td className="py-3.5 px-4">
                          <span className="px-2.5 py-1 text-[11px] font-semibold bg-amber-50 text-amber-800 border border-amber-200">
                            {pr.results.length} résultat(s)
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-end" onClick={(e) => e.stopPropagation()}>
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleOpenPatient(pr.patientId, pr.visitId)}
                              title="Ouvrir la visite / résultats"
                              className="p-1.5 border border-border bg-surface text-slate-600 hover:text-primary hover:border-primary transition cursor-pointer"
                            >
                              <Eye className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setConfirmDelete({
                                  kind: "procedure",
                                  id: pr.id,
                                  label: pr.procedureTypeName,
                                })
                              }
                              title="Supprimer"
                              className="p-1.5 border border-border bg-surface text-danger hover:bg-danger-soft hover:border-danger-border transition cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </DataTableShell>
          ) : tab === "prescriptions" ? (
            <DataTableShell
              title={t.prescriptions}
              icon={<Pill className="w-4 h-4 text-primary" />}
              items={prescriptions}
              exportFileName="tbib-prescriptions"
              filterOptions={[
                { value: "all", label: "Toutes les ordonnances" },
                { value: "with_notes", label: "Avec recommandations" },
              ]}
              onFilter={(rx, f) => (f === "with_notes" ? rx.notes.trim() !== "" : true)}
              sortOptions={[
                { value: "newest", label: "Plus récent", compare: (a, b) => b.createdAt.localeCompare(a.createdAt) },
                { value: "oldest", label: "Plus ancien", compare: (a, b) => a.createdAt.localeCompare(b.createdAt) },
              ]}
              exportColumns={[
                { header: "Ordonnance", value: (rx) => rx.title },
                { header: "Patient", value: (rx) => rx.patientName ?? "" },
                { header: "Médicaments", value: (rx) => rx.medications.map((m) => m.name).join(" | ") },
                { header: "Date", value: (rx) => rx.createdAt.slice(0, 10) },
              ]}
            >
              {(visibleRxs) => (
                <table className="w-full text-start border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50/70 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                      <th className="py-3 px-4 text-start">{t.prescriptions}</th>
                      <th className="py-3 px-4 text-start">Patient</th>
                      <th className="py-3 px-4 text-start">Médicaments</th>
                      <th className="py-3 px-4 text-end">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 text-xs">
                    {visibleRxs.map((rx) => (
                      <tr key={rx.id} className="hover:bg-slate-50 transition">
                        <td
                          onClick={() => handleOpenPatient(rx.patientId, rx.visitId)}
                          className="py-3.5 px-4 font-bold text-slate-900 cursor-pointer"
                        >
                          {rx.title}
                        </td>
                        <td
                          onClick={() => handleOpenPatient(rx.patientId, rx.visitId)}
                          className="py-3.5 px-4 text-primary font-semibold cursor-pointer"
                        >
                          {rx.patientName}
                        </td>
                        <td className="py-3.5 px-4 text-slate-600">
                          {rx.medications.map((m) => m.name).join(" • ")}
                        </td>
                        <td className="py-3.5 px-4 text-end">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => setPrintRx(rx)}
                              title={t.printPreview}
                              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:border-primary hover:text-primary cursor-pointer"
                            >
                              <Printer className="w-3.5 h-3.5" />
                              {t.printPreview}
                            </button>
                            <button
                              type="button"
                              onClick={() => handleOpenPatient(rx.patientId, rx.visitId)}
                              title="Ouvrir la visite"
                              className="p-1.5 border border-border bg-surface text-slate-600 hover:text-primary hover:border-primary transition cursor-pointer"
                            >
                              <Eye className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setConfirmDelete({
                                  kind: "prescription",
                                  id: rx.id,
                                  label: rx.title,
                                })
                              }
                              title="Supprimer"
                              className="p-1.5 border border-border bg-surface text-danger hover:bg-danger-soft hover:border-danger-border transition cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </DataTableShell>
          ) : tab === "payments" ? (
            <div className="space-y-4">
              <div className="flex items-center justify-end">
                <button
                  type="button"
                  onClick={() => setShowAddPayment((v) => !v)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-primary text-primary-foreground text-xs font-semibold hover:bg-primary-hover cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Nouveau paiement / dépense
                </button>
              </div>

              {showAddPayment && (
                <form
                  onSubmit={handleAddPaymentSubmit}
                  className="animate-view-in bg-surface border border-border p-5 space-y-3"
                >
                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                    <input
                      type="text"
                      value={payTitle}
                      onChange={(e) => {
                        setPayTitle(e.target.value);
                        if (payError) setPayError("");
                      }}
                      placeholder="Libellé (ex: Fournitures, Consultation...)"
                      className={`sm:col-span-2 px-3 py-2 border text-xs ${
                        payError ? "border-rose-500 bg-rose-50/40" : "border-border"
                      }`}
                    />
                    <input
                      type="number"
                      min={1}
                      value={payAmount}
                      onChange={(e) => {
                        setPayAmount(e.target.value);
                        if (payError) setPayError("");
                      }}
                      placeholder="Montant (DA)"
                      className={`px-3 py-2 border text-xs ${
                        payError ? "border-rose-500 bg-rose-50/40" : "border-border"
                      }`}
                    />
                    <div className="flex gap-2">
                      <select
                        value={payKind}
                        onChange={(e) => setPayKind(e.target.value as PaymentKind)}
                        className="flex-1 px-2 py-2 border border-border text-xs bg-surface"
                      >
                        <option value="income">Encaissement (+)</option>
                        <option value="expense">Dépense (-)</option>
                        <option value="refund">Remboursement (-)</option>
                      </select>
                      <select
                        value={payMethod}
                        onChange={(e) => setPayMethod(e.target.value)}
                        className="flex-1 px-2 py-2 border border-border text-xs bg-surface"
                      >
                        <option value="Espèces">Espèces</option>
                        <option value="Carte De Crédit">Carte</option>
                      </select>
                    </div>
                  </div>
                  {payError && <p className="text-[11px] font-medium text-rose-600">{payError}</p>}
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setShowAddPayment(false)}
                      className="px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-surface-subtle cursor-pointer"
                    >
                      {t.cancel}
                    </button>
                    <button
                      type="submit"
                      className="px-4 py-1.5 bg-primary text-primary-foreground text-xs font-semibold hover:bg-primary-hover cursor-pointer"
                    >
                      {t.save}
                    </button>
                  </div>
                </form>
              )}

              <DataTableShell
                title={t.payments}
                icon={<DollarSign className="w-4 h-4 text-primary" />}
                items={payments}
                exportFileName="tbib-payments"
                filterOptions={[
                  { value: "all", label: "Tous les paiements" },
                  { value: "income", label: "Encaissements (+)" },
                  { value: "expense", label: "Dépenses (-)" },
                  { value: "refund", label: "Remboursements (-)" },
                ]}
                onFilter={(pay, f) => pay.kind === f}
                sortOptions={[
                  {
                    value: "newest",
                    label: "Plus récent",
                    compare: (a, b) => b.paymentDate.localeCompare(a.paymentDate),
                  },
                  {
                    value: "oldest",
                    label: "Plus ancien",
                    compare: (a, b) => a.paymentDate.localeCompare(b.paymentDate),
                  },
                ]}
                exportColumns={[
                  { header: "Libellé", value: (p) => p.title },
                  { header: "Type", value: (p) => p.kind },
                  { header: "Mode", value: (p) => p.method },
                  { header: "Montant (DA)", value: (p) => p.amountDa },
                  { header: "Date", value: (p) => p.paymentDate },
                ]}
              >
                {(visiblePayments) => (
                  <table className="w-full text-start border-collapse">
                    <thead>
                      <tr className="border-b border-border bg-slate-50/70 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                        <th className="py-3 px-4 text-start">Libellé</th>
                        <th className="py-3 px-4 text-start">Mode</th>
                        <th className="py-3 px-4 text-start">Date</th>
                        <th className="py-3 px-4 text-start">Montant</th>
                        <th className="py-3 px-4 text-end">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border text-xs">
                      {visiblePayments.map((pay) => (
                        <tr key={pay.id} className="hover:bg-slate-50 transition">
                          <td className="py-3.5 px-4 font-bold text-foreground">{pay.title}</td>
                          <td className="py-3.5 px-4 text-slate-600">{pay.method}</td>
                          <td className="py-3.5 px-4 text-slate-600">{pay.paymentDate}</td>
                          <td className="py-3.5 px-4">
                            <span
                              className={`font-bold tabular-nums ${
                                pay.kind === "expense"
                                  ? "text-rose-600"
                                  : pay.kind === "refund"
                                  ? "text-amber-600"
                                  : "text-emerald-600"
                              }`}
                            >
                              {pay.amountDa >= 0 ? "+" : ""}
                              {pay.amountDa} DA
                            </span>
                          </td>
                          <td className="py-3.5 px-4 text-end">
                            <button
                              type="button"
                              onClick={() =>
                                setConfirmDelete({
                                  kind: "payment",
                                  id: pay.id,
                                  label: `${pay.title} (${pay.amountDa} DA)`,
                                })
                              }
                              className="p-1.5 border border-border bg-surface text-danger hover:bg-danger-soft hover:border-danger-border cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </DataTableShell>
            </div>
          ) : tab === "backup" && profile ? (
            <BackupSettingsView profile={profile} t={t} />
          ) : tab === "settings" && profile ? (
            <SettingsView profile={profile} t={t} />
          ) : null}
        </main>
      </div>

      {printRx && profile && (
        <PrescriptionPrintModal
          prescription={printRx}
          patient={patients.find((p) => p.id === printRx.patientId)}
          profile={profile}
          t={t}
          onClose={() => setPrintRx(null)}
        />
      )}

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

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}

export default App;
