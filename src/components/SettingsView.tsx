import React, { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Edit3, Plus, Star, Trash2 } from "lucide-react";
import { tbibApi } from "../api/tbibApi";
import {
  tbibKeys,
  usePrescriptionTemplates,
  useProcedureTypes,
  useUpdateDoctorProfile,
} from "../hooks/useTbibQueries";
import { useAppStore } from "../store/useAppStore";
import type {
  DoctorProfile,
  Language,
  MedicationItem,
  PrescriptionTemplate,
} from "../types";
import { validateAlgerianPhone, validateRequired } from "../utils/validation";

interface Props {
  profile: DoctorProfile;
  t: Record<string, string>;
}

export const SettingsView: React.FC<Props> = ({ profile, t }) => {
  const qc = useQueryClient();
  const notify = useAppStore((s) => s.notify);
  const reopenOnboarding = useAppStore((s) => s.reopenOnboarding);
  const { data: procTypes = [] } = useProcedureTypes();
  const { data: templates = [] } = usePrescriptionTemplates();
  const updateProfile = useUpdateDoctorProfile();

  const [form, setForm] = useState<DoctorProfile>(profile);
  const [newProcName, setNewProcName] = useState("");
  const [newProcCat, setNewProcCat] = useState("");

  const [editingTplId, setEditingTplId] = useState<string | undefined>(undefined);
  const [tplTitle, setTplTitle] = useState("");
  const [tplMeds, setTplMeds] = useState<MedicationItem[]>([
    { name: "", dosage: "", frequency: "", duration: "", instructions: "" },
  ]);
  const [tplNotes, setTplNotes] = useState("");
  const [tplIsDefault, setTplIsDefault] = useState(false);
  const [savedBanner, setSavedBanner] = useState(false);
  const [profileErrors, setProfileErrors] = useState<Record<string, string>>({});
  const [procError, setProcError] = useState("");
  const [tplError, setTplError] = useState("");

  useEffect(() => {
    setForm(profile);
  }, [profile]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    const errs: Record<string, string> = {};
    const docErr = validateRequired(form.doctorName, "Le nom du médecin", 2);
    if (docErr) errs.doctorName = docErr;
    const phoneErr = validateAlgerianPhone(form.phone, false);
    if (phoneErr) errs.phone = phoneErr;
    setProfileErrors(errs);
    if (Object.keys(errs).length > 0) return;

    await updateProfile.mutateAsync(form);
    setSavedBanner(true);
    notify("success", "Profil clinique enregistré.");
    setTimeout(() => setSavedBanner(false), 2500);
  };

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setForm({ ...form, logoBase64: String(reader.result ?? "") });
    reader.readAsDataURL(file);
  };

  const handleAddProcType = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newProcName.trim()) {
      setProcError("Le nom de l'acte est requis.");
      return;
    }
    setProcError("");
    await tbibApi.saveProcedureType({
      name: newProcName.trim(),
      category: newProcCat.trim() || "Général",
      defaultDescription: "",
      isActive: true,
    });
    setNewProcName("");
    setNewProcCat("");
    qc.invalidateQueries({ queryKey: tbibKeys.procedureTypes });
    notify("success", "Type d'acte ajouté.");
  };

  const handleAddTemplate = async (e: React.FormEvent) => {
    e.preventDefault();
    const validMeds = tplMeds.filter((m) => m.name.trim() !== "");
    if (!tplTitle.trim()) {
      setTplError("Le nom du modèle est requis.");
      return;
    }
    if (validMeds.length === 0) {
      setTplError("Ajoutez au moins un médicament.");
      return;
    }
    setTplError("");
    await tbibApi.savePrescriptionTemplate({
      id: editingTplId,
      title: tplTitle.trim(),
      specialtyTag: form.specialty,
      medications: validMeds,
      notes: tplNotes.trim(),
      isDefault: tplIsDefault,
    });
    setEditingTplId(undefined);
    setTplTitle("");
    setTplMeds([{ name: "", dosage: "", frequency: "", duration: "", instructions: "" }]);
    setTplNotes("");
    setTplIsDefault(false);
    qc.invalidateQueries({ queryKey: tbibKeys.templates });
    notify("success", "Modèle d'ordonnance enregistré.");
  };

  const startEditTemplate = (tpl: PrescriptionTemplate) => {
    setEditingTplId(tpl.id);
    setTplTitle(tpl.title);
    setTplMeds(
      tpl.medications.length > 0
        ? JSON.parse(JSON.stringify(tpl.medications))
        : [{ name: "", dosage: "", frequency: "", duration: "", instructions: "" }]
    );
    setTplNotes(tpl.notes);
    setTplIsDefault(tpl.isDefault);
  };

  const handleSetDefaultTemplate = async (tpl: PrescriptionTemplate) => {
    await tbibApi.savePrescriptionTemplate({
      id: tpl.id,
      title: tpl.title,
      specialtyTag: tpl.specialtyTag,
      medications: tpl.medications,
      notes: tpl.notes,
      isDefault: true,
    });
    qc.invalidateQueries({ queryKey: tbibKeys.templates });
    notify("success", `« ${tpl.title} » défini par défaut.`);
  };

  return (
    <div className="space-y-6">
      {/* DentDz-style Clinic Header + Blue Plan Banner */}
      <div className="bg-white border border-slate-200 p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-full bg-primary text-white font-extrabold text-base flex items-center justify-center shrink-0">
            {form.doctorName.slice(0, 2).toUpperCase()}
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-900">{form.doctorName}</h3>
            <p className="text-xs text-slate-500">{form.specialty} • {form.clinicName}</p>
          </div>
        </div>
        {savedBanner && (
          <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-1">
            Enregistré ✓
          </span>
        )}
      </div>

      <div className="bg-primary text-white p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-sm font-bold">{t.offlineReady}</p>
          <p className="text-xs text-primary-foreground/85 mt-0.5">{t.cloudBackupReady} — SQLite local + AES-256-GCM</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={reopenOnboarding}
            className="bg-primary-hover hover:bg-primary-deep border border-primary-foreground/30 text-white px-3 py-1.5 text-xs font-semibold cursor-pointer"
          >
            Assistant d'accueil
          </button>
          <span className="bg-white text-primary px-3.5 py-1.5 text-xs font-bold">
            Actif
          </span>
        </div>
      </div>

      {/* Doctor / Clinic Profile */}
      <form
        onSubmit={handleSaveProfile}
        className="bg-white border border-slate-200 p-6  space-y-4"
      >
        <div className="flex items-center justify-between border-b border-slate-200 pb-3">
          <h3 className="text-base font-bold text-slate-900">Détails de la Clinique & En-tête d'impression</h3>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Nom du médecin *</label>
            <input
              type="text"
              value={form.doctorName}
              onChange={(e) => {
                setForm({ ...form, doctorName: e.target.value });
                if (profileErrors.doctorName) setProfileErrors((p) => ({ ...p, doctorName: "" }));
              }}
              className={`w-full px-3.5 py-2 rounded-none border text-sm ${
                profileErrors.doctorName ? "border-rose-500 bg-rose-50/40" : "border-slate-200"
              }`}
            />
            {profileErrors.doctorName && (
              <p className="text-[11px] font-medium text-rose-600 mt-1">{profileErrors.doctorName}</p>
            )}
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Spécialité</label>
            <input
              type="text"
              value={form.specialty}
              onChange={(e) => setForm({ ...form, specialty: e.target.value })}
              className="w-full px-3.5 py-2 rounded-none border border-slate-200 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Nom du cabinet</label>
            <input
              type="text"
              value={form.clinicName}
              onChange={(e) => setForm({ ...form, clinicName: e.target.value })}
              className="w-full px-3.5 py-2 rounded-none border border-slate-200 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">{t.phone}</label>
            <input
              type="text"
              value={form.phone}
              onChange={(e) => {
                setForm({ ...form, phone: e.target.value });
                if (profileErrors.phone) setProfileErrors((p) => ({ ...p, phone: "" }));
              }}
              placeholder="0550 12 34 56"
              className={`w-full px-3.5 py-2 rounded-none border text-sm ${
                profileErrors.phone ? "border-rose-500 bg-rose-50/40" : "border-slate-200"
              }`}
            />
            {profileErrors.phone && (
              <p className="text-[11px] font-medium text-rose-600 mt-1">{profileErrors.phone}</p>
            )}
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">{t.address}</label>
            <input
              type="text"
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              className="w-full px-3.5 py-2 rounded-none border border-slate-200 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Langue de l'interface</label>
            <select
              value={form.language}
              onChange={(e) => setForm({ ...form, language: e.target.value as Language })}
              className="w-full px-3.5 py-2 rounded-none border border-slate-200 text-sm bg-white"
            >
              <option value="fr">Français (LTR)</option>
              <option value="ar">العربية (RTL)</option>
              <option value="en">English (LTR)</option>
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
          <div className="flex items-center gap-3">
            {form.logoBase64 && (
              <img
                src={form.logoBase64}
                alt="Logo"
                className="w-10 h-10 object-contain border border-slate-200 bg-slate-50"
              />
            )}
            <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-none border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer">
              Logo du cabinet (optionnel)
              <input type="file" accept="image/*" className="hidden" onChange={handleLogoUpload} />
            </label>
            {form.logoBase64 && (
              <button
                type="button"
                onClick={() => setForm({ ...form, logoBase64: null })}
                className="text-xs font-semibold text-rose-600 hover:underline cursor-pointer"
              >
                Retirer
              </button>
            )}
          </div>

          <button
            type="submit"
            className="px-5 py-2 rounded-none bg-primary text-white text-sm font-semibold hover:bg-primary-hover cursor-pointer"
          >
            {t.save}
          </button>
        </div>
      </form>

      {/* Custom Procedure Types */}
      <div className="bg-white rounded-none border border-slate-200/90 p-6  space-y-4">
        <h3 className="text-base font-bold text-slate-900">{t.procedureTypes}</h3>
        <form onSubmit={handleAddProcType} className="space-y-1.5">
          <div className="flex flex-wrap gap-2">
            <input
              type="text"
              value={newProcName}
              onChange={(e) => {
                setNewProcName(e.target.value);
                if (procError) setProcError("");
              }}
              placeholder="Ex: Fibroscopie, Extraction dentaire..."
              className={`flex-1 min-w-[200px] px-3.5 py-2 rounded-none border text-sm ${
                procError ? "border-rose-500 bg-rose-50/40" : "border-slate-200"
              }`}
            />
            <input
              type="text"
              value={newProcCat}
              onChange={(e) => setNewProcCat(e.target.value)}
              placeholder="Catégorie (ex: Dentaire)"
              className="w-48 px-3.5 py-2 rounded-none border border-slate-200 text-sm"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-none bg-primary text-white text-xs font-semibold hover:bg-primary-hover cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Ajouter
            </button>
          </div>
          {procError && <p className="text-[11px] font-medium text-rose-600">{procError}</p>}
        </form>

        <div className="flex flex-wrap gap-2">
          {procTypes.map((pt) => (
            <div
              key={pt.id}
              className="inline-flex items-center gap-2 px-3 py-1.5 rounded-none bg-slate-50 border border-slate-200 text-xs"
            >
              <span className="font-semibold text-slate-800">{pt.name}</span>
              <span className="text-slate-400">({pt.category})</span>
              <button
                onClick={async () => {
                  await tbibApi.deleteProcedureType(pt.id);
                  qc.invalidateQueries({ queryKey: tbibKeys.procedureTypes });
                }}
                className="text-slate-400 hover:text-red-600 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Prescription Templates */}
      <div className="bg-white rounded-none border border-slate-200/90 p-6  space-y-4">
        <h3 className="text-base font-bold text-slate-900">{t.templates}</h3>

        <div className="space-y-2">
          {templates.map((tpl) => (
            <div
              key={tpl.id}
              className="p-3.5 rounded-none bg-slate-50 border border-slate-200 flex items-center justify-between gap-3"
            >
              <div>
                <div className="flex items-center gap-2">
                  <p className="text-sm font-bold text-slate-900">{tpl.title}</p>
                  {tpl.isDefault && (
                    <span className="px-2 py-0.5 text-[10px] font-bold bg-primary-soft text-primary border border-primary-border">
                      Par défaut
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-500 mt-0.5">
                  {tpl.medications.map((m) => m.name).join(" • ")}
                </p>
              </div>
              <div className="flex items-center gap-1.5">
                {!tpl.isDefault && (
                  <button
                    type="button"
                    onClick={() => handleSetDefaultTemplate(tpl)}
                    title="Définir par défaut"
                    className="p-1.5 text-slate-400 hover:text-amber-500 cursor-pointer"
                  >
                    <Star className="w-4 h-4" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => startEditTemplate(tpl)}
                  title="Modifier ce modèle"
                  className="p-1.5 text-slate-400 hover:text-primary cursor-pointer"
                >
                  <Edit3 className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    await tbibApi.deletePrescriptionTemplate(tpl.id);
                    qc.invalidateQueries({ queryKey: tbibKeys.templates });
                  }}
                  className="p-1.5 text-slate-400 hover:text-red-600 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>

        <form onSubmit={handleAddTemplate} className="pt-3 border-t border-slate-100 space-y-3">
          <div className="flex items-center justify-between">
            <p className="text-xs font-bold text-slate-700">
              {editingTplId ? "Modifier le modèle d'ordonnance" : "Nouveau modèle d'ordonnance"}
            </p>
            {editingTplId && (
              <button
                type="button"
                onClick={() => {
                  setEditingTplId(undefined);
                  setTplTitle("");
                  setTplMeds([{ name: "", dosage: "", frequency: "", duration: "", instructions: "" }]);
                  setTplNotes("");
                  setTplIsDefault(false);
                }}
                className="text-xs text-slate-500 hover:underline cursor-pointer"
              >
                Annuler la modification
              </button>
            )}
          </div>
          <input
            type="text"
            value={tplTitle}
            onChange={(e) => {
              setTplTitle(e.target.value);
              if (tplError) setTplError("");
            }}
            placeholder="Nom du modèle (ex: Angine bactérienne)"
            className={`w-full px-3.5 py-2 rounded-none border text-sm ${
              tplError ? "border-rose-500 bg-rose-50/40" : "border-slate-200"
            }`}
          />
          {tplError && <p className="text-[11px] font-medium text-rose-600">{tplError}</p>}
          {tplMeds.map((m, idx) => (
            <div key={idx} className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <input
                className="px-2.5 py-1.5 rounded-none border border-slate-200 text-xs"
                placeholder="Médicament"
                value={m.name}
                onChange={(e) => {
                  const copy = [...tplMeds];
                  copy[idx].name = e.target.value;
                  setTplMeds(copy);
                }}
              />
              <input
                className="px-2.5 py-1.5 rounded-none border border-slate-200 text-xs"
                placeholder="Dosage"
                value={m.dosage}
                onChange={(e) => {
                  const copy = [...tplMeds];
                  copy[idx].dosage = e.target.value;
                  setTplMeds(copy);
                }}
              />
              <input
                className="px-2.5 py-1.5 rounded-none border border-slate-200 text-xs"
                placeholder="Fréquence"
                value={m.frequency}
                onChange={(e) => {
                  const copy = [...tplMeds];
                  copy[idx].frequency = e.target.value;
                  setTplMeds(copy);
                }}
              />
              <input
                className="px-2.5 py-1.5 rounded-none border border-slate-200 text-xs"
                placeholder="Durée"
                value={m.duration}
                onChange={(e) => {
                  const copy = [...tplMeds];
                  copy[idx].duration = e.target.value;
                  setTplMeds(copy);
                }}
              />
            </div>
          ))}
          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={() =>
                setTplMeds([
                  ...tplMeds,
                  { name: "", dosage: "", frequency: "", duration: "", instructions: "" },
                ])
              }
              className="text-xs font-semibold text-primary hover:underline cursor-pointer"
            >
              + Ajouter médicament
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-none bg-primary text-white text-xs font-semibold hover:bg-primary-hover cursor-pointer"
            >
              Enregistrer le modèle
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
