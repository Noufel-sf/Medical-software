import React, { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  Calendar,
  CalendarDays,
  DollarSign,
  Edit3,
  FilePlus2,
  Paperclip,
  Pill,
  Plus,
  Printer,
  Save,
  Stethoscope,
  Trash2,
} from "lucide-react";
import { tbibApi } from "../api/tbibApi";
import {
  useAddProcedureResult,
  useAttachments,
  useCreatePatient,
  useCreatePayment,
  useCreatePrescription,
  useCreateProcedure,
  useCreateVisit,
  useDeleteAttachment,
  useDeletePayment,
  useDeletePrescription,
  useDeleteProcedure,
  useDeleteVisit,
  usePatient,
  usePayments,
  usePrescriptions,
  usePrescriptionTemplates,
  useProcedures,
  useProcedureTypes,
  useSaveAttachment,
  useUpdatePatient,
  useUpdateVisit,
  useVisits,
} from "../hooks/useTbibQueries";
import { useAppStore } from "../store/useAppStore";
import type {
  Attachment,
  DoctorProfile,
  MedicationItem,
  Prescription,
} from "../types";
import {
  validateAge,
  validateAlgerianPhone,
  validateBirthDate,
  validateRequired,
} from "../utils/validation";
import { ConfirmModal } from "./ConfirmModal";
import { DataTableShell } from "./DataTableShell";
import { computePatientAgeLabel, PrescriptionPrintModal } from "./PrescriptionPrintModal";

interface Props {
  patientId: string; // "new" or an existing patient ID
  initialVisitId?: string;
  profile: DoctorProfile;
  t: Record<string, string>;
  onBack: () => void;
}

export const PatientProfileView: React.FC<Props> = ({
  patientId,
  initialVisitId,
  profile,
  t,
  onBack,
}) => {
  const isNew = patientId === "new";
  const currentYear = new Date().getFullYear();
  const { openPatient, notify } = useAppStore();

  const { data: patient } = usePatient(isNew ? "" : patientId);
  const { data: visits = [] } = useVisits(isNew ? "__none__" : patientId);
  const { data: procedures = [] } = useProcedures(isNew ? "__none__" : patientId);
  const { data: prescriptions = [] } = usePrescriptions(isNew ? "__none__" : patientId);
  const { data: attachments = [] } = useAttachments(isNew ? "__none__" : patientId);
  const { data: allPayments = [] } = usePayments();
  const { data: allProcTypes = [] } = useProcedureTypes();
  const { data: templates = [] } = usePrescriptionTemplates();

  const procTypes = allProcTypes.filter((x) => x.isActive);

  const createPatient = useCreatePatient();
  const updatePatient = useUpdatePatient();
  const createVisit = useCreateVisit();
  const updateVisit = useUpdateVisit();
  const deleteVisit = useDeleteVisit();
  const createProcedure = useCreateProcedure();
  const deleteProcedure = useDeleteProcedure();
  const addProcedureResult = useAddProcedureResult();
  const createPrescription = useCreatePrescription();
  const deletePrescription = useDeletePrescription();
  const saveAttachment = useSaveAttachment();
  const deleteAttachment = useDeleteAttachment();
  const createPayment = useCreatePayment();
  const deletePayment = useDeletePayment();

  // Div 1: Inline Patient Form State (collapsed to 1-line summary for returning patients)
  const [editingInfo, setEditingInfo] = useState(isNew);
  const [fullName, setFullName] = useState("");
  const [ageMode, setAgeMode] = useState<"age" | "dob">("age");
  const [age, setAge] = useState("");
  const [birthDate, setBirthDate] = useState("");
  const [gender, setGender] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [notes, setNotes] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    setEditingInfo(isNew);
    if (isNew) {
      setFullName("");
      setAgeMode("age");
      setAge("");
      setBirthDate("");
      setGender("");
      setPhone("");
      setAddress("");
      setNotes("");
      setFieldErrors({});
      return;
    }
    if (patient) {
      setFullName(patient.fullName);
      setAgeMode(patient.birthDate ? "dob" : "age");
      setAge(
        patient.birthYear != null && !patient.birthDate
          ? String(currentYear - patient.birthYear)
          : ""
      );
      setBirthDate(patient.birthDate ?? "");
      setGender(patient.gender ?? "");
      setPhone(patient.phone ?? "");
      setAddress(patient.address ?? "");
      setNotes(patient.notes ?? "");
      setFieldErrors({});
    }
  }, [isNew, patient, currentYear]);

  // Div 3: Selected Visit (null => show Visits table, string => show Visit details in-place)
  const [selectedVisitId, setSelectedVisitId] = useState<string | null>(initialVisitId ?? null);

  useEffect(() => {
    setSelectedVisitId(initialVisitId ?? null);
  }, [patientId, initialVisitId]);

  const selectedVisit = !isNew
    ? visits.find((v) => v.id === selectedVisitId) ?? null
    : null;

  // Sub-forms inside Visit Details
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
  const [rxError, setRxError] = useState("");

  const [resultModalProcId, setResultModalProcId] = useState<string | null>(null);
  const [resultText, setResultText] = useState("");
  const [resultError, setResultError] = useState("");
  const [resultFile, setResultFile] = useState<{
    fileName: string;
    mimeType: string;
    dataBase64: string;
  } | null>(null);
  const [printRx, setPrintRx] = useState<Prescription | null>(null);
  const [previewAtt, setPreviewAtt] = useState<{ att: Attachment; dataUrl: string } | null>(null);
  const [noteSavedBadge, setNoteSavedBadge] = useState(false);
  const [confirmTarget, setConfirmTarget] = useState<
    | { kind: "visit"; id: string; label: string }
    | { kind: "procedure"; id: string; label: string }
    | { kind: "prescription"; id: string; label: string }
    | { kind: "attachment"; id: string; label: string }
    | { kind: "payment"; id: string; label: string }
    | null
  >(null);
  const [showPayForm, setShowPayForm] = useState(false);
  const [payAmount, setPayAmount] = useState("");
  const [payMethod, setPayMethod] = useState("Espèces");
  const [payKind, setPayKind] = useState<"income" | "refund">("income");
  const [payError, setPayError] = useState("");
  const procFormRef = useRef<HTMLFormElement>(null);
  const rxFormRef = useRef<HTMLFormElement>(null);
  const payFormRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (showProcForm) {
      requestAnimationFrame(() => {
        procFormRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
      });
    }
  }, [showProcForm]);

  useEffect(() => {
    if (showRxForm) {
      requestAnimationFrame(() => {
        rxFormRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
      });
    }
  }, [showRxForm]);

  useEffect(() => {
    if (showPayForm) {
      requestAnimationFrame(() => {
        payFormRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
      });
    }
  }, [showPayForm]);

  const validatePatientForm = (): boolean => {
    const errs: Record<string, string> = {};
    const nameErr = validateRequired(fullName, t.fullName, 2);
    if (nameErr) errs.fullName = nameErr;

    if (ageMode === "age") {
      const ageErr = validateAge(age);
      if (ageErr) errs.age = ageErr;
    } else {
      const dobErr = validateBirthDate(birthDate);
      if (dobErr) errs.birthDate = dobErr;
    }

    const phoneErr = validateAlgerianPhone(phone, false);
    if (phoneErr) errs.phone = phoneErr;

    setFieldErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSavePatient = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validatePatientForm()) return;

    const payload = {
      fullName: fullName.trim(),
      age: ageMode === "age" && age.trim() !== "" ? parseInt(age, 10) : null,
      birthDate: ageMode === "dob" && birthDate.trim() !== "" ? birthDate : null,
      gender,
      phone: phone.trim(),
      address: address.trim(),
      notes: notes.trim(),
    };

    if (isNew) {
      const created = await createPatient.mutateAsync(payload);
      notify("success", `Patient ${created.fullName} ajouté.`);
      openPatient(created.id);
    } else if (patient) {
      await updatePatient.mutateAsync({ ...payload, id: patient.id });
      setEditingInfo(false);
      notify("success", `Dossier de ${payload.fullName} mis à jour.`);
    }
  };

  const handleActionProcedure = () => {
    if (!selectedVisit) return;
    setShowProcForm((v) => !v);
  };

  const handleActionPrescription = () => {
    if (!selectedVisit) return;
    const next = !showRxForm;
    setShowRxForm(next);
    if (next && rxMeds.every((m) => !m.name.trim())) {
      const def = templates.find((tpl) => tpl.isDefault);
      if (def) handleApplyTemplate(def.id);
    }
  };

  const executeConfirmDelete = async () => {
    if (!confirmTarget) return;
    if (confirmTarget.kind === "visit") {
      await deleteVisit.mutateAsync(confirmTarget.id);
      if (selectedVisitId === confirmTarget.id) setSelectedVisitId(null);
    } else if (confirmTarget.kind === "procedure") {
      await deleteProcedure.mutateAsync(confirmTarget.id);
    } else if (confirmTarget.kind === "prescription") {
      await deletePrescription.mutateAsync(confirmTarget.id);
    } else if (confirmTarget.kind === "attachment") {
      await deleteAttachment.mutateAsync(confirmTarget.id);
    } else if (confirmTarget.kind === "payment") {
      await deletePayment.mutateAsync(confirmTarget.id);
    }
    notify("info", `« ${confirmTarget.label} » supprimé.`);
    setConfirmTarget(null);
  };

  const handleAddVisitPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedVisit || !patient) return;
    const rawNum = Number(payAmount);
    if (!payAmount.trim() || Number.isNaN(rawNum) || rawNum <= 0) {
      setPayError("Saisissez un montant valide supérieur à 0 DA.");
      return;
    }
    setPayError("");
    const signed = payKind === "refund" ? -Math.round(rawNum) : Math.round(rawNum);
    await createPayment.mutateAsync({
      patientId: patient.id,
      visitId: selectedVisit.id,
      title: `${payKind === "refund" ? "Remboursement" : "Consultation"} - ${patient.fullName}`,
      amountDa: signed,
      kind: payKind,
      method: payMethod,
      paymentDate: selectedVisit.visitDate,
    });
    setPayAmount("");
    setShowPayForm(false);
    notify("success", "Paiement enregistré.");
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
      title: rxTitle.trim(),
      medications: validMeds,
      notes: rxNotes.trim(),
    });
    setShowRxForm(false);
    setRxMeds([{ name: "", dosage: "", frequency: "", duration: "", instructions: "" }]);
    setRxNotes("");
    notify("success", "Ordonnance enregistrée.");
  };

  const handleNewVisit = async () => {
    if (isNew) {
      notify("info", "Enregistrez d'abord les informations du patient.");
      return;
    }
    const v = await createVisit.mutateAsync({ patientId });
    setSelectedVisitId(v.id);
    notify("success", "Nouvelle visite créée.");
  };

  const handleUploadAttachment = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !selectedVisit) {
      e.target.value = "";
      return;
    }
    const vid = selectedVisit.id;
    const reader = new FileReader();
    reader.onload = async () => {
      const result = String(reader.result ?? "");
      const base64 = result.includes(",") ? result.split(",")[1] : result;
      try {
        await saveAttachment.mutateAsync({
          patientId,
          visitId: vid,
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

  const ageLabel = computePatientAgeLabel(patient, t.yearsOld);
  const visitProcedures = procedures.filter((p) => p.visitId === selectedVisit?.id);
  const visitPrescriptions = prescriptions.filter((r) => r.visitId === selectedVisit?.id);
  const visitAttachments = attachments.filter(
    (a) => !selectedVisit || a.visitId === selectedVisit.id || !a.visitId
  );
  const visitPayments = allPayments.filter((p) => p.visitId === selectedVisit?.id);

  return (
    <div className="space-y-5">
      {/* DIV 1: Compact 1-Row Summary Strip (returning) OR Full Editable Form (new / editing) */}
      {!isNew && !editingInfo && patient ? (
        <div className="bg-surface border border-border px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={onBack}
              className="p-1.5 border border-border text-slate-600 hover:bg-surface-subtle transition cursor-pointer shrink-0"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <h2 className="text-base font-extrabold text-foreground">{patient.fullName}</h2>
            {ageLabel && (
              <span className="px-2 py-0.5 text-[11px] font-semibold bg-primary-soft text-primary border border-primary-border">
                {ageLabel}
                {patient.isBirthYearEstimated ? ` (${t.estimatedAge})` : ""}
              </span>
            )}
            {patient.phone && (
              <span className="text-xs text-slate-600">• {patient.phone}</span>
            )}
            {patient.address && (
              <span className="text-xs text-muted">• {patient.address}</span>
            )}
            {patient.notes && (
              <span className="text-xs text-amber-700 truncate max-w-xs">
                • ⚠ {patient.notes}
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={() => setEditingInfo(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-border bg-surface text-xs font-semibold text-slate-700 hover:bg-surface-subtle cursor-pointer"
          >
            <Edit3 className="w-3.5 h-3.5" />
            Modifier
          </button>
        </div>
      ) : (
        <form
          onSubmit={handleSavePatient}
          className="bg-surface border border-border p-5 space-y-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-3">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={onBack}
                className="p-1.5 border border-border text-slate-600 hover:bg-surface-subtle transition cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
              <div>
                <div className="flex items-center gap-2.5">
                  <h2 className="text-base font-extrabold text-foreground">
                    {isNew ? t.addPatient : patient?.fullName ?? fullName}
                  </h2>
                  {!isNew && ageLabel && (
                    <span className="px-2 py-0.5 text-[11px] font-semibold bg-primary-soft text-primary border border-primary-border">
                      {ageLabel}
                      {patient?.isBirthYearEstimated ? ` (${t.estimatedAge})` : ""}
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-muted">
                  {isNew
                    ? "Renseignez les informations du patient puis enregistrez"
                    : "Informations du dossier patient"}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {!isNew && (
                <button
                  type="button"
                  onClick={() => setEditingInfo(false)}
                  className="px-3.5 py-2 border border-border text-xs font-semibold text-slate-600 hover:bg-surface-subtle cursor-pointer"
                >
                  {t.cancel}
                </button>
              )}
              <button
                type="submit"
                disabled={createPatient.isPending || updatePatient.isPending}
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-primary text-primary-foreground text-xs font-semibold hover:bg-primary-hover disabled:opacity-50 transition cursor-pointer"
              >
                <Save className="w-3.5 h-3.5" />
                {isNew ? t.save : "Mettre à jour"}
              </button>
            </div>
          </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-3.5">
          {/* Full Name */}
          <div className="md:col-span-4">
            <label className="block text-[11px] font-semibold text-slate-700 mb-1">
              {t.fullName} *
            </label>
            <input
              type="text"
              autoFocus={isNew}
              value={fullName}
              onChange={(e) => {
                setFullName(e.target.value);
                if (fieldErrors.fullName) setFieldErrors((p) => ({ ...p, fullName: "" }));
              }}
              placeholder="Ex: Amine Khelifi"
              className={`w-full px-3 py-1.5 border text-xs focus:outline-none ${
                fieldErrors.fullName
                  ? "border-rose-500 bg-rose-50/40"
                  : "border-border focus:border-primary"
              }`}
            />
            {fieldErrors.fullName && (
              <p className="text-[11px] font-medium text-rose-600 mt-1">{fieldErrors.fullName}</p>
            )}
          </div>

          {/* Smart Age / Birth Date */}
          <div className="md:col-span-4">
            <div className="flex items-center justify-between mb-1">
              <label className="text-[11px] font-semibold text-slate-700">
                {ageMode === "age" ? t.age : t.birthDate}
              </label>
              <div className="inline-flex bg-slate-100 border border-border text-[10px] font-bold">
                <button
                  type="button"
                  onClick={() => setAgeMode("age")}
                  className={`px-2 py-0.5 cursor-pointer ${
                    ageMode === "age" ? "bg-primary text-white" : "text-slate-600"
                  }`}
                >
                  {t.age}
                </button>
                <button
                  type="button"
                  onClick={() => setAgeMode("dob")}
                  className={`px-2 py-0.5 cursor-pointer ${
                    ageMode === "dob" ? "bg-primary text-white" : "text-slate-600"
                  }`}
                >
                  {t.birthDate}
                </button>
              </div>
            </div>
            {ageMode === "age" ? (
              <div>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min={0}
                    max={130}
                    value={age}
                    onChange={(e) => {
                      setAge(e.target.value);
                      if (fieldErrors.age) setFieldErrors((p) => ({ ...p, age: "" }));
                    }}
                    placeholder="Ex: 34"
                    className={`w-24 px-2.5 py-1.5 border text-xs focus:outline-none ${
                      fieldErrors.age
                        ? "border-rose-500 bg-rose-50/40"
                        : "border-border focus:border-primary"
                    }`}
                  />
                  <span className="text-[11px] text-muted truncate">
                    {age && !Number.isNaN(parseInt(age, 10)) && !fieldErrors.age
                      ? `~${currentYear - parseInt(age, 10)}`
                      : t.estimatedAge}
                  </span>
                </div>
                {fieldErrors.age && (
                  <p className="text-[11px] font-medium text-rose-600 mt-1">{fieldErrors.age}</p>
                )}
              </div>
            ) : (
              <div>
                <input
                  type="date"
                  value={birthDate}
                  onChange={(e) => {
                    setBirthDate(e.target.value);
                    if (fieldErrors.birthDate) setFieldErrors((p) => ({ ...p, birthDate: "" }));
                  }}
                  className={`w-full px-2.5 py-1.5 border text-xs focus:outline-none ${
                    fieldErrors.birthDate
                      ? "border-rose-500 bg-rose-50/40"
                      : "border-border focus:border-primary"
                  }`}
                />
                {fieldErrors.birthDate && (
                  <p className="text-[11px] font-medium text-rose-600 mt-1">
                    {fieldErrors.birthDate}
                  </p>
                )}
              </div>
            )}
          </div>

          {/* Gender */}
          <div className="md:col-span-2">
            <label className="block text-[11px] font-semibold text-slate-700 mb-1">
              {t.gender}
            </label>
            <select
              value={gender}
              onChange={(e) => setGender(e.target.value)}
              className="w-full px-2.5 py-1.5 border border-border text-xs bg-surface focus:outline-none focus:border-primary"
            >
              <option value="">—</option>
              <option value="M">{t.male}</option>
              <option value="F">{t.female}</option>
            </select>
          </div>

          {/* Algerian Phone */}
          <div className="md:col-span-2">
            <label className="block text-[11px] font-semibold text-slate-700 mb-1">
              {t.phone}
            </label>
            <input
              type="text"
              value={phone}
              onChange={(e) => {
                setPhone(e.target.value);
                if (fieldErrors.phone) setFieldErrors((p) => ({ ...p, phone: "" }));
              }}
              placeholder="0550 12 34 56"
              className={`w-full px-2.5 py-1.5 border text-xs focus:outline-none ${
                fieldErrors.phone
                  ? "border-rose-500 bg-rose-50/40"
                  : "border-border focus:border-primary"
              }`}
            />
            {fieldErrors.phone && (
              <p className="text-[11px] font-medium text-rose-600 mt-1">{fieldErrors.phone}</p>
            )}
          </div>

          {/* Address */}
          <div className="md:col-span-5">
            <label className="block text-[11px] font-semibold text-slate-700 mb-1">
              {t.address}
            </label>
            <input
              type="text"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              className="w-full px-3 py-1.5 border border-border text-xs focus:outline-none focus:border-primary"
            />
          </div>

          {/* Notes */}
          <div className="md:col-span-7">
            <label className="block text-[11px] font-semibold text-slate-700 mb-1">
              {t.notes}
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Allergies, antécédents, remarques..."
              className="w-full px-3 py-1.5 border border-border text-xs focus:outline-none focus:border-primary"
            />
          </div>
        </div>
        </form>
      )}

      {/* DIV 2: Visit Bar — only shows Nouvelle visite until a visit is opened */}
      <div className="bg-surface border border-border px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
        {selectedVisit ? (
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleActionProcedure}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-warning-soft text-warning border border-warning-border text-xs font-semibold hover:bg-amber-100 transition cursor-pointer"
            >
              <Stethoscope className="w-4 h-4" />
              {t.addProcedure}
            </button>

            <button
              type="button"
              onClick={handleActionPrescription}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-success-soft text-success border border-success-border text-xs font-semibold hover:bg-emerald-100 transition cursor-pointer"
            >
              <Pill className="w-4 h-4" />
              {t.addPrescription}
            </button>

            <button
              type="button"
              onClick={() =>
                setConfirmTarget({
                  kind: "visit",
                  id: selectedVisit.id,
                  label: `Visite du ${selectedVisit.visitDate}`,
                })
              }
              title="Supprimer cette visite"
              className="inline-flex items-center justify-center p-2 border border-border bg-surface text-danger hover:bg-danger-soft hover:border-danger-border transition cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
            </button>

            <label className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-surface-subtle text-slate-700 border border-border text-xs font-semibold hover:bg-slate-200/70 transition cursor-pointer">
              <Paperclip className="w-4 h-4" />
              {t.addAttachment}
              <input
                type="file"
                accept=".pdf,image/png,image/jpeg,image/webp"
                className="hidden"
                onChange={handleUploadAttachment}
              />
            </label>

            <button
              type="button"
              onClick={() => setShowPayForm((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-primary-soft text-primary border border-primary-border text-xs font-semibold hover:bg-primary/10 transition cursor-pointer"
            >
              <DollarSign className="w-4 h-4" />
              Paiement (DA)
            </button>
          </div>
        ) : (
          <p className="text-xs font-semibold text-muted">
            {isNew
              ? "Enregistrez le patient pour démarrer une visite."
              : "Sélectionnez une visite ou créez-en une nouvelle pour ajouter des actes et ordonnances."}
          </p>
        )}

        <button
          type="button"
          onClick={handleNewVisit}
          disabled={isNew}
          className="inline-flex items-center gap-1.5 px-4 py-2 bg-primary text-primary-foreground text-xs font-semibold hover:bg-primary-hover disabled:opacity-45 transition cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          {t.newVisit}
        </button>
      </div>

      {/* DIV 3: Visits Table (default) OR In-Place Visit Details with Back button */}
      {!selectedVisit ? (
        <DataTableShell
          title={t.visits}
          icon={<CalendarDays className="w-4 h-4 text-primary" />}
          items={visits}
          defaultPageSize={5}
          exportFileName={`tbib-visits-${patient?.fullName ?? "patient"}`}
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
            {
              value: "newest",
              label: "Plus récent",
              compare: (a, b) => b.visitDate.localeCompare(a.visitDate),
            },
            {
              value: "oldest",
              label: "Plus ancien",
              compare: (a, b) => a.visitDate.localeCompare(b.visitDate),
            },
          ]}
          exportColumns={[
            { header: "Date", value: (v) => v.visitDate },
            { header: "Note", value: (v) => v.note },
            { header: "Actes", value: (v) => v.proceduresCount ?? 0 },
            { header: "Ordonnances", value: (v) => v.prescriptionsCount ?? 0 },
          ]}
        >
          {(visibleVisits) => (
            <table className="w-full text-start border-collapse">
              <thead>
                <tr className="border-b border-border bg-slate-50/70 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <th className="py-3 px-4 text-start">{t.visitDate}</th>
                  <th className="py-3 px-4 text-start">{t.visitNote}</th>
                  <th className="py-3 px-4 text-start">{t.procedures}</th>
                  <th className="py-3 px-4 text-end">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border text-xs">
                {!visibleVisits.length ? (
                  <tr>
                    <td colSpan={4} className="py-8 text-center text-muted">
                      {isNew
                        ? "Enregistrez le patient ci-dessus pour ajouter sa première visite."
                        : t.noVisitsYet}
                    </td>
                  </tr>
                ) : (
                  visibleVisits.map((v) => (
                    <tr
                      key={v.id}
                      onClick={() => setSelectedVisitId(v.id)}
                      className="hover:bg-slate-50 cursor-pointer transition"
                    >
                      <td className="py-3.5 px-4 font-bold text-foreground">
                        <span className="inline-flex items-center gap-1.5">
                          <Calendar className="w-3.5 h-3.5 text-primary" />
                          {v.visitDate}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-slate-600 max-w-md truncate">
                        {v.note || "—"}
                      </td>
                      <td className="py-3.5 px-4">
                        <span className="px-2.5 py-1 text-[11px] font-semibold bg-primary-soft text-primary border border-primary-border">
                          {v.proceduresCount ?? 0} actes • {v.prescriptionsCount ?? 0} ord.
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-end" onClick={(e) => e.stopPropagation()}>
                        <button
                          type="button"
                          onClick={() =>
                            setConfirmTarget({
                              kind: "visit",
                              id: v.id,
                              label: `Visite du ${v.visitDate}`,
                            })
                          }
                          title="Supprimer cette visite"
                          className="p-1.5 border border-border bg-surface text-danger hover:bg-danger-soft hover:border-danger-border cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          )}
        </DataTableShell>
      ) : (
        <div className="animate-view-in space-y-4">
          {/* In-place Visit Details Header + Back to Visits Table */}
          <div className="bg-surface border border-border p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-3">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedVisitId(null);
                    setShowProcForm(false);
                    setShowRxForm(false);
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-border bg-surface-subtle text-xs font-semibold text-slate-700 hover:bg-slate-200/70 transition cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  Retour aux visites
                </button>
                <span className="text-sm font-bold text-foreground">
                  Visite du {selectedVisit.visitDate}
                </span>
              </div>

              <div className="flex items-center gap-2">
                <label className="text-xs font-semibold text-slate-600">{t.visitDate}</label>
                <input
                  type="date"
                  value={selectedVisit.visitDate}
                  onChange={(e) =>
                    handleSaveVisitNote(selectedVisit.id, selectedVisit.note, e.target.value)
                  }
                  className="px-3 py-1.5 border border-border text-xs font-semibold text-slate-800"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-xs font-semibold text-slate-600">{t.visitNote}</label>
                {noteSavedBadge && (
                  <span className="text-[11px] font-semibold text-success bg-success-soft border border-success-border px-2 py-0.5 animate-view-in">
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
                className="w-full px-3.5 py-2.5 border border-border text-sm focus:outline-none focus:border-primary"
              />
            </div>
          </div>

          {/* Add Procedure Form */}
          {showProcForm && (
            <form
              ref={procFormRef}
              onSubmit={handleAddProcedure}
              className="animate-view-in bg-surface border border-warning-border p-5 space-y-3"
            >
              <h4 className="text-sm font-bold text-foreground">{t.addProcedure}</h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <select
                  value={procTypeId}
                  onChange={(e) => setProcTypeId(e.target.value)}
                  className="px-3 py-2 border border-border text-sm bg-surface"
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
                  className="px-3 py-2 border border-border text-sm"
                />
              </div>
              <textarea
                rows={3}
                value={procDetails}
                onChange={(e) => setProcDetails(e.target.value)}
                placeholder="Détails de l'acte / observation (optionnel)..."
                className="w-full px-3.5 py-2.5 border border-border text-sm"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowProcForm(false)}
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

          {/* Add Prescription Form */}
          {showRxForm && (
            <form
              ref={rxFormRef}
              onSubmit={handleAddPrescription}
              className="animate-view-in bg-surface border border-success-border p-5 space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h4 className="text-sm font-bold text-foreground">{t.addPrescription}</h4>
                <select
                  value={rxTemplateId}
                  onChange={(e) => handleApplyTemplate(e.target.value)}
                  className="px-3 py-1.5 border border-border text-xs bg-canvas"
                >
                  <option value="">-- Charger un modèle --</option>
                  {templates.map((tpl) => (
                    <option key={tpl.id} value={tpl.id}>
                      {tpl.title}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <input
                  type="text"
                  value={rxTitle}
                  onChange={(e) => {
                    setRxTitle(e.target.value);
                    if (rxError) setRxError("");
                  }}
                  className={`w-full px-3 py-2 border text-sm font-semibold ${
                    rxError ? "border-rose-500 bg-rose-50/40" : "border-border"
                  }`}
                  placeholder="Titre de l'ordonnance"
                />
                {rxError && <p className="text-[11px] font-medium text-rose-600 mt-1">{rxError}</p>}
              </div>

              <div className="space-y-2">
                {rxMeds.map((med, idx) => (
                  <div key={idx} className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                    <input
                      className="sm:col-span-3 px-2.5 py-1.5 border border-border text-xs"
                      placeholder="Médicament"
                      value={med.name}
                      onChange={(e) => {
                        const copy = [...rxMeds];
                        copy[idx].name = e.target.value;
                        setRxMeds(copy);
                      }}
                    />
                    <input
                      className="sm:col-span-2 px-2.5 py-1.5 border border-border text-xs"
                      placeholder="Dosage"
                      value={med.dosage}
                      onChange={(e) => {
                        const copy = [...rxMeds];
                        copy[idx].dosage = e.target.value;
                        setRxMeds(copy);
                      }}
                    />
                    <input
                      className="sm:col-span-2 px-2.5 py-1.5 border border-border text-xs"
                      placeholder="Fréquence"
                      value={med.frequency}
                      onChange={(e) => {
                        const copy = [...rxMeds];
                        copy[idx].frequency = e.target.value;
                        setRxMeds(copy);
                      }}
                    />
                    <input
                      className="sm:col-span-2 px-2.5 py-1.5 border border-border text-xs"
                      placeholder="Durée"
                      value={med.duration}
                      onChange={(e) => {
                        const copy = [...rxMeds];
                        copy[idx].duration = e.target.value;
                        setRxMeds(copy);
                      }}
                    />
                    <input
                      className="sm:col-span-2 px-2.5 py-1.5 border border-border text-xs"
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
                      className="sm:col-span-1 p-1.5 text-slate-400 hover:text-danger cursor-pointer"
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
                className="w-full px-3 py-2 border border-border text-xs"
              />

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowRxForm(false)}
                  className="px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-surface-subtle cursor-pointer"
                >
                  {t.cancel}
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 bg-success text-white text-xs font-semibold hover:bg-emerald-700 cursor-pointer"
                >
                  {t.save}
                </button>
              </div>
            </form>
          )}

          {/* Add Payment Form */}
          {showPayForm && (
            <form
              ref={payFormRef}
              onSubmit={handleAddVisitPayment}
              className="animate-view-in bg-surface border border-primary-border p-5 space-y-3"
            >
              <h4 className="text-sm font-bold text-foreground">Enregistrer un paiement (DA)</h4>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <input
                    type="number"
                    min={1}
                    value={payAmount}
                    onChange={(e) => {
                      setPayAmount(e.target.value);
                      if (payError) setPayError("");
                    }}
                    placeholder="Montant (ex: 2500)"
                    className={`w-full px-3 py-2 border text-sm ${
                      payError ? "border-rose-500 bg-rose-50/40" : "border-border"
                    }`}
                  />
                  {payError && (
                    <p className="text-[11px] font-medium text-rose-600 mt-1">{payError}</p>
                  )}
                </div>
                <select
                  value={payMethod}
                  onChange={(e) => setPayMethod(e.target.value)}
                  className="px-3 py-2 border border-border text-sm bg-surface h-fit"
                >
                  <option value="Espèces">Espèces</option>
                  <option value="Carte De Crédit">Carte De Crédit</option>
                </select>
                <select
                  value={payKind}
                  onChange={(e) => setPayKind(e.target.value as "income" | "refund")}
                  className="px-3 py-2 border border-border text-sm bg-surface h-fit"
                >
                  <option value="income">Encaissement (+)</option>
                  <option value="refund">Remboursement (-)</option>
                </select>
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowPayForm(false)}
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

          {/* Visit Payments List */}
          {visitPayments.length > 0 && (
            <div className="bg-surface border border-border p-5 space-y-2.5">
              <h4 className="text-sm font-bold text-foreground">Paiements de la visite</h4>
              {visitPayments.map((pay) => (
                <div
                  key={pay.id}
                  className="p-3 bg-canvas border border-border flex items-center justify-between gap-3 text-xs"
                >
                  <div>
                    <span className="font-bold text-foreground">{pay.method}</span>
                    <span className="text-muted ms-2">({pay.paymentDate})</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span
                      className={`font-bold tabular-nums ${
                        pay.amountDa >= 0 ? "text-emerald-600" : "text-amber-600"
                      }`}
                    >
                      {pay.amountDa >= 0 ? "+" : ""}
                      {pay.amountDa} DA
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setConfirmTarget({
                          kind: "payment",
                          id: pay.id,
                          label: `${pay.amountDa} DA`,
                        })
                      }
                      className="p-1 border border-border bg-surface text-danger hover:bg-danger-soft cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Procedures List */}
          {visitProcedures.length > 0 && (
            <div className="bg-surface border border-border p-5 space-y-3">
              <h4 className="text-sm font-bold text-foreground">{t.procedures}</h4>
              {visitProcedures.map((pr) => (
                <div key={pr.id} className="p-4 bg-canvas border border-border space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-bold text-foreground">
                      {pr.procedureTypeName}
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => setResultModalProcId(pr.id)}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline cursor-pointer"
                      >
                        <FilePlus2 className="w-3.5 h-3.5" />
                        {t.addResult}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setConfirmTarget({
                            kind: "procedure",
                            id: pr.id,
                            label: pr.procedureTypeName,
                          })
                        }
                        title="Supprimer cet acte"
                        className="p-1 border border-border bg-surface text-danger hover:bg-danger-soft hover:border-danger-border cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                  {pr.details && <p className="text-xs text-slate-600">{pr.details}</p>}
                  {pr.results.length > 0 && (
                    <div className="pt-2 border-t border-border space-y-1.5">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                        {t.resultHistory}
                      </p>
                      {pr.results.map((r) => (
                        <div
                          key={r.id}
                          className="text-xs bg-surface p-2.5 border border-border flex items-start justify-between gap-3"
                        >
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
                              className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1 bg-primary-soft text-primary text-[11px] font-semibold hover:bg-primary-soft cursor-pointer"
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

          {/* Prescriptions List */}
          {visitPrescriptions.length > 0 && (
            <div className="bg-surface border border-border p-5 space-y-3">
              <h4 className="text-sm font-bold text-foreground">{t.prescriptions}</h4>
              {visitPrescriptions.map((rx) => (
                <div
                  key={rx.id}
                  className="p-4 bg-canvas border border-border flex items-center justify-between gap-4"
                >
                  <div>
                    <p className="text-sm font-bold text-foreground">{rx.title}</p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {rx.medications.map((m) => m.name).join(" • ")}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => setPrintRx(rx)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-surface border border-border text-xs font-semibold text-slate-700 hover:border-primary-border hover:text-primary transition cursor-pointer"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      {t.printPreview}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setConfirmTarget({
                          kind: "prescription",
                          id: rx.id,
                          label: rx.title,
                        })
                      }
                      title="Supprimer cette ordonnance"
                      className="p-1.5 border border-border bg-surface text-danger hover:bg-danger-soft hover:border-danger-border cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Attachments */}
          {visitAttachments.length > 0 && (
            <div className="bg-surface border border-border p-5 space-y-2.5">
              <h4 className="text-sm font-bold text-foreground">Pièces jointes</h4>
              <div className="flex flex-wrap gap-2">
                {visitAttachments.map((att) => (
                  <div
                    key={att.id}
                    className="inline-flex items-center bg-canvas border border-border text-xs font-semibold text-slate-700"
                  >
                    <button
                      type="button"
                      onClick={() => handleOpenAttachment(att)}
                      className="inline-flex items-center gap-2 px-3 py-2 hover:text-primary cursor-pointer"
                    >
                      <Paperclip className="w-3.5 h-3.5 text-primary" />
                      {att.fileName}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setConfirmTarget({
                          kind: "attachment",
                          id: att.id,
                          label: att.fileName,
                        })
                      }
                      title="Supprimer la pièce jointe"
                      className="px-2 py-2 border-s border-border text-danger hover:bg-danger-soft cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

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
            className="animate-modal-in bg-surface border border-border p-6 w-full max-w-md space-y-4"
          >
            <h4 className="text-base font-bold text-foreground">{t.addResult}</h4>
            <div>
              <textarea
                rows={4}
                autoFocus
                value={resultText}
                onChange={(e) => {
                  setResultText(e.target.value);
                  if (resultError) setResultError("");
                }}
                placeholder="Saisir le résultat (conservé dans l'historique sans écraser les précédents)..."
                className={`w-full px-3.5 py-2.5 border text-sm ${
                  resultError ? "border-rose-500 bg-rose-50/40" : "border-border"
                }`}
              />
              {resultError && (
                <p className="text-[11px] font-medium text-rose-600 mt-1">{resultError}</p>
              )}
            </div>
            <div className="flex items-center justify-between gap-2">
              <label className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-surface-subtle text-slate-700 border border-border text-xs font-semibold hover:bg-slate-200/70 cursor-pointer">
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
                  className="text-xs text-rose-600 hover:underline cursor-pointer"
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
          <div className="animate-modal-in bg-surface border border-border w-full max-w-3xl max-h-[88vh] flex flex-col overflow-hidden">
            <div className="flex items-center justify-between px-5 py-3 border-b border-border">
              <span className="text-sm font-bold text-foreground">{previewAtt.att.fileName}</span>
              <button
                onClick={() => setPreviewAtt(null)}
                className="px-3 py-1 text-xs font-semibold bg-surface-subtle hover:bg-slate-200 cursor-pointer"
              >
                Fermer
              </button>
            </div>
            <div className="p-4 overflow-auto flex-1 flex items-center justify-center bg-surface-subtle">
              {previewAtt.att.mimeType.includes("pdf") ? (
                <iframe
                  src={previewAtt.dataUrl}
                  className="w-full h-[70vh]"
                  title="PDF"
                />
              ) : (
                <img
                  src={previewAtt.dataUrl}
                  alt={previewAtt.att.fileName}
                  className="max-h-[70vh]"
                />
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
        open={confirmTarget !== null}
        title={
          confirmTarget?.kind === "visit"
            ? "Supprimer la visite"
            : confirmTarget?.kind === "procedure"
            ? "Supprimer l'acte"
            : confirmTarget?.kind === "prescription"
            ? "Supprimer l'ordonnance"
            : confirmTarget?.kind === "payment"
            ? "Supprimer le paiement"
            : "Supprimer la pièce jointe"
        }
        message={`Êtes-vous sûr de vouloir supprimer « ${confirmTarget?.label ?? ""} » ? Cette action est irréversible.`}
        confirmLabel="Supprimer"
        cancelLabel={t.cancel}
        variant="danger"
        onConfirm={executeConfirmDelete}
        onCancel={() => setConfirmTarget(null)}
      />
    </div>
  );
};
