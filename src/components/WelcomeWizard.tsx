import React, { useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  Check,
  Globe,
  HardDriveDownload,
  MapPin,
  Phone,
  ShieldCheck,
  Stethoscope,
  Upload,
  User,
} from "lucide-react";
import { useUpdateDoctorProfile } from "../hooks/useTbibQueries";
import { useAppStore } from "../store/useAppStore";
import type { DoctorProfile, Language } from "../types";
import { validateAlgerianPhone, validateRequired } from "../utils/validation";
import { TbibLogo } from "./TbibLogo";

interface Props {
  profile: DoctorProfile;
}

const COPY: Record<
  Language,
  {
    brandTitle: string;
    brandSub: string;
    step1: string;
    step2: string;
    step3: string;
    heading: string;
    subHeading: string;
    logoLabel: string;
    logoHint: string;
    doctorName: string;
    specialty: string;
    clinicName: string;
    phone: string;
    address: string;
    headerNote: string;
    autoBackup: string;
    backupPath: string;
    keepCount: string;
    planNote: string;
    continueBtn: string;
    backBtn: string;
    finishBtn: string;
    skipBtn: string;
  }
> = {
  fr: {
    brandTitle: "Configurez votre cabinet",
    brandSub: "Préparez votre espace médical en 3 étapes simples",
    step1: "Informations générales",
    step2: "Informations de contact",
    step3: "Sauvegarde & Sécurité",
    heading: "Commençons",
    subHeading: "Complétez votre profil pour accéder au tableau de bord",
    logoLabel: "Logo du cabinet (optionnel)",
    logoHint: "Cliquez pour importer (PNG, JPG)",
    doctorName: "Nom du médecin",
    specialty: "Spécialité",
    clinicName: "Nom du cabinet",
    phone: "Téléphone (Algérie)",
    address: "Adresse du cabinet",
    headerNote: "Note d'en-tête d'ordonnance (optionnel)",
    autoBackup: "Activer la sauvegarde locale automatique (Plan 1)",
    backupPath: "Dossier de sauvegarde locale",
    keepCount: "Nombre de copies conservées",
    planNote:
      "Vos données médicales restent 100% locales sur votre PC (Hors-ligne). Vous pourrez activer le Backup Chiffré AES-256-GCM (Plan 2) à tout moment.",
    continueBtn: "Continuer",
    backBtn: "Retour",
    finishBtn: "Accéder au tableau de bord",
    skipBtn: "Passer",
  },
  ar: {
    brandTitle: "أعدّ عيادتك",
    brandSub: "قم بإعداد مساحتك الطبية في 3 خطوات بسيطة",
    step1: "معلومات عامة",
    step2: "معلومات الاتصال",
    step3: "النسخ الاحتياطي والأمان",
    heading: "لنبدأ",
    subHeading: "أكمل إعداد ملفك للوصول إلى لوحة التحكم",
    logoLabel: "شعار العيادة (اختياري)",
    logoHint: "انقر للتحميل (PNG, JPG)",
    doctorName: "اسم الطبيب",
    specialty: "التخصص",
    clinicName: "اسم العيادة",
    phone: "رقم الهاتف (الجزائر)",
    address: "عنوان العيادة",
    headerNote: "ملاحظة ترويسة الوصفة (اختياري)",
    autoBackup: "تفعيل النسخ الاحتياطي المحلي التلقائي (الخطة 1)",
    backupPath: "مسار مجلد النسخ الاحتياطي",
    keepCount: "عدد النسخ المحفوظة",
    planNote:
      "تبقى جميع بياناتك الطبية محلية 100% على جهازك دون إنترنت. يمكنك تفعيل النسخ السحابي المشفر (الخطة 2) في أي وقت.",
    continueBtn: "متابعة",
    backBtn: "رجوع",
    finishBtn: "الدخول إلى لوحة التحكم",
    skipBtn: "تخطي",
  },
  en: {
    brandTitle: "Set up your clinic",
    brandSub: "Configure your medical workspace in 3 simple steps",
    step1: "General information",
    step2: "Contact details",
    step3: "Backup & Security",
    heading: "Let's get started",
    subHeading: "Complete your setup to access the dashboard",
    logoLabel: "Clinic logo (optional)",
    logoHint: "Click to upload (PNG, JPG)",
    doctorName: "Doctor Name",
    specialty: "Specialty",
    clinicName: "Clinic Name",
    phone: "Phone (Algeria)",
    address: "Clinic Address",
    headerNote: "Prescription header note (optional)",
    autoBackup: "Enable automatic local backup (Plan 1)",
    backupPath: "Local backup folder",
    keepCount: "Copies to keep",
    planNote:
      "Your medical records stay 100% local and offline on your machine. Encrypted AES-256-GCM cloud backups (Plan 2) can be run anytime.",
    continueBtn: "Continue",
    backBtn: "Back",
    finishBtn: "Go to Dashboard",
    skipBtn: "Skip",
  },
};

export const WelcomeWizard: React.FC<Props> = ({ profile }) => {
  const updateProfile = useUpdateDoctorProfile();
  const { completeOnboarding, notify } = useAppStore();

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [form, setForm] = useState<DoctorProfile>(profile);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const lang: Language = form.language ?? "fr";
  const c = COPY[lang] ?? COPY.fr;
  const isRtl = lang === "ar";

  const handleLangChange = (next: Language) => {
    setForm((prev) => ({ ...prev, language: next }));
    document.documentElement.dir = next === "ar" ? "rtl" : "ltr";
    document.documentElement.lang = next;
  };

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () =>
      setForm((prev) => ({ ...prev, logoBase64: String(reader.result ?? "") }));
    reader.readAsDataURL(file);
  };

  const validateStep1 = () => {
    const errs: Record<string, string> = {};
    const dErr = validateRequired(form.doctorName, c.doctorName, 2);
    if (dErr) errs.doctorName = dErr;
    const cErr = validateRequired(form.clinicName, c.clinicName, 2);
    if (cErr) errs.clinicName = cErr;
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const validateStep2 = () => {
    const errs: Record<string, string> = {};
    const pErr = validateAlgerianPhone(form.phone, false);
    if (pErr) errs.phone = pErr;
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleNext = () => {
    if (step === 1 && validateStep1()) setStep(2);
    else if (step === 2 && validateStep2()) setStep(3);
  };

  const handleFinish = async (e: React.FormEvent) => {
    e.preventDefault();
    await updateProfile.mutateAsync(form);
    completeOnboarding();
    notify("success", "Bienvenue dans Hakim !");
  };

  const steps = [
    { num: 1 as const, label: c.step1 },
    { num: 2 as const, label: c.step2 },
    { num: 3 as const, label: c.step3 },
  ];

  return (
    <div
      dir={isRtl ? "rtl" : "ltr"}
      className="min-h-screen flex flex-col lg:flex-row bg-slate-50 text-slate-900"
    >
      {/* Left/Start Form Canvas (subtle grid) */}
      <div
        className="flex-1 flex items-center justify-center p-6 sm:p-10 order-2 lg:order-1"
        style={{
          backgroundImage:
            "linear-gradient(to right, #e2e8f055 1px, transparent 1px), linear-gradient(to bottom, #e2e8f055 1px, transparent 1px)",
          backgroundSize: "28px 28px",
        }}
      >
        <div className="animate-modal-in w-full max-w-xl bg-white border border-slate-200 p-6 sm:p-8">
          <div className="flex items-start justify-between gap-4 mb-6">
            <div>
              <h1 className="text-xl font-extrabold text-slate-900">{c.heading}</h1>
              <p className="text-xs text-slate-500 mt-1">{c.subHeading}</p>
            </div>
            <button
              type="button"
              onClick={completeOnboarding}
              className="text-xs font-semibold text-slate-400 hover:text-slate-700 cursor-pointer"
            >
              {c.skipBtn}
            </button>
          </div>

          <form onSubmit={handleFinish} className="space-y-4">
            {step === 1 && (
              <>
                {/* Logo Dropzone */}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    {c.logoLabel}
                  </label>
                  <label className="flex flex-col items-center justify-center border border-dashed border-slate-300 bg-slate-50/70 hover:bg-slate-100/70 py-5 px-4 cursor-pointer transition">
                    {form.logoBase64 ? (
                      <div className="flex items-center gap-3">
                        <img
                          src={form.logoBase64}
                          alt="Logo"
                          className="w-12 h-12 object-contain border border-slate-200 bg-white"
                        />
                        <span className="text-xs font-semibold text-primary">
                          Changer le logo
                        </span>
                      </div>
                    ) : (
                      <>
                        <div className="w-9 h-9 bg-primary-soft border border-primary-border text-primary flex items-center justify-center mb-2">
                          <Upload className="w-4 h-4" />
                        </div>
                        <span className="text-xs font-semibold text-slate-700">{c.logoHint}</span>
                      </>
                    )}
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={handleLogoUpload}
                    />
                  </label>
                </div>

                {/* Doctor Name */}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    {c.doctorName} <span className="text-rose-500">*</span>
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 text-slate-400 absolute start-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={form.doctorName}
                      onChange={(e) => {
                        setForm({ ...form, doctorName: e.target.value });
                        if (errors.doctorName) setErrors((p) => ({ ...p, doctorName: "" }));
                      }}
                      className={`w-full ps-9 pe-3 py-2 border text-xs focus:outline-none ${
                        errors.doctorName
                          ? "border-rose-500 bg-rose-50/40"
                          : "border-slate-200 focus:border-primary"
                      }`}
                    />
                  </div>
                  {errors.doctorName && (
                    <p className="text-[11px] font-medium text-rose-600 mt-1">
                      {errors.doctorName}
                    </p>
                  )}
                </div>

                {/* Clinic Name & Specialty */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      {c.clinicName} <span className="text-rose-500">*</span>
                    </label>
                    <div className="relative">
                      <Building2 className="w-4 h-4 text-slate-400 absolute start-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={form.clinicName}
                        onChange={(e) => {
                          setForm({ ...form, clinicName: e.target.value });
                          if (errors.clinicName) setErrors((p) => ({ ...p, clinicName: "" }));
                        }}
                        className={`w-full ps-9 pe-3 py-2 border text-xs focus:outline-none ${
                          errors.clinicName
                            ? "border-rose-500 bg-rose-50/40"
                            : "border-slate-200 focus:border-primary"
                        }`}
                      />
                    </div>
                    {errors.clinicName && (
                      <p className="text-[11px] font-medium text-rose-600 mt-1">
                        {errors.clinicName}
                      </p>
                    )}
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      {c.specialty}
                    </label>
                    <div className="relative">
                      <Stethoscope className="w-4 h-4 text-slate-400 absolute start-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={form.specialty}
                        onChange={(e) => setForm({ ...form, specialty: e.target.value })}
                        className="w-full ps-9 pe-3 py-2 border border-slate-200 text-xs focus:outline-none focus:border-primary"
                      />
                    </div>
                  </div>
                </div>
              </>
            )}

            {step === 2 && (
              <>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    {c.phone}
                  </label>
                  <div className="relative">
                    <Phone className="w-4 h-4 text-slate-400 absolute start-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={form.phone}
                      placeholder="0550 12 34 56"
                      onChange={(e) => {
                        setForm({ ...form, phone: e.target.value });
                        if (errors.phone) setErrors((p) => ({ ...p, phone: "" }));
                      }}
                      className={`w-full ps-9 pe-3 py-2 border text-xs focus:outline-none ${
                        errors.phone
                          ? "border-rose-500 bg-rose-50/40"
                          : "border-slate-200 focus:border-primary"
                      }`}
                    />
                  </div>
                  {errors.phone && (
                    <p className="text-[11px] font-medium text-rose-600 mt-1">{errors.phone}</p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    {c.address}
                  </label>
                  <div className="relative">
                    <MapPin className="w-4 h-4 text-slate-400 absolute start-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={form.address}
                      onChange={(e) => setForm({ ...form, address: e.target.value })}
                      className="w-full ps-9 pe-3 py-2 border border-slate-200 text-xs focus:outline-none focus:border-primary"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    {c.headerNote}
                  </label>
                  <input
                    type="text"
                    value={form.headerNote}
                    onChange={(e) => setForm({ ...form, headerNote: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 text-xs focus:outline-none focus:border-primary"
                  />
                </div>
              </>
            )}

            {step === 3 && (
              <>
                <div className="p-3.5 bg-primary-soft border border-primary-border flex items-start gap-2.5">
                  <ShieldCheck className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                  <p className="text-xs text-foreground leading-relaxed">{c.planNote}</p>
                </div>

                <label className="flex items-center gap-2.5 text-xs font-semibold text-slate-800 cursor-pointer pt-1">
                  <input
                    type="checkbox"
                    checked={form.autoBackupEnabled}
                    onChange={(e) => setForm({ ...form, autoBackupEnabled: e.target.checked })}
                  />
                  {c.autoBackup}
                </label>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      {c.backupPath}
                    </label>
                    <div className="relative">
                      <HardDriveDownload className="w-4 h-4 text-slate-400 absolute start-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={form.autoBackupPath}
                        onChange={(e) => setForm({ ...form, autoBackupPath: e.target.value })}
                        className="w-full ps-9 pe-3 py-2 border border-slate-200 text-xs focus:outline-none focus:border-primary"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      {c.keepCount}
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={50}
                      value={form.autoBackupKeepCount}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          autoBackupKeepCount: parseInt(e.target.value, 10) || 7,
                        })
                      }
                      className="w-full px-3 py-2 border border-slate-200 text-xs focus:outline-none focus:border-primary"
                    />
                  </div>
                </div>
              </>
            )}

            {/* Navigation Buttons */}
            <div className="flex items-center justify-between pt-4 border-t border-slate-100">
              {step > 1 ? (
                <button
                  type="button"
                  onClick={() => setStep((s) => (s === 3 ? 2 : 1))}
                  className="inline-flex items-center gap-1.5 px-4 py-2 border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  {c.backBtn}
                </button>
              ) : (
                <span />
              )}

              {step < 3 ? (
                <button
                  type="button"
                  onClick={handleNext}
                  className="inline-flex items-center gap-2 px-5 py-2 bg-primary text-white text-xs font-semibold hover:bg-primary-hover cursor-pointer"
                >
                  {c.continueBtn}
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              ) : (
                <button
                  type="submit"
                  disabled={updateProfile.isPending}
                  className="inline-flex items-center gap-2 px-5 py-2 bg-primary text-white text-xs font-semibold hover:bg-primary-hover disabled:opacity-50 cursor-pointer"
                >
                  <Check className="w-3.5 h-3.5" />
                  {c.finishBtn}
                </button>
              )}
            </div>
          </form>
        </div>
      </div>

      {/* Right/End Blue Stepper Sidebar */}
      <aside className="w-full lg:w-[360px] shrink-0 bg-primary text-white p-6 sm:p-8 flex flex-col justify-between order-1 lg:order-2">
        <div>
          <div className="flex items-center justify-between gap-3 pb-8">
            <div className="flex items-center gap-2.5">
              <div className="bg-white p-1 border border-white/25 shrink-0">
                <TbibLogo size="sm" />
              </div>
              <span className="text-base font-extrabold tracking-tight">Hakim</span>
            </div>

            <div className="inline-flex items-center border border-white/25 bg-primary-deep/60 text-[11px] font-bold">
              <Globe className="w-3.5 h-3.5 mx-2 text-primary-foreground/85" />
              {(["fr", "ar", "en"] as Language[]).map((l) => (
                <button
                  key={l}
                  type="button"
                  onClick={() => handleLangChange(l)}
                  className={`px-2 py-1 uppercase cursor-pointer border-s border-white/20 ${
                    lang === l ? "bg-white text-primary" : "text-primary-foreground/85 hover:bg-primary-soft0/40"
                  }`}
                >
                  {l}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1 mb-8">
            <h2 className="text-lg font-extrabold">{c.brandTitle}</h2>
            <p className="text-xs text-primary-foreground/85">{c.brandSub}</p>
          </div>

          <div className="space-y-6">
            {steps.map((s, idx) => {
              const isActive = step === s.num;
              const isDone = step > s.num;
              return (
                <div key={s.num} className="relative flex items-center gap-3.5">
                  {idx < steps.length - 1 && (
                    <div className="absolute start-4 top-8 w-px h-6 bg-primary-foreground/30" />
                  )}
                  <div
                    className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-extrabold shrink-0 transition ${
                      isActive
                        ? "bg-white text-primary"
                        : isDone
                        ? "bg-emerald-400 text-slate-900"
                        : "bg-primary-soft0/60 text-primary-foreground/85 border border-primary-foreground/30"
                    }`}
                  >
                    {isDone ? <Check className="w-4 h-4" /> : s.num}
                  </div>
                  <span
                    className={`text-sm font-semibold ${
                      isActive ? "text-white" : "text-primary-foreground/80"
                    }`}
                  >
                    {s.label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        <p className="text-[11px] text-primary-foreground/80 pt-8 hidden lg:block">
          Offline-First • SQLite • AES-256-GCM
        </p>
      </aside>
    </div>
  );
};
