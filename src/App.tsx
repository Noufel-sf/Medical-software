import React, { useEffect, useRef, useState } from "react";
import {
  CalendarDays,
  ChevronRight,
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
  Users,
} from "lucide-react";
import { tbibApi } from "./api/tbibApi";
import { BackupSettingsView } from "./components/BackupSettingsView";
import { DashboardView, getAvatarColor, getInitials } from "./components/DashboardView";
import { DataTableShell } from "./components/DataTableShell";
import { PatientModal } from "./components/PatientModal";
import { PatientProfileView } from "./components/PatientProfileView";
import {
  computePatientAgeLabel,
  PrescriptionPrintModal,
} from "./components/PrescriptionPrintModal";
import { SettingsView } from "./components/SettingsView";
import { ToastContainer, type ToastItem, type ToastKind } from "./components/Toast";
import { translations } from "./i18n";
import type {
  CreatePatientInput,
  DashboardStats,
  DoctorProfile,
  Language,
  Patient,
  Prescription,
  Procedure,
  Visit,
} from "./types";

type NavTab =
  | "dashboard"
  | "patients"
  | "visits"
  | "procedures"
  | "prescriptions"
  | "backup"
  | "settings";

export function App() {
  const [profile, setProfile] = useState<DoctorProfile | null>(null);
  const [tab, setTab] = useState<NavTab>("dashboard");
  const [months, setMonths] = useState(1);
  const [stats, setStats] = useState<DashboardStats | null>(null);

  const [patients, setPatients] = useState<Patient[]>([]);
  const [visits, setVisits] = useState<Visit[]>([]);
  const [procedures, setProcedures] = useState<Procedure[]>([]);
  const [prescriptions, setPrescriptions] = useState<Prescription[]>([]);

  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<Patient[]>([]);
  const [searchFocused, setSearchFocused] = useState(false);

  const [activePatientId, setActivePatientId] = useState<string | null>(null);
  const [activeVisitId, setActiveVisitId] = useState<string | undefined>(undefined);

  const [patientModalOpen, setPatientModalOpen] = useState(false);
  const [editingPatient, setEditingPatient] = useState<Patient | null>(null);
  const [printRx, setPrintRx] = useState<Prescription | null>(null);
  const [quickVisitOpen, setQuickVisitOpen] = useState(false);
  const [quickVisitPatientId, setQuickVisitPatientId] = useState("");
  const [quickVisitDate, setQuickVisitDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [quickVisitNote, setQuickVisitNote] = useState("");
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const notify = (kind: ToastKind, message: string) => {
    const id = crypto.randomUUID();
    setToasts((prev) => [...prev, { id, kind, message }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((x) => x.id !== id));
    }, 3200);
  };
  const [sidebarOpen, setSidebarOpen] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem("tbib_sidebar_open");
      return saved === null ? true : saved === "true";
    } catch {
      return true;
    }
  });

  const toggleSidebar = () => {
    setSidebarOpen((prev) => {
      const next = !prev;
      try {
        localStorage.setItem("tbib_sidebar_open", String(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const lang: Language = profile?.language ?? "fr";
  const t = translations[lang] ?? translations.fr;
  const isRtl = lang === "ar";

  useEffect(() => {
    document.documentElement.dir = isRtl ? "rtl" : "ltr";
    document.documentElement.lang = lang;
  }, [isRtl, lang]);

  const refreshData = async (m = months) => {
    const [prof, dash, pats, vis, procs, rxs] = await Promise.all([
      tbibApi.getDoctorProfile(),
      tbibApi.getDashboardStats(m),
      tbibApi.listPatients(),
      tbibApi.listVisits(),
      tbibApi.listProcedures(),
      tbibApi.listPrescriptions(),
    ]);
    setProfile(prof);
    setStats(dash);
    setPatients(pats);
    setVisits(vis);
    setProcedures(procs);
    setPrescriptions(rxs);
  };

  useEffect(() => {
    refreshData(months);
  }, [months]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        searchInputRef.current?.focus();
      } else if (e.key === "Escape") {
        setPatientModalOpen(false);
        setEditingPatient(null);
        setPrintRx(null);
        setQuickVisitOpen(false);
        setSearchFocused(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  useEffect(() => {
    const q = searchQuery.trim();
    if (!q) {
      setSearchResults([]);
      return;
    }
    let cancelled = false;
    tbibApi.listPatients(q).then((res) => {
      if (!cancelled) setSearchResults(res.slice(0, 8));
    });
    return () => {
      cancelled = true;
    };
  }, [searchQuery]);

  const handleOpenPatient = (patientId: string, visitId?: string) => {
    setActivePatientId(patientId);
    setActiveVisitId(visitId);
    setSearchQuery("");
    setSearchFocused(false);
  };

  const handleSavePatient = async (input: CreatePatientInput) => {
    if (editingPatient) {
      await tbibApi.updatePatient({ ...input, id: editingPatient.id });
      notify("success", `Dossier de ${input.fullName} mis à jour.`);
    } else {
      const created = await tbibApi.createPatient(input);
      setActivePatientId(created.id);
      setActiveVisitId(undefined);
      notify("success", `Patient ${created.fullName} ajouté.`);
    }
    setEditingPatient(null);
    await refreshData();
  };

  const handleQuickLang = async (nextLang: Language) => {
    if (!profile) return;
    const updated = await tbibApi.updateDoctorProfile({ ...profile, language: nextLang });
    setProfile(updated);
    notify("info", `Langue: ${nextLang.toUpperCase()}`);
  };

  const handleQuickVisitSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickVisitPatientId) return;
    const created = await tbibApi.createVisit(quickVisitPatientId, quickVisitDate, quickVisitNote);
    setQuickVisitOpen(false);
    setQuickVisitNote("");
    await refreshData();
    handleOpenPatient(created.patientId, created.id);
    notify("success", "Nouvelle visite enregistrée.");
  };

  const navItems: { id: NavTab; label: string; icon: React.ElementType }[] = [
    { id: "dashboard", label: t.dashboard, icon: LayoutDashboard },
    { id: "patients", label: t.patients, icon: Users },
    { id: "visits", label: t.visits, icon: CalendarDays },
    { id: "procedures", label: t.procedures, icon: Stethoscope },
    { id: "prescriptions", label: t.prescriptions, icon: Pill },
    { id: "backup", label: t.backup, icon: HardDriveDownload },
    { id: "settings", label: t.settings, icon: Settings },
  ];

  const currentTitle = activePatientId
    ? patients.find((p) => p.id === activePatientId)?.fullName ?? t.patients
    : navItems.find((n) => n.id === tab)?.label ?? t.dashboard;

  return (
    <div className="min-h-screen flex bg-slate-50 text-slate-900">
      {/* DentDz-style Sharp Collapsible Sidebar */}
      <aside
        aria-hidden={!sidebarOpen}
        style={{ width: sidebarOpen ? 240 : 0 }}
        className={`no-print shrink-0 min-w-0 bg-white border-slate-200 overflow-hidden transition-[width,opacity] duration-300 ease-in-out ${
          sidebarOpen ? "border-e opacity-100" : "border-e-0 opacity-0 pointer-events-none"
        }`}
      >
        <div className="w-60 h-full flex flex-col justify-between">
          <div>
            <div className="h-14 px-4 border-b border-slate-200 flex items-center justify-between">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-7 h-7 bg-blue-600 text-white flex items-center justify-center font-extrabold text-sm shrink-0">
                  T
                </div>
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

            <nav className="py-3 space-y-0.5">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = !activePatientId && tab === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => {
                      setActivePatientId(null);
                      setActiveVisitId(undefined);
                      setTab(item.id);
                    }}
                    className={`w-full flex items-center gap-3 px-4 py-2.5 text-[13px] font-semibold transition cursor-pointer border-s-2 ${
                      active
                        ? "bg-blue-50/90 text-blue-700 border-blue-600"
                        : "text-slate-600 border-transparent hover:bg-slate-50 hover:text-slate-900"
                    }`}
                  >
                    <Icon className={`w-4 h-4 ${active ? "text-blue-600" : "text-slate-400"}`} />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </nav>
          </div>

          <div className="p-3 border-t border-slate-200">
            <div className="px-3 py-2.5 bg-slate-50 border border-slate-200">
              <p className="text-[11px] font-bold text-slate-800">{t.offlineReady}</p>
              <p className="text-[10px] text-slate-500 mt-0.5">{t.cloudBackupReady}</p>
            </div>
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
                className="w-full ps-9 pe-14 py-1.5 border border-slate-200 bg-slate-50 text-xs focus:bg-white focus:outline-none focus:border-blue-500 transition-colors"
              />
              <span className="hidden sm:inline-flex items-center px-1.5 py-0.5 text-[10px] font-bold text-slate-400 bg-white border border-slate-200 absolute end-2 top-1/2 -translate-y-1/2 pointer-events-none">
                Ctrl K
              </span>
              {searchFocused && searchQuery.trim() !== "" && (
                <div className="absolute mt-1 w-full bg-white border border-slate-200 shadow-lg overflow-hidden z-40">
                  {searchResults.length === 0 ? (
                    <div className="px-3.5 py-2.5 text-xs text-slate-500">Aucun patient trouvé</div>
                  ) : (
                    searchResults.map((p) => (
                      <button
                        key={p.id}
                        onMouseDown={() => handleOpenPatient(p.id)}
                        className="w-full text-start px-3.5 py-2 hover:bg-blue-50 flex items-center justify-between text-xs border-b border-slate-100 last:border-none cursor-pointer"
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
              type="button"
              onClick={() => {
                setQuickVisitPatientId(patients[0]?.id ?? "");
                setQuickVisitDate(new Date().toISOString().slice(0, 10));
                setQuickVisitNote("");
                setQuickVisitOpen(true);
              }}
              disabled={patients.length === 0}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-slate-200 bg-white text-slate-700 text-xs font-semibold hover:bg-slate-50 disabled:opacity-40 transition cursor-pointer"
            >
              <CalendarDays className="w-3.5 h-3.5 text-blue-600" />
              {t.newVisit}
            </button>
            <button
              onClick={() => {
                setEditingPatient(null);
                setPatientModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700 transition cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              {t.addPatient}
            </button>

            {/* Language Switcher */}
            <div className="inline-flex items-center border border-slate-200 bg-slate-50 text-[11px] font-bold">
              <Globe className="w-3.5 h-3.5 text-slate-500 mx-2" />
              {(["fr", "ar", "en"] as Language[]).map((l) => (
                <button
                  key={l}
                  onClick={() => handleQuickLang(l)}
                  className={`px-2 py-1 uppercase transition cursor-pointer border-s border-slate-200 ${
                    lang === l ? "bg-blue-600 text-white" : "text-slate-600 hover:bg-white"
                  }`}
                >
                  {l}
                </button>
              ))}
            </div>

            {/* Doctor Chip (circular avatar only) */}
            {profile && (
              <button
                onClick={() => {
                  setActivePatientId(null);
                  setTab("settings");
                }}
                className="hidden md:flex items-center gap-2 ps-2 border-s border-slate-200 cursor-pointer"
              >
                <span className="w-7 h-7 rounded-full bg-blue-600 text-white text-[11px] font-bold flex items-center justify-center">
                  {getInitials(profile.doctorName)}
                </span>
                <div className="text-start leading-tight">
                  <p className="text-xs font-bold text-slate-900">{profile.doctorName}</p>
                  <p className="text-[10px] text-slate-500 truncate max-w-[120px]">
                    {profile.specialty}
                  </p>
                </div>
              </button>
            )}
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
              onBack={() => setActivePatientId(null)}
              onEditPatient={(p) => {
                setEditingPatient(p);
                setPatientModalOpen(true);
              }}
              onDataChanged={() => refreshData()}
              onNotify={notify}
            />
          ) : tab === "dashboard" ? (
            <DashboardView
              stats={stats}
              months={months}
              onChangeMonths={setMonths}
              onOpenPatient={handleOpenPatient}
              t={t}
            />
          ) : tab === "patients" ? (
            <DataTableShell
              title={t.patients}
              icon={<Users className="w-4 h-4 text-blue-600" />}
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
                      <th className="py-3 px-4 text-end">{t.visits}</th>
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
                        <td className="py-3.5 px-4 text-end">
                          <span className="px-2.5 py-1 text-[11px] font-semibold bg-blue-50 text-blue-700 border border-blue-200">
                            {p.visitCount ?? 0} {t.visits}
                          </span>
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
              icon={<CalendarDays className="w-4 h-4 text-blue-600" />}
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
                      <th className="py-3 px-4 text-end">{t.procedures}</th>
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
                        <td className="py-3.5 px-4 text-end">
                          <span className="px-2.5 py-1 text-[11px] font-semibold bg-blue-50 text-blue-700 border border-blue-200">
                            {v.proceduresCount ?? 0} actes • {v.prescriptionsCount ?? 0} ord.
                          </span>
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
              icon={<Stethoscope className="w-4 h-4 text-blue-600" />}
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
                      <th className="py-3 px-4 text-end">{t.resultHistory}</th>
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
                        <td className="py-3.5 px-4 text-blue-700 font-semibold">{pr.patientName}</td>
                        <td className="py-3.5 px-4 text-slate-600">{pr.details || "—"}</td>
                        <td className="py-3.5 px-4 text-end">
                          <span className="px-2.5 py-1 text-[11px] font-semibold bg-amber-50 text-amber-800 border border-amber-200">
                            {pr.results.length} résultat(s)
                          </span>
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
              icon={<Pill className="w-4 h-4 text-blue-600" />}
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
                          className="py-3.5 px-4 text-blue-700 font-semibold cursor-pointer"
                        >
                          {rx.patientName}
                        </td>
                        <td className="py-3.5 px-4 text-slate-600">
                          {rx.medications.map((m) => m.name).join(" • ")}
                        </td>
                        <td className="py-3.5 px-4 text-end">
                          <button
                            onClick={() => setPrintRx(rx)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:border-blue-500 hover:text-blue-600 cursor-pointer"
                          >
                            <Printer className="w-3.5 h-3.5" />
                            {t.printPreview}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </DataTableShell>
          ) : tab === "backup" && profile ? (
            <BackupSettingsView
              profile={profile}
              t={t}
              onProfileUpdated={(p) => setProfile(p)}
            />
          ) : tab === "settings" && profile ? (
            <SettingsView
              profile={profile}
              t={t}
              onProfileUpdated={(p) => setProfile(p)}
            />
          ) : null}
        </main>
      </div>

      {patientModalOpen && (
        <PatientModal
          initial={editingPatient}
          t={t}
          onSave={handleSavePatient}
          onClose={() => {
            setPatientModalOpen(false);
            setEditingPatient(null);
          }}
        />
      )}

      {printRx && profile && (
        <PrescriptionPrintModal
          prescription={printRx}
          patient={patients.find((p) => p.id === printRx.patientId)}
          profile={profile}
          t={t}
          onClose={() => setPrintRx(null)}
        />
      )}

      {quickVisitOpen && (
        <div
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setQuickVisitOpen(false);
          }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4"
        >
          <form
            onSubmit={handleQuickVisitSubmit}
            className="animate-modal-in bg-white border border-slate-200 w-full max-w-md p-6 space-y-4"
          >
            <h3 className="text-base font-bold text-slate-900">{t.newVisit}</h3>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Patient</label>
              <select
                value={quickVisitPatientId}
                onChange={(e) => setQuickVisitPatientId(e.target.value)}
                className="w-full px-3 py-2 border border-slate-200 text-sm bg-white"
              >
                {patients.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.fullName}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">{t.visitDate}</label>
              <input
                type="date"
                value={quickVisitDate}
                onChange={(e) => setQuickVisitDate(e.target.value)}
                className="w-full px-3 py-2 border border-slate-200 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">{t.visitNote}</label>
              <textarea
                rows={3}
                value={quickVisitNote}
                onChange={(e) => setQuickVisitNote(e.target.value)}
                placeholder="Note clinique libre (optionnel)..."
                className="w-full px-3 py-2 border border-slate-200 text-sm"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setQuickVisitOpen(false)}
                className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 cursor-pointer"
              >
                {t.cancel}
              </button>
              <button
                type="submit"
                className="px-5 py-2 bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700 cursor-pointer"
              >
                {t.save}
              </button>
            </div>
          </form>
        </div>
      )}
      <ToastContainer
        toasts={toasts}
        onDismiss={(id) => setToasts((prev) => prev.filter((x) => x.id !== id))}
      />
    </div>
  );
}

export default App;
