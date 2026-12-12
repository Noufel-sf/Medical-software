import React, { useEffect, useState } from "react";
import {
  CalendarDays,
  ChevronRight,
  HardDriveDownload,
  LayoutDashboard,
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
import { DashboardView } from "./components/DashboardView";
import { PatientModal } from "./components/PatientModal";
import { PatientProfileView } from "./components/PatientProfileView";
import {
  computePatientAgeLabel,
  PrescriptionPrintModal,
} from "./components/PrescriptionPrintModal";
import { SettingsView } from "./components/SettingsView";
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

  // Global search
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<Patient[]>([]);
  const [searchFocused, setSearchFocused] = useState(false);

  // Selected patient profile
  const [activePatientId, setActivePatientId] = useState<string | null>(null);
  const [activeVisitId, setActiveVisitId] = useState<string | undefined>(undefined);

  // Modals
  const [patientModalOpen, setPatientModalOpen] = useState(false);
  const [editingPatient, setEditingPatient] = useState<Patient | null>(null);
  const [printRx, setPrintRx] = useState<Prescription | null>(null);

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
    } else {
      const created = await tbibApi.createPatient(input);
      setActivePatientId(created.id);
      setActiveVisitId(undefined);
    }
    setEditingPatient(null);
    await refreshData();
  };

  const handleQuickLang = async (nextLang: Language) => {
    if (!profile) return;
    const updated = await tbibApi.updateDoctorProfile({ ...profile, language: nextLang });
    setProfile(updated);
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

  return (
    <div className="min-h-screen flex bg-slate-50 text-slate-900">
      {/* Sidebar */}
      <aside className="no-print w-64 shrink-0 bg-white border-e border-slate-200/90 flex flex-col justify-between">
        <div>
          <div className="px-5 py-5 border-b border-slate-100 flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-600 text-white flex items-center justify-center font-extrabold text-lg shadow-xs">
              T
            </div>
            <div className="min-w-0">
              <h1 className="text-base font-extrabold text-slate-900 leading-tight">
                {t.appTitle}
              </h1>
              <p className="text-[11px] font-medium text-slate-500 truncate">
                {profile?.clinicName || t.appSubtitle}
              </p>
            </div>
          </div>

          <nav className="p-3 space-y-1">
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
                  className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition cursor-pointer ${
                    active
                      ? "bg-blue-50 text-blue-700"
                      : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                  }`}
                >
                  <Icon className={`w-4 h-4 ${active ? "text-blue-600" : "text-slate-400"}`} />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="p-4 border-t border-slate-100 space-y-2">
          <div className="px-3 py-2 rounded-xl bg-slate-50 border border-slate-200/70">
            <p className="text-[11px] font-bold text-slate-700">{t.offlineReady}</p>
            <p className="text-[10px] text-slate-500 mt-0.5">{t.cloudBackupReady}</p>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Global Search Bar */}
        <header className="no-print sticky top-0 z-30 bg-white/90 backdrop-blur-md border-b border-slate-200/80 px-6 py-3.5 flex flex-wrap items-center justify-between gap-4">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute start-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onFocus={() => setSearchFocused(true)}
              onBlur={() => setTimeout(() => setSearchFocused(false), 180)}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t.searchPlaceholder}
              className="w-full ps-10 pe-4 py-2 rounded-xl border border-slate-200 bg-slate-50/70 text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
            />
            {searchFocused && searchQuery.trim() !== "" && (
              <div className="absolute mt-1.5 w-full bg-white rounded-xl border border-slate-200 shadow-xl overflow-hidden z-40">
                {searchResults.length === 0 ? (
                  <div className="px-4 py-3 text-xs text-slate-500">Aucun patient trouvé</div>
                ) : (
                  searchResults.map((p) => (
                    <button
                      key={p.id}
                      onMouseDown={() => handleOpenPatient(p.id)}
                      className="w-full text-start px-4 py-2.5 hover:bg-blue-50/60 flex items-center justify-between text-sm border-b border-slate-100 last:border-none cursor-pointer"
                    >
                      <div>
                        <p className="font-bold text-slate-900">{p.fullName}</p>
                        <p className="text-xs text-slate-500">{p.phone || "—"}</p>
                      </div>
                      <ChevronRight className="w-4 h-4 text-slate-400" />
                    </button>
                  ))
                )}
              </div>
            )}
          </div>

          <div className="flex items-center gap-2.5">
            <div className="inline-flex rounded-xl bg-slate-100 p-0.5 text-xs font-bold">
              {(["fr", "ar", "en"] as Language[]).map((l) => (
                <button
                  key={l}
                  onClick={() => handleQuickLang(l)}
                  className={`px-2.5 py-1 rounded-lg uppercase transition cursor-pointer ${
                    lang === l ? "bg-white text-blue-600 shadow-2xs" : "text-slate-500"
                  }`}
                >
                  {l}
                </button>
              ))}
            </div>

            <button
              onClick={() => {
                setEditingPatient(null);
                setPatientModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700 transition cursor-pointer shadow-xs"
            >
              <Plus className="w-4 h-4" />
              {t.addPatient}
            </button>
          </div>
        </header>

        {/* Body */}
        <main className="flex-1 p-6 max-w-7xl w-full mx-auto">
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
            <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
                <h2 className="text-base font-bold text-slate-900">
                  {t.patients} ({patients.length})
                </h2>
              </div>
              <div className="divide-y divide-slate-100">
                {patients.map((p) => (
                  <button
                    key={p.id}
                    onClick={() => handleOpenPatient(p.id)}
                    className="w-full text-start px-6 py-3.5 hover:bg-slate-50 flex items-center justify-between gap-4 transition cursor-pointer"
                  >
                    <div>
                      <p className="text-sm font-bold text-slate-900">
                        {p.fullName}{" "}
                        <span className="text-xs font-medium text-slate-500">
                          {computePatientAgeLabel(p, t.yearsOld)}
                        </span>
                      </p>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {p.phone || "—"} {p.address ? `• ${p.address}` : ""}
                      </p>
                    </div>
                    <div className="text-end text-xs text-slate-500">
                      <span className="font-semibold text-blue-600">
                        {p.visitCount ?? 0} {t.visits}
                      </span>
                      {p.lastVisitDate && <p className="text-[11px]">{p.lastVisitDate}</p>}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          ) : tab === "visits" ? (
            <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-100">
                <h2 className="text-base font-bold text-slate-900">
                  {t.visits} ({visits.length})
                </h2>
              </div>
              <div className="divide-y divide-slate-100">
                {visits.map((v) => (
                  <button
                    key={v.id}
                    onClick={() => handleOpenPatient(v.patientId, v.id)}
                    className="w-full text-start px-6 py-3.5 hover:bg-slate-50 flex items-center justify-between gap-4 cursor-pointer"
                  >
                    <div>
                      <p className="text-sm font-bold text-slate-900">{v.patientName}</p>
                      <p className="text-xs text-slate-500 mt-0.5">{v.note || "—"}</p>
                    </div>
                    <span className="text-xs font-semibold text-blue-600 bg-blue-50 px-2.5 py-1 rounded-lg">
                      {v.visitDate}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          ) : tab === "procedures" ? (
            <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-100">
                <h2 className="text-base font-bold text-slate-900">
                  {t.procedures} ({procedures.length})
                </h2>
              </div>
              <div className="divide-y divide-slate-100">
                {procedures.map((pr) => (
                  <button
                    key={pr.id}
                    onClick={() => handleOpenPatient(pr.patientId, pr.visitId)}
                    className="w-full text-start px-6 py-3.5 hover:bg-slate-50 flex items-center justify-between gap-4 cursor-pointer"
                  >
                    <div>
                      <p className="text-sm font-bold text-slate-900">
                        {pr.procedureTypeName} —{" "}
                        <span className="text-blue-600">{pr.patientName}</span>
                      </p>
                      {pr.details && <p className="text-xs text-slate-500 mt-0.5">{pr.details}</p>}
                    </div>
                    <span className="text-xs text-slate-500">
                      {pr.results.length} résultat(s)
                    </span>
                  </button>
                ))}
              </div>
            </div>
          ) : tab === "prescriptions" ? (
            <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-100">
                <h2 className="text-base font-bold text-slate-900">
                  {t.prescriptions} ({prescriptions.length})
                </h2>
              </div>
              <div className="divide-y divide-slate-100">
                {prescriptions.map((rx) => (
                  <div
                    key={rx.id}
                    className="px-6 py-3.5 flex items-center justify-between gap-4"
                  >
                    <button
                      onClick={() => handleOpenPatient(rx.patientId, rx.visitId)}
                      className="text-start cursor-pointer"
                    >
                      <p className="text-sm font-bold text-slate-900">
                        {rx.title} — <span className="text-blue-600">{rx.patientName}</span>
                      </p>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {rx.medications.map((m) => m.name).join(" • ")}
                      </p>
                    </button>
                    <button
                      onClick={() => setPrintRx(rx)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:border-blue-300 hover:text-blue-600 cursor-pointer"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      {t.printPreview}
                    </button>
                  </div>
                ))}
              </div>
            </div>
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
    </div>
  );
}

export default App;
