import React, { useEffect, useState } from "react";
import {
  ArrowLeft,
  Calendar,
  Edit3,
  FilePlus2,
  Paperclip,
  Pill,
  Plus,
  Printer,
  Stethoscope,
  Trash2,
} from "lucide-react";
import { tbibApi } from "../api/tbibApi";
import {
  useAddProcedureResult,
  useAttachments,
  useCreatePrescription,
  useCreateProcedure,
  useCreateVisit,
  useDeletePatient,
  useDeleteVisit,
  usePatient,
  usePrescriptions,
  usePrescriptionTemplates,
  useProcedures,
  useProcedureTypes,
  useSaveAttachment,
  useUpdateVisit,
  useVisits,
} from "../hooks/useTbibQueries";
import { useAppStore } from "../store/useAppStore";
import type {
  Attachment,
  DoctorProfile,
  MedicationItem,
  Patient,
  Prescription,
} from "../types";
import { computePatientAgeLabel, PrescriptionPrintModal } from "./PrescriptionPrintModal";
import { ConfirmModal } from "./ConfirmModal";

interface Props {
  patientId: string;
  initialVisitId?: string;
  profile: DoctorProfile;
  t: Record<string, string>;
  onBack: () => void;
  onEditPatient: (p: Patient) => void;
}

export const PatientProfileView: React.FC<Props> = ({
  patientId,
  initialVisitId,
  profile,
  t,
  onBack,
  onEditPatient,
}) => {
  const notify = useAppStore((s) => s.notify);

  const { data: patient } = usePatient(patientId);
  const { data: visits = [] } = useVisits(patientId);
  const { data: procedures = [] } = useProcedures(patientId);
  const { data: prescriptions = [] } = usePrescriptions(patientId);
  const { data: attachments = [] } = useAttachments(patientId);
  const { data: allProcTypes = [] } = useProcedureTypes();
  const { data: templates = [] } = usePrescriptionTemplates();

  const procTypes = allProcTypes.filter((x) => x.isActive);

  const createVisit = useCreateVisit();
  const updateVisit = useUpdateVisit();
  const deleteVisit = useDeleteVisit();
  const deletePatient = useDeletePatient();
  const createProcedure = useCreateProcedure();
  const addProcedureResult = useAddProcedureResult();
  const createPrescription = useCreatePrescription();
  const saveAttachment = useSaveAttachment();

  const [selectedVisitId, setSelectedVisitId] = useState<string | null>(initialVisitId ?? null);

  // Active sub-forms inside the selected visit
  const [showProcForm, setShowProcForm] = useState(false);
  const [procTypeId, setProcTypeId] = useState("");
  const [procCustomName, setProcCustomName] = useState("");
  const [procDetails, setProcDetails] = useState("");

  const [showRxForm, setShowRxForm] = useState(false);
  const [rxTitle, setRxTitle] = useState("Ordonnance Médicale");
  const [rxTemplateId, setRxTemplateId] = useState("");
  const [rxMeds, setRxMeds] = useState<MedicationItem[]>([
    { name: "", dosage: "", frequency: "", duration: "", instructions: "" },
  ]);
  const [rxNotes, setRxNotes] = useState("");

  const [resultModalProcId, setResultModalProcId] = useState<string | null>(null);
  const [resultText, setResultText] = useState("");
  const [resultFile, setResultFile] = useState<{
    fileName: string;
    mimeType: string;
    dataBase64: string;
  } | null>(null);
  const [rxError, setRxError] = useState("");
  const [resultError, setResultError] = useState("");
  const [printRx, setPrintRx] = useState<Prescription | null>(null);
  const [previewAtt, setPreviewAtt] = useState<{ att: Attachment; dataUrl: string } | null>(null);
  const [noteSavedBadge, setNoteSavedBadge] = useState(false);
  const [confirmState, setConfirmState] = useState<
    | { type: "visit"; visitId: string }
    | { type: "patient" }
    | null
  >(null);

  useEffect(() => {
    if (!selectedVisitId && visits.length > 0) {
      setSelectedVisitId(visits[0].id);
    }
  }, [visits, selectedVisitId]);

  const selectedVisit = visits.find((v) => v.id === selectedVisitId) ?? null;

  const handleNewVisit = async () => {
    const v = await createVisit.mutateAsync({ patientId });
    setSelectedVisitId(v.id);
    notify("success", "Nouvelle visite créée.");
  };

  const handleDeleteVisit = (visitId: string) => {
    setConfirmState({ type: "visit", visitId });
  };

  const handleDeletePatient = () => {
    if (!patient) return;
    setConfirmState({ type: "patient" });
  };

  const executeConfirm = async () => {
    if (!confirmState) return;
    if (confirmState.type === "visit") {
      await deleteVisit.mutateAsync(confirmState.visitId);
      if (selectedVisitId === confirmState.visitId) setSelectedVisitId(null);
      notify("info", "Visite supprimée.");
    } else if (confirmState.type === "patient" && patient) {
      await deletePatient.mutateAsync(patient.id);
      notify("info", `Dossier de ${patient.fullName} supprimé.`);
      onBack();
    }
    setConfirmState(null);
  };

  const handleSaveVisitNote = async (visitId: string, note: string, visitDate: string) => {
    await updateVisit.mutateAsync({ id: visitId, visitDate, note });
    setNoteSavedBadge(true);
    setTimeout(() => setNoteSavedBadge(false), 1800);
  };

  const handleAddProcedure = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedVisit) return;
    const chosenType = procTypes.find((pt) => pt.id === procTypeId);
    const name = procCustomName.trim() || chosenType?.name || "Consultation";
    await createProcedure.mutateAsync({
      visitId: selectedVisit.id,
      patientId,
      procedureTypeId: chosenType?.id ?? null,
      procedureTypeName: name,
      details: procDetails.trim(),
    });
    setProcDetails("");
    setProcCustomName("");
    setShowProcForm(false);
    notify("success", `Acte « ${name} » enregistré.`);
  };

  const handleAddResult = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resultModalProcId) return;
    if (!resultText.trim() && !resultFile) {
      setResultError("Saisissez un résultat texte ou joignez un fichier PDF/image.");
      return;
    }
    setResultError("");
    let attachmentId: string | null = null;
    if (resultFile) {
      const savedAtt = await saveAttachment.mutateAsync({
        patientId,
        visitId: selectedVisit?.id ?? null,
        procedureId: resultModalProcId,
        fileName: resultFile.fileName,
        mimeType: resultFile.mimeType,
        dataBase64: resultFile.dataBase64,
      });
      attachmentId = savedAtt.id;
    }
    await addProcedureResult.mutateAsync({
      procedureId: resultModalProcId,
      resultText: resultText.trim() || (resultFile ? `Fichier joint : ${resultFile.fileName}` : ""),
      attachmentId,
    });
    setResultText("");
    setResultFile(null);
    setResultModalProcId(null);
    notify("success", "Résultat ajouté à l'historique.");
  };

  const handleApplyTemplate = (tplId: string) => {
    setRxTemplateId(tplId);
    const tpl = templates.find((x) => x.id === tplId);
    if (tpl) {
      setRxTitle(tpl.title);
      setRxMeds(JSON.parse(JSON.stringify(tpl.medications)));
      setRxNotes(tpl.notes);
    }
  };

  const handleAddPrescription = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedVisit) return;
    const validMeds = rxMeds.filter((m) => m.name.trim() !== "");
    if (!rxTitle.trim()) {
      setRxError("Le titre de l'ordonnance est requis.");
      return;
    }
    if (validMeds.length === 0) {
      setRxError("Ajoutez au moins un médicament avec son nom.");
      return;
    }
    setRxError("");
    await createPrescription.mutateAsync({
      visitId: selectedVisit.id,
      patientId,
      templateId: rxTemplateId || null,
      title: rxTitle.trim() || "Ordonnance",
      medications: validMeds,
      notes: rxNotes.trim(),
    });
    setShowRxForm(false);
    setRxMeds([{ name: "", dosage: "", frequency: "", duration: "", instructions: "" }]);
    setRxNotes("");
    notify("success", "Ordonnance enregistrée.");
  };

  const handleUploadAttachment = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      const result = String(reader.result ?? "");
      const base64 = result.includes(",") ? result.split(",")[1] : result;
      try {
        await saveAttachment.mutateAsync({
          patientId,
          visitId: selectedVisit?.id ?? null,
          fileName: file.name,
          mimeType: file.type || "application/octet-stream",
          dataBase64: base64,
        });
        notify("success", `Pièce jointe « ${file.name} » ajoutée.`);
      } catch (err) {
        notify("error", String(err));
      }
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  };

  const handleOpenAttachment = async (att: Attachment) => {
    const b64 = await tbibApi.readAttachmentBase64(att.id);
    if (!b64) return;
    setPreviewAtt({ att, dataUrl: `data:${att.mimeType};base64,${b64}` });
  };

  if (!patient) return null;

  const ageLabel = computePatientAgeLabel(patient, t.yearsOld);
  const visitProcedures = procedures.filter((p) => p.visitId === selectedVisit?.id);
  const visitPrescriptions = prescriptions.filter((r) => r.visitId === selectedVisit?.id);
  const visitAttachments = attachments.filter((a) => !selectedVisit || a.visitId === selectedVisit.id || !a.visitId);

  return (
    <div className="space-y-6">
      {/* Patient Header */}
      <div className="bg-white rounded-none border border-slate-200/90 p-5  flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <button
            onClick={onBack}
            className="p-2 rounded-none border border-slate-200 text-slate-600 hover:bg-slate-50 transition cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <div className="flex items-center gap-2.5">
              <h2 className="text-xl font-extrabold text-slate-900">{patient.fullName}</h2>
              {ageLabel && (
                <span className="px-2.5 py-0.5 text-xs font-semibold bg-primary-soft text-primary border border-primary-border">
                  {ageLabel}
                  {patient.isBirthYearEstimated ? ` (${t.estimatedAge})` : ""}
                </span>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500 mt-1">
              {patient.phone && <span>📞 {patient.phone}</span>}
              {patient.address && <span>📍 {patient.address}</span>}
              {patient.notes && <span className="text-amber-700">⚠ {patient.notes}</span>}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => onEditPatient(patient)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-none border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition cursor-pointer"
          >
            <Edit3 className="w-3.5 h-3.5" />
            Modifier
          </button>
          <button
            onClick={handleDeletePatient}
            title="Supprimer le patient"
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-none border border-slate-200 text-xs font-semibold text-rose-600 hover:bg-rose-50 hover:border-rose-200 transition cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={handleNewVisit}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-none bg-primary text-white text-xs font-semibold hover:bg-primary-hover transition cursor-pointer "
          >
            <Plus className="w-4 h-4" />
            {t.newVisit}
          </button>
        </div>
      </div>

      {/* Main 2-column Timeline + Visit Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Visit Timeline */}
        <div className="lg:col-span-4 bg-white rounded-none border border-slate-200/90 p-5  space-y-3 h-fit">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900">{t.visits} ({visits.length})</h3>
          </div>
          {visits.length === 0 ? (
            <p className="text-xs text-slate-400 py-6 text-center">{t.noVisitsYet}</p>
          ) : (
            <div className="space-y-2">
              {visits.map((v) => {
                const active = v.id === selectedVisit?.id;
                return (
                  <button
                    key={v.id}
                    onClick={() => setSelectedVisitId(v.id)}
                    className={`w-full text-start p-3.5 rounded-none border transition cursor-pointer ${
                      active
                        ? "border-primary bg-primary-soft "
                        : "border-slate-100 hover:border-slate-200 hover:bg-slate-50"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-900">
                        <Calendar className="w-3.5 h-3.5 text-primary" />
                        {v.visitDate}
                      </span>
                      <span className="text-[11px] text-slate-500">
                        {v.proceduresCount ?? 0} actes • {v.prescriptionsCount ?? 0} ord.
                      </span>
                    </div>
                    {v.note && (
                      <p className="text-xs text-slate-600 mt-1.5 line-clamp-2">{v.note}</p>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Right: Active Visit Workspace */}
        <div className="lg:col-span-8 space-y-5">
          {!selectedVisit ? (
            <div className="bg-white rounded-none border border-slate-200/90 p-10 text-center">
              <p className="text-sm text-slate-500 mb-4">{t.noVisitsYet}</p>
              <button
                onClick={handleNewVisit}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-none bg-primary text-white text-sm font-semibold hover:bg-primary-hover cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                {t.newVisit}
              </button>
            </div>
          ) : (
            <>
              {/* Visit Date + Optional Note */}
              <div className="bg-white rounded-none border border-slate-200/90 p-5  space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <label className="text-xs font-semibold text-slate-600">{t.visitDate}</label>
                    <input
                      type="date"
                      value={selectedVisit.visitDate}
                      onChange={(e) =>
                        handleSaveVisitNote(selectedVisit.id, selectedVisit.note, e.target.value)
                      }
                      className="px-3 py-1.5 rounded-none border border-slate-200 text-xs font-semibold text-slate-800"
                    />
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      onClick={() => setShowProcForm((v) => !v)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-none bg-amber-50 text-amber-700 border border-amber-200 text-xs font-semibold hover:bg-amber-100 transition cursor-pointer"
                    >
                      <Stethoscope className="w-3.5 h-3.5" />
                      {t.addProcedure}
                    </button>
                    <button
                      onClick={() => {
                        const next = !showRxForm;
                        setShowRxForm(next);
                        if (next && rxMeds.every((m) => !m.name.trim())) {
                          const def = templates.find((tpl) => tpl.isDefault);
                          if (def) handleApplyTemplate(def.id);
                        }
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-none bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-semibold hover:bg-emerald-100 transition cursor-pointer"
                    >
                      <Pill className="w-3.5 h-3.5" />
                      {t.addPrescription}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteVisit(selectedVisit.id)}
                      title="Supprimer cette visite"
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-none border border-slate-200 text-xs font-semibold text-rose-600 hover:bg-rose-50 hover:border-rose-200 transition cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                    <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-none bg-slate-100 text-slate-700 border border-slate-200 text-xs font-semibold hover:bg-slate-200/70 transition cursor-pointer">
                      <Paperclip className="w-3.5 h-3.5" />
                      {t.addAttachment}
                      <input
                        type="file"
                        accept=".pdf,image/png,image/jpeg,image/webp"
                        className="hidden"
                        onChange={handleUploadAttachment}
                      />
                    </label>
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-xs font-semibold text-slate-600">
                      {t.visitNote}
                    </label>
                    {noteSavedBadge && (
                      <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 animate-view-in">
                        Sauvegardé ✓
                      </span>
                    )}
                  </div>
                  <textarea
                    rows={2}
                    defaultValue={selectedVisit.note}
                    key={selectedVisit.id}
                    onBlur={(e) =>
                      handleSaveVisitNote(selectedVisit.id, e.target.value, selectedVisit.visitDate)
                    }
                    placeholder="Notes cliniques libres (optionnel)..."
                    className="w-full px-3.5 py-2.5 rounded-none border border-slate-200 text-sm focus:outline-none focus:border-primary"
                  />
                </div>
              </div>

              {/* Add Procedure Form */}
              {showProcForm && (
                <form
                  onSubmit={handleAddProcedure}
                  className="bg-white rounded-none border border-amber-200 p-5  space-y-3"
                >
                  <h4 className="text-sm font-bold text-slate-900">{t.addProcedure}</h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <select
                      value={procTypeId}
                      onChange={(e) => setProcTypeId(e.target.value)}
                      className="px-3 py-2 rounded-none border border-slate-200 text-sm bg-white"
                    >
                      <option value="">-- Choisir un type --</option>
                      {procTypes.map((pt) => (
                        <option key={pt.id} value={pt.id}>
                          {pt.name} ({pt.category})
                        </option>
                      ))}
                    </select>
                    <input
                      type="text"
                      value={procCustomName}
                      onChange={(e) => setProcCustomName(e.target.value)}
                      placeholder="Ou nom personnalisé..."
                      className="px-3 py-2 rounded-none border border-slate-200 text-sm"
                    />
                  </div>
                  <textarea
                    rows={3}
                    value={procDetails}
                    onChange={(e) => setProcDetails(e.target.value)}
                    placeholder="Détails de l'acte / observation (optionnel)..."
                    className="w-full px-3.5 py-2.5 rounded-none border border-slate-200 text-sm"
                  />
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setShowProcForm(false)}
                      className="px-3 py-1.5 rounded-none text-xs font-semibold text-slate-600 hover:bg-slate-100 cursor-pointer"
                    >
                      {t.cancel}
                    </button>
                    <button
                      type="submit"
                      className="px-4 py-1.5 rounded-none bg-primary text-white text-xs font-semibold hover:bg-primary-hover cursor-pointer"
                    >
                      {t.save}
                    </button>
                  </div>
                </form>
              )}

              {/* Add Prescription Form */}
              {showRxForm && (
                <form
                  onSubmit={handleAddPrescription}
                  className="bg-white rounded-none border border-emerald-200 p-5  space-y-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h4 className="text-sm font-bold text-slate-900">{t.addPrescription}</h4>
                    <select
                      value={rxTemplateId}
                      onChange={(e) => handleApplyTemplate(e.target.value)}
                      className="px-3 py-1.5 rounded-none border border-slate-200 text-xs bg-slate-50"
                    >
                      <option value="">-- Charger un modèle --</option>
                      {templates.map((tpl) => (
                        <option key={tpl.id} value={tpl.id}>
                          {tpl.title}
                        </option>
                      ))}
                    </select>
                  </div>

                  <input
                    type="text"
                    value={rxTitle}
                    onChange={(e) => {
                      setRxTitle(e.target.value);
                      if (rxError) setRxError("");
                    }}
                    className={`w-full px-3 py-2 rounded-none border text-sm font-semibold ${
                      rxError ? "border-rose-500 bg-rose-50/40" : "border-slate-200"
                    }`}
                    placeholder="Titre de l'ordonnance"
                  />
                  {rxError && <p className="text-[11px] font-medium text-rose-600">{rxError}</p>}

                  <div className="space-y-2">
                    {rxMeds.map((med, idx) => (
                      <div key={idx} className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                        <input
                          className="sm:col-span-3 px-2.5 py-1.5 rounded-none border border-slate-200 text-xs"
                          placeholder="Médicament"
                          value={med.name}
                          onChange={(e) => {
                            const copy = [...rxMeds];
                            copy[idx].name = e.target.value;
                            setRxMeds(copy);
                          }}
                        />
                        <input
                          className="sm:col-span-2 px-2.5 py-1.5 rounded-none border border-slate-200 text-xs"
                          placeholder="Dosage"
                          value={med.dosage}
                          onChange={(e) => {
                            const copy = [...rxMeds];
                            copy[idx].dosage = e.target.value;
                            setRxMeds(copy);
                          }}
                        />
                        <input
                          className="sm:col-span-2 px-2.5 py-1.5 rounded-none border border-slate-200 text-xs"
                          placeholder="Fréquence"
                          value={med.frequency}
                          onChange={(e) => {
                            const copy = [...rxMeds];
                            copy[idx].frequency = e.target.value;
                            setRxMeds(copy);
                          }}
                        />
                        <input
                          className="sm:col-span-2 px-2.5 py-1.5 rounded-none border border-slate-200 text-xs"
                          placeholder="Durée"
                          value={med.duration}
                          onChange={(e) => {
                            const copy = [...rxMeds];
                            copy[idx].duration = e.target.value;
                            setRxMeds(copy);
                          }}
                        />
                        <input
                          className="sm:col-span-2 px-2.5 py-1.5 rounded-none border border-slate-200 text-xs"
                          placeholder="Instructions"
                          value={med.instructions}
                          onChange={(e) => {
                            const copy = [...rxMeds];
                            copy[idx].instructions = e.target.value;
                            setRxMeds(copy);
                          }}
                        />
                        <button
                          type="button"
                          onClick={() => setRxMeds(rxMeds.filter((_, i) => i !== idx))}
                          className="sm:col-span-1 p-1.5 text-slate-400 hover:text-red-600 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                    <button
                      type="button"
                      onClick={() =>
                        setRxMeds([
                          ...rxMeds,
                          { name: "", dosage: "", frequency: "", duration: "", instructions: "" },
                        ])
                      }
                      className="text-xs font-semibold text-primary hover:underline cursor-pointer"
                    >
                      + Ajouter une ligne
                    </button>
                  </div>

                  <textarea
                    rows={2}
                    value={rxNotes}
                    onChange={(e) => setRxNotes(e.target.value)}
                    placeholder="Recommandations..."
                    className="w-full px-3 py-2 rounded-none border border-slate-200 text-xs"
                  />

                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setShowRxForm(false)}
                      className="px-3 py-1.5 rounded-none text-xs font-semibold text-slate-600 hover:bg-slate-100 cursor-pointer"
                    >
                      {t.cancel}
                    </button>
                    <button
                      type="submit"
                      className="px-4 py-1.5 rounded-none bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700 cursor-pointer"
                    >
                      {t.save}
                    </button>
                  </div>
                </form>
              )}

              {/* Procedures List in Visit */}
              {visitProcedures.length > 0 && (
                <div className="bg-white rounded-none border border-slate-200/90 p-5  space-y-3">
                  <h4 className="text-sm font-bold text-slate-900">{t.procedures}</h4>
                  {visitProcedures.map((pr) => (
                    <div key={pr.id} className="p-4 rounded-none bg-slate-50 border border-slate-200/70 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-bold text-slate-900">{pr.procedureTypeName}</span>
                        <button
                          onClick={() => setResultModalProcId(pr.id)}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline cursor-pointer"
                        >
                          <FilePlus2 className="w-3.5 h-3.5" />
                          {t.addResult}
                        </button>
                      </div>
                      {pr.details && <p className="text-xs text-slate-600">{pr.details}</p>}
                      {pr.results.length > 0 && (
                        <div className="pt-2 border-t border-slate-200/70 space-y-1.5">
                          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                            {t.resultHistory}
                          </p>
                          {pr.results.map((r) => (
                            <div key={r.id} className="text-xs bg-white p-2.5 rounded-none border border-slate-200/60 flex items-start justify-between gap-3">
                              <div>
                                <span className="text-[10px] text-slate-400 block mb-0.5">
                                  {r.createdAt.slice(0, 16).replace("T", " ")}
                                </span>
                                <p className="text-slate-800">{r.resultText}</p>
                              </div>
                              {r.attachmentId && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    const att = attachments.find((a) => a.id === r.attachmentId);
                                    if (att) handleOpenAttachment(att);
                                  }}
                                  className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-none bg-primary-soft text-primary text-[11px] font-semibold hover:bg-primary-soft cursor-pointer"
                                >
                                  <Paperclip className="w-3 h-3" />
                                  {r.attachmentName || "Voir fichier"}
                                </button>
                              )}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {/* Prescriptions List in Visit */}
              {visitPrescriptions.length > 0 && (
                <div className="bg-white rounded-none border border-slate-200/90 p-5  space-y-3">
                  <h4 className="text-sm font-bold text-slate-900">{t.prescriptions}</h4>
                  {visitPrescriptions.map((rx) => (
                    <div
                      key={rx.id}
                      className="p-4 rounded-none bg-slate-50 border border-slate-200/70 flex items-center justify-between gap-4"
                    >
                      <div>
                        <p className="text-sm font-bold text-slate-900">{rx.title}</p>
                        <p className="text-xs text-slate-500 mt-0.5">
                          {rx.medications.map((m) => m.name).join(" • ")}
                        </p>
                      </div>
                      <button
                        onClick={() => setPrintRx(rx)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-none bg-white border border-slate-200 text-xs font-semibold text-slate-700 hover:border-primary-border hover:text-primary transition cursor-pointer"
                      >
                        <Printer className="w-3.5 h-3.5" />
                        {t.printPreview}
                      </button>
                    </div>
                  ))}
                </div>
              )}

              {/* Attachments */}
              {visitAttachments.length > 0 && (
                <div className="bg-white rounded-none border border-slate-200/90 p-5  space-y-2.5">
                  <h4 className="text-sm font-bold text-slate-900">Pièces jointes</h4>
                  <div className="flex flex-wrap gap-2">
                    {visitAttachments.map((att) => (
                      <button
                        key={att.id}
                        onClick={() => handleOpenAttachment(att)}
                        className="inline-flex items-center gap-2 px-3 py-2 rounded-none bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-700 hover:border-primary-border cursor-pointer"
                      >
                        <Paperclip className="w-3.5 h-3.5 text-primary" />
                        {att.fileName}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* Add Procedure Result Modal */}
      {resultModalProcId && (
        <div
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) {
              setResultModalProcId(null);
              setResultFile(null);
            }
          }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4"
        >
          <form
            onSubmit={handleAddResult}
            className="animate-modal-in bg-white rounded-none border border-slate-200 p-6 w-full max-w-md space-y-4 "
          >
            <h4 className="text-base font-bold text-slate-900">{t.addResult}</h4>
            <textarea
              rows={4}
              autoFocus
              value={resultText}
              onChange={(e) => {
                setResultText(e.target.value);
                if (resultError) setResultError("");
              }}
              placeholder="Saisir le résultat (conservé dans l'historique sans écraser les précédents)..."
              className={`w-full px-3.5 py-2.5 rounded-none border text-sm ${
                resultError ? "border-rose-500 bg-rose-50/40" : "border-slate-200"
              }`}
            />
            {resultError && <p className="text-[11px] font-medium text-rose-600">{resultError}</p>}
            <div className="flex items-center justify-between gap-2">
              <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-none bg-slate-100 text-slate-700 border border-slate-200 text-xs font-semibold hover:bg-slate-200/70 cursor-pointer">
                <Paperclip className="w-3.5 h-3.5" />
                {resultFile ? resultFile.fileName : "Joindre PDF / Image (optionnel)"}
                <input
                  type="file"
                  accept=".pdf,image/png,image/jpeg,image/webp"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    const reader = new FileReader();
                    reader.onload = () => {
                      const res = String(reader.result ?? "");
                      const dataBase64 = res.includes(",") ? res.split(",")[1] : res;
                      setResultFile({
                        fileName: file.name,
                        mimeType: file.type || "application/octet-stream",
                        dataBase64,
                      });
                    };
                    reader.readAsDataURL(file);
                  }}
                />
              </label>
              {resultFile && (
                <button
                  type="button"
                  onClick={() => setResultFile(null)}
                  className="text-xs text-red-600 hover:underline cursor-pointer"
                >
                  Retirer
                </button>
              )}
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setResultModalProcId(null);
                  setResultFile(null);
                }}
                className="px-3 py-1.5 rounded-none text-xs font-semibold text-slate-600 hover:bg-slate-100 cursor-pointer"
              >
                {t.cancel}
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 rounded-none bg-primary text-white text-xs font-semibold hover:bg-primary-hover cursor-pointer"
              >
                {t.save}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Attachment Preview Modal */}
      {previewAtt && (
        <div
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setPreviewAtt(null);
          }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4"
        >
          <div className="animate-modal-in bg-white rounded-none border border-slate-200 w-full max-w-3xl max-h-[88vh] flex flex-col overflow-hidden">
            <div className="flex items-center justify-between px-5 py-3 border-b border-slate-200">
              <span className="text-sm font-bold text-slate-900">{previewAtt.att.fileName}</span>
              <button
                onClick={() => setPreviewAtt(null)}
                className="px-3 py-1 rounded-none text-xs font-semibold bg-slate-100 hover:bg-slate-200 cursor-pointer"
              >
                Fermer
              </button>
            </div>
            <div className="p-4 overflow-auto flex-1 flex items-center justify-center bg-slate-100">
              {previewAtt.att.mimeType.includes("pdf") ? (
                <iframe src={previewAtt.dataUrl} className="w-full h-[70vh] rounded-none" title="PDF" />
              ) : (
                <img src={previewAtt.dataUrl} alt={previewAtt.att.fileName} className="max-h-[70vh] rounded-none" />
              )}
            </div>
          </div>
        </div>
      )}

      {printRx && (
        <PrescriptionPrintModal
          prescription={printRx}
          patient={patient}
          profile={profile}
          t={t}
          onClose={() => setPrintRx(null)}
        />
      )}

      <ConfirmModal
        open={confirmState !== null}
        title={
          confirmState?.type === "patient"
            ? "Supprimer le dossier patient"
            : "Supprimer la visite"
        }
        message={
          confirmState?.type === "patient"
            ? `Êtes-vous sûr de vouloir supprimer le dossier de ${patient.fullName} et tout son historique médical ? Cette action est irréversible.`
            : "Êtes-vous sûr de vouloir supprimer cette visite ainsi que ses actes et ordonnances associés ?"
        }
        confirmLabel="Supprimer"
        cancelLabel={t.cancel}
        variant="danger"
        onConfirm={executeConfirm}
        onCancel={() => setConfirmState(null)}
      />
    </div>
  );
};
