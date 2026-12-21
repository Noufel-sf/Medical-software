import { invoke } from "@tauri-apps/api/core";
import { cloudApi, getCloudBaseUrl } from "./cloudApi";
import { localSwaggerApi } from "./localSwaggerApi";
import type {
  Attachment,
  BackupRecord,
  CloudOperation,
  CloudPatient,
  CloudPrescription,
  CloudPrescriptionTemplate,
  CloudVisit,
  CreatePatientInput,
  DashboardStats,
  DataMode,
  DoctorProfile,
  Language,
  MedicationItem,
  Patient,
  Payment,
  PaymentKind,
  Prescription,
  PrescriptionTemplate,
  Procedure,
  ProcedureResult,
  ProcedureType,
  UpdatePatientInput,
  Visit,
} from "../types";

export const isTauriRuntime = (): boolean =>
  typeof window !== "undefined" && "__TAURI_INTERNALS__" in window;

const DATA_MODE_KEY = "tbib_data_mode";
const LANGUAGE_KEY = "tbib_ui_language";

export function getDataMode(): DataMode {
  try {
    const saved = localStorage.getItem(DATA_MODE_KEY);
    return saved === "cloud" ? "cloud" : "local";
  } catch {
    return "local";
  }
}

export function setDataModeStorage(mode: DataMode): void {
  try {
    localStorage.setItem(DATA_MODE_KEY, mode);
  } catch {
    // ignore
  }
}

function getStoredLanguage(): Language {
  try {
    const l = localStorage.getItem(LANGUAGE_KEY);
    return l === "ar" || l === "en" || l === "fr" ? l : "fr";
  } catch {
    return "fr";
  }
}

function setStoredLanguage(lang: Language): void {
  try {
    localStorage.setItem(LANGUAGE_KEY, lang);
  } catch {
    // ignore
  }
}

const isCloudMode = (): boolean => getDataMode() === "cloud";

/**
 * Returns the active Swagger-compliant backend client:
 * - "local" -> localSwaggerApi (100% Swagger schemas + seed data)
 * - "cloud" -> cloudApi (Axios client -> https://tbib-clinic-backend.vercel.app)
 */
const activeApi = () => (isCloudMode() ? cloudApi : localSwaggerApi);

function nowIso(): string {
  return new Date().toISOString();
}

function todayYmd(): string {
  return new Date().toISOString().slice(0, 10);
}

function splitFullName(fullName: string): { firstName: string; lastName: string } {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return { firstName: "Patient", lastName: "." };
  if (parts.length === 1) return { firstName: parts[0], lastName: "." };
  return { firstName: parts[0], lastName: parts.slice(1).join(" ") };
}

function mapSwaggerPatient(p: CloudPatient): Patient {
  const fullName =
    p.lastName && p.lastName !== "."
      ? `${p.firstName} ${p.lastName}`.trim()
      : p.firstName;
  const visits = p.visits ?? [];
  const lastVisitDate =
    visits.length > 0
      ? visits.map((v) => v.visitDate.slice(0, 10)).sort().reverse()[0]
      : null;
  return {
    id: p.id,
    fullName,
    birthYear: p.birthYear ?? null,
    birthDate: null,
    isBirthYearEstimated: p.birthYear != null,
    gender: (p.gender === "M" || p.gender === "F" ? p.gender : "") as "M" | "F" | "",
    phone: p.phone ?? "",
    address: "",
    notes: p.notes ?? "",
    createdAt: p.createdAt,
    updatedAt: p.updatedAt,
    visitCount: visits.length || undefined,
    lastVisitDate,
  };
}

function mapSwaggerVisit(v: CloudVisit, patientName?: string): Visit {
  return {
    id: v.id,
    patientId: v.patientId,
    patientName:
      patientName ?? (v.patient ? mapSwaggerPatient(v.patient).fullName : undefined),
    visitDate: v.visitDate.slice(0, 10),
    note: v.visitNote ?? "",
    createdAt: v.createdAt,
    updatedAt: v.updatedAt,
    proceduresCount: v.operations?.length,
    prescriptionsCount: v.prescriptions?.length,
  };
}

function mapSwaggerOperation(
  op: CloudOperation,
  opTypeNameMap?: Map<string, string>,
  patientName?: string
): Procedure {
  return {
    id: op.id,
    visitId: op.visitId,
    patientId: op.patientId,
    patientName,
    procedureTypeId: op.operationTypeId ?? null,
    procedureTypeName:
      (op.operationTypeId ? opTypeNameMap?.get(op.operationTypeId) : undefined) ??
      op.operationType?.name ??
      "Acte médical",
    details: op.notes ?? "",
    createdAt: op.createdAt,
    updatedAt: op.updatedAt,
    results: (op.resultFileIds ?? []).map((fid, idx) => ({
      id: `${op.id}-file-${idx}`,
      procedureId: op.id,
      resultText: `File ID: ${fid}`,
      attachmentId: fid,
      attachmentName: fid,
      createdAt: op.updatedAt,
    })),
  };
}

function mapSwaggerPrescription(
  rx: CloudPrescription,
  patientId = "",
  patientName?: string
): Prescription {
  return {
    id: rx.id,
    visitId: rx.visitId,
    patientId,
    patientName,
    templateId: rx.templateId ?? null,
    title: "Ordonnance",
    medications: rx.medications ?? [],
    notes: rx.notes ?? "",
    createdAt: rx.createdAt,
    updatedAt: rx.updatedAt,
  };
}

function mapSwaggerTemplate(tpl: CloudPrescriptionTemplate): PrescriptionTemplate {
  const hdr = (tpl.headerConfig ?? {}) as Record<string, unknown>;
  const ftr = (tpl.footerConfig ?? {}) as Record<string, unknown>;
  const meds = Array.isArray(hdr.medications) ? (hdr.medications as MedicationItem[]) : [];
  return {
    id: tpl.id,
    title: tpl.name,
    specialtyTag: typeof hdr.doctorTitle === "string" ? hdr.doctorTitle : "",
    medications: meds,
    notes: typeof ftr.signatureLabel === "string" ? ftr.signatureLabel : "",
    isDefault: tpl.isDefault,
    createdAt: tpl.createdAt,
    updatedAt: tpl.updatedAt,
  };
}

function base64ToBlob(dataUrlOrBase64: string, mimeType: string): Blob {
  const raw = dataUrlOrBase64.includes(",")
    ? dataUrlOrBase64.split(",")[1]
    : dataUrlOrBase64;
  const bytes = atob(raw);
  const arr = new Uint8Array(bytes.length);
  for (let i = 0; i < bytes.length; i++) {
    arr[i] = bytes.charCodeAt(i);
  }
  return new Blob([arr], { type: mimeType });
}

export const tbibApi = {
  // ── Doctor Profile ──────────────────────────────────────────────────────
  async getDoctorProfile(): Promise<DoctorProfile> {
    if (!isCloudMode() && isTauriRuntime()) {
      return invoke("get_doctor_profile");
    }
    const me = await activeApi().getDoctorMe();
    const record = !isCloudMode()
      ? await localSwaggerApi.getDoctorRecord()
      : null;
    return {
      id: 1,
      doctorName: me.fullName,
      specialty: me.specialty ?? "",
      clinicName: "",
      phone: record?.phone ?? "",
      address: record?.clinicAddress ?? "",
      headerNote: "",
      logoBase64: null,
      language: getStoredLanguage(),
      autoBackupEnabled: false,
      autoBackupPath: "",
      autoBackupKeepCount: 0,
      cloudBackupEnabled: isCloudMode(),
      cloudEndpoint: getCloudBaseUrl(),
      updatedAt: record?.updatedAt ?? nowIso(),
    };
  },

  async updateDoctorProfile(profile: DoctorProfile): Promise<DoctorProfile> {
    setStoredLanguage(profile.language);
    if (!isCloudMode() && isTauriRuntime()) {
      return invoke("update_doctor_profile", { profile });
    }
    const updated = await activeApi().updateDoctorMe({
      fullName: profile.doctorName,
      specialty: profile.specialty || undefined,
      phone: profile.phone || undefined,
      clinicAddress: profile.address || undefined,
    });
    return {
      ...profile,
      doctorName: updated.fullName,
      specialty: updated.specialty ?? "",
      phone: updated.phone ?? "",
      address: updated.clinicAddress ?? "",
      cloudBackupEnabled: isCloudMode(),
      cloudEndpoint: getCloudBaseUrl(),
      updatedAt: updated.updatedAt,
    };
  },

  // ── Dashboard ───────────────────────────────────────────────────────────
  async getDashboardStats(months: number): Promise<DashboardStats> {
    if (!isCloudMode() && isTauriRuntime()) {
      return invoke("get_dashboard_stats", { months });
    }
    const range = months >= 3 ? "90d" : months === 2 ? "60d" : "30d";
    const api = activeApi();
    const [daily, patients, visits] = await Promise.all([
      api.getDashboardStats({ range }),
      api.listPatients(),
      api.listVisits(),
    ]);
    const pMap = new Map(patients.map((p) => [p.id, mapSwaggerPatient(p).fullName]));
    const series = daily.map((d) => ({
      date: d.date.slice(0, 10),
      visits: d.count,
      uniquePatients: d.count,
    }));
    const visitsInPeriod = daily.reduce((acc, d) => acc + d.count, 0);
    const recentVisits = [...visits]
      .sort((a, b) => b.visitDate.localeCompare(a.visitDate))
      .slice(0, 8)
      .map((v) => mapSwaggerVisit(v, pMap.get(v.patientId)));

    return {
      totalPatients: patients.length,
      totalVisits: visits.length,
      visitsInPeriod,
      uniquePatientsInPeriod: new Set(visits.map((v) => v.patientId)).size,
      totalProcedures: visits.reduce((acc, v) => acc + (v.operations?.length ?? 0), 0),
      totalPrescriptions: visits.reduce((acc, v) => acc + (v.prescriptions?.length ?? 0), 0),
      series,
      recentVisits,
    };
  },

  // ── Patients ────────────────────────────────────────────────────────────
  async listPatients(query?: string): Promise<Patient[]> {
    if (!isCloudMode() && isTauriRuntime()) {
      return invoke("list_patients", { query });
    }
    const api = activeApi();
    const q = (query ?? "").trim();
    const rows = q ? await api.searchPatients(q, 50) : await api.listPatients();
    const visits = await api.listVisits();
    const countMap = new Map<string, { count: number; last: string | null }>();
    for (const v of visits) {
      const prev = countMap.get(v.patientId) ?? { count: 0, last: null };
      const d = v.visitDate.slice(0, 10);
      countMap.set(v.patientId, {
        count: prev.count + 1,
        last: !prev.last || d > prev.last ? d : prev.last,
      });
    }
    return rows.map((p) => {
      const stats = countMap.get(p.id);
      return {
        ...mapSwaggerPatient(p),
        visitCount: stats?.count ?? 0,
        lastVisitDate: stats?.last ?? null,
      };
    });
  },

  async getPatient(id: string): Promise<Patient> {
    if (!isCloudMode() && isTauriRuntime()) {
      return invoke("get_patient", { id });
    }
    const p = await activeApi().getPatientById(id);
    return mapSwaggerPatient(p);
  },

  async createPatient(input: CreatePatientInput): Promise<Patient> {
    if (!isCloudMode() && isTauriRuntime()) {
      return invoke("create_patient", { input });
    }
    const { firstName, lastName } = splitFullName(input.fullName);
    const birthYear =
      typeof input.birthDate === "string" && input.birthDate.trim()
        ? parseInt(input.birthDate.slice(0, 4), 10)
        : undefined;
    const created = await activeApi().createPatient({
      firstName,
      lastName,
      phone: input.phone || undefined,
      gender: input.gender || undefined,
      age: typeof input.age === "number" ? input.age : undefined,
      birthYear: birthYear != null && !Number.isNaN(birthYear) ? birthYear : undefined,
      notes: input.notes || undefined,
    });
    return mapSwaggerPatient(created);
  },

  async updatePatient(input: UpdatePatientInput): Promise<Patient> {
    if (!isCloudMode() && isTauriRuntime()) {
      return invoke("update_patient", { input });
    }
    const { firstName, lastName } = splitFullName(input.fullName);
    const birthYear =
      typeof input.birthDate === "string" && input.birthDate.trim()
        ? parseInt(input.birthDate.slice(0, 4), 10)
        : undefined;
    const updated = await activeApi().updatePatient(input.id, {
      firstName,
      lastName,
      phone: input.phone || undefined,
      gender: input.gender || undefined,
      age: typeof input.age === "number" ? input.age : undefined,
      birthYear: birthYear != null && !Number.isNaN(birthYear) ? birthYear : undefined,
      notes: input.notes || undefined,
    });
    return mapSwaggerPatient(updated);
  },

  async deletePatient(id: string): Promise<void> {
    if (!isCloudMode() && isTauriRuntime()) {
      return invoke("delete_patient", { id });
    }
    return activeApi().deletePatient(id);
  },

  // ── Visits ──────────────────────────────────────────────────────────────
  async listVisits(patientId?: string): Promise<Visit[]> {
    if (!isCloudMode() && isTauriRuntime()) {
      return invoke("list_visits", { patientId });
    }
    const api = activeApi();
    const [visits, patients] = await Promise.all([
      api.listVisits(patientId),
      api.listPatients(),
    ]);
    const pMap = new Map(patients.map((p) => [p.id, mapSwaggerPatient(p).fullName]));
    return visits
      .map((v) => mapSwaggerVisit(v, pMap.get(v.patientId)))
      .sort((a, b) => b.visitDate.localeCompare(a.visitDate));
  },

  async createVisit(patientId: string, visitDate?: string, note?: string): Promise<Visit> {
    if (!isCloudMode() && isTauriRuntime()) {
      return invoke("create_visit", { patientId, visitDate, note });
    }
    const created = await activeApi().createVisit({
      patientId,
      visitDate: visitDate && visitDate.trim() ? visitDate : todayYmd(),
      visitNote: note ?? "",
    });
    return mapSwaggerVisit(created);
  },

  async updateVisit(id: string, visitDate: string, note: string): Promise<void> {
    if (!isCloudMode() && isTauriRuntime()) {
      return invoke("update_visit", { id, visitDate, note });
    }
    await activeApi().updateVisit(id, { visitDate, visitNote: note });
  },

  async deleteVisit(id: string): Promise<void> {
    if (!isCloudMode() && isTauriRuntime()) {
      return invoke("delete_visit", { id });
    }
    return activeApi().deleteVisit(id);
  },

  // ── Operation Types ─────────────────────────────────────────────────────
  async listProcedureTypes(): Promise<ProcedureType[]> {
    if (!isCloudMode() && isTauriRuntime()) {
      return invoke("list_procedure_types");
    }
    const rows = await activeApi().listOperationTypes();
    return rows.map((ot, i) => ({
      id: ot.id,
      name: ot.name,
      category: "",
      defaultDescription: "",
      isActive: true,
      sortOrder: i + 1,
    }));
  },

  async saveProcedureType(input: {
    id?: string;
    name: string;
    category: string;
    defaultDescription: string;
    isActive: boolean;
  }): Promise<ProcedureType> {
    if (!isCloudMode() && isTauriRuntime()) {
      return invoke("save_procedure_type", input);
    }
    const api = activeApi();
    const res = input.id
      ? await api.updateOperationType(input.id, { name: input.name })
      : await api.createOperationType({ name: input.name });
    return {
      id: res.id,
      name: res.name,
      category: "",
      defaultDescription: "",
      isActive: true,
      sortOrder: 1,
    };
  },

  async deleteProcedureType(id: string): Promise<void> {
    if (!isCloudMode() && isTauriRuntime()) {
      return invoke("delete_procedure_type", { id });
    }
    return activeApi().deleteOperationType(id);
  },

  // ── Operations ──────────────────────────────────────────────────────────
  async listProcedures(patientId?: string, visitId?: string): Promise<Procedure[]> {
    if (!isCloudMode() && isTauriRuntime()) {
      return invoke("list_procedures", { patientId, visitId });
    }
    const api = activeApi();
    const opTypes = await api.listOperationTypes();
    const opTypeMap = new Map(opTypes.map((ot) => [ot.id, ot.name]));

    if (visitId) {
      const ops = await api.listOperationsByVisit(visitId);
      return ops.map((op) => mapSwaggerOperation(op, opTypeMap));
    }
    if (patientId) {
      const ops = await api.listOperationsByPatient(patientId);
      return ops.map((op) => mapSwaggerOperation(op, opTypeMap));
    }
    const [visits, patients] = await Promise.all([
      api.listVisits(),
      api.listPatients(),
    ]);
    const pMap = new Map(patients.map((p) => [p.id, mapSwaggerPatient(p).fullName]));
    const allOps: Procedure[] = [];
    for (const v of visits.slice(0, 30)) {
      const ops = v.operations ?? (await api.listOperationsByVisit(v.id));
      for (const op of ops) {
        allOps.push(mapSwaggerOperation(op, opTypeMap, pMap.get(op.patientId)));
      }
    }
    return allOps;
  },

  async createProcedure(input: {
    visitId: string;
    patientId: string;
    procedureTypeId?: string | null;
    procedureTypeName: string;
    details: string;
  }): Promise<Procedure> {
    if (!isCloudMode() && isTauriRuntime()) {
      return invoke("create_procedure", input);
    }
    const created = await activeApi().createOperation({
      visitId: input.visitId,
      patientId: input.patientId,
      operationTypeId: input.procedureTypeId ?? undefined,
      notes: input.details,
    });
    return {
      ...mapSwaggerOperation(created),
      procedureTypeName: input.procedureTypeName || "Acte médical",
    };
  },

  async deleteProcedure(id: string): Promise<void> {
    if (!isCloudMode() && isTauriRuntime()) {
      return invoke("delete_procedure", { id });
    }
    return activeApi().deleteOperation(id);
  },

  async addProcedureResult(input: {
    procedureId: string;
    resultText: string;
    attachmentId?: string | null;
  }): Promise<ProcedureResult> {
    if (!isCloudMode() && isTauriRuntime()) {
      return invoke("add_procedure_result", input);
    }
    const api = activeApi();
    const existing = await api.getOperationById(input.procedureId);
    const nextNotes = [existing.notes, input.resultText].filter(Boolean).join("\n");
    const nextFileIds = input.attachmentId
      ? Array.from(new Set([...(existing.resultFileIds ?? []), input.attachmentId]))
      : existing.resultFileIds ?? [];
    await api.updateOperation(input.procedureId, {
      notes: nextNotes,
      resultFileIds: nextFileIds,
    });
    return {
      id: crypto.randomUUID(),
      procedureId: input.procedureId,
      resultText: input.resultText,
      attachmentId: input.attachmentId ?? null,
      attachmentName: input.attachmentId ?? null,
      createdAt: nowIso(),
    };
  },

  // ── Prescription Templates ──────────────────────────────────────────────
  async listPrescriptionTemplates(): Promise<PrescriptionTemplate[]> {
    if (!isCloudMode() && isTauriRuntime()) {
      return invoke("list_prescription_templates");
    }
    const rows = await activeApi().listPrescriptionTemplates();
    return rows.map(mapSwaggerTemplate);
  },

  async savePrescriptionTemplate(input: {
    id?: string;
    title: string;
    specialtyTag: string;
    medications: MedicationItem[];
    notes: string;
    isDefault: boolean;
  }): Promise<PrescriptionTemplate> {
    if (!isCloudMode() && isTauriRuntime()) {
      return invoke("save_prescription_template", input);
    }
    const api = activeApi();
    const payload = {
      name: input.title,
      headerConfig: {
        doctorTitle: input.specialtyTag,
        medications: input.medications,
      },
      footerConfig: {
        signatureLabel: input.notes,
      },
      isDefault: input.isDefault,
    };
    const saved = input.id
      ? await api.updatePrescriptionTemplate(input.id, payload)
      : await api.createPrescriptionTemplate(payload);
    if (input.isDefault) {
      await api.setDefaultPrescriptionTemplate(saved.id);
    }
    return mapSwaggerTemplate(saved);
  },

  async deletePrescriptionTemplate(id: string): Promise<void> {
    if (!isCloudMode() && isTauriRuntime()) {
      return invoke("delete_prescription_template", { id });
    }
    return activeApi().deletePrescriptionTemplate(id);
  },

  // ── Prescriptions ───────────────────────────────────────────────────────
  async listPrescriptions(patientId?: string, visitId?: string): Promise<Prescription[]> {
    if (!isCloudMode() && isTauriRuntime()) {
      return invoke("list_prescriptions", { patientId, visitId });
    }
    const api = activeApi();
    if (visitId) {
      const rows = await api.listPrescriptionsByVisit(visitId);
      return rows.map((r) => mapSwaggerPrescription(r, patientId ?? ""));
    }
    const [visits, patients] = await Promise.all([
      api.listVisits(patientId),
      api.listPatients(),
    ]);
    const pMap = new Map(patients.map((p) => [p.id, mapSwaggerPatient(p).fullName]));
    const out: Prescription[] = [];
    for (const v of visits.slice(0, 30)) {
      const rows = v.prescriptions ?? (await api.listPrescriptionsByVisit(v.id));
      for (const r of rows) {
        out.push(mapSwaggerPrescription(r, v.patientId, pMap.get(v.patientId)));
      }
    }
    return out;
  },

  async createPrescription(input: {
    visitId: string;
    patientId: string;
    templateId?: string | null;
    title: string;
    medications: MedicationItem[];
    notes: string;
  }): Promise<Prescription> {
    if (!isCloudMode() && isTauriRuntime()) {
      return invoke("create_prescription", input);
    }
    const created = await activeApi().createPrescription({
      visitId: input.visitId,
      medications: input.medications,
      notes: input.notes,
      templateId: input.templateId ?? undefined,
    });
    return {
      ...mapSwaggerPrescription(created, input.patientId),
      title: input.title || "Ordonnance",
    };
  },

  async deletePrescription(id: string): Promise<void> {
    if (!isCloudMode() && isTauriRuntime()) {
      return invoke("delete_prescription", { id });
    }
    return activeApi().deletePrescription(id);
  },

  // ── Uploads / Attachments ───────────────────────────────────────────────
  async listAttachments(patientId?: string, visitId?: string): Promise<Attachment[]> {
    if (!isCloudMode() && isTauriRuntime()) {
      return invoke("list_attachments", { patientId, visitId });
    }
    const uploads = await activeApi().listUploads();
    return uploads
      .filter((u) => u.status === "COMPLETED")
      .map((u) => ({
        id: u.id,
        patientId: patientId ?? "",
        visitId: visitId ?? null,
        procedureId: u.operationId ?? null,
        fileName: u.originalFilename,
        storedPath: u.secureUrl ?? "",
        mimeType: u.contentType,
        sizeBytes: u.fileSize,
        createdAt: u.createdAt,
      }));
  },

  async saveAttachmentBytes(input: {
    patientId: string;
    visitId?: string | null;
    procedureId?: string | null;
    fileName: string;
    mimeType: string;
    dataBase64: string;
  }): Promise<Attachment> {
    if (!isCloudMode() && isTauriRuntime()) {
      return invoke("save_attachment_bytes", input);
    }
    const blob = base64ToBlob(input.dataBase64, input.mimeType);
    const api = activeApi();
    const init = await api.initiateUpload({
      filename: input.fileName,
      contentType: input.mimeType,
      fileSize: blob.size,
      operationId: input.procedureId ?? undefined,
    });
    if (isCloudMode()) {
      await cloudApi.uploadFileToCloudinary(init, blob, input.fileName);
    }
    const confirmed = await api.confirmUpload(init.uploadId, init.publicId);
    if (input.procedureId) {
      await api.attachResultFiles(input.procedureId, [confirmed.id]);
    }
    return {
      id: confirmed.id,
      patientId: input.patientId,
      visitId: input.visitId ?? null,
      procedureId: input.procedureId ?? null,
      fileName: confirmed.originalFilename,
      storedPath: confirmed.secureUrl ?? "",
      mimeType: confirmed.contentType,
      sizeBytes: confirmed.fileSize,
      createdAt: confirmed.createdAt,
    };
  },

  async readAttachmentBase64(id: string): Promise<string> {
    if (!isCloudMode() && isTauriRuntime()) {
      return invoke("read_attachment_base64", { id });
    }
    return "";
  },

  async deleteAttachment(id: string): Promise<void> {
    if (!isCloudMode() && isTauriRuntime()) {
      return invoke("delete_attachment", { id });
    }
  },

  // ── Backups (Tauri Desktop only) ────────────────────────────────────────
  async listBackups(): Promise<BackupRecord[]> {
    if (isTauriRuntime()) return invoke("list_backups");
    return [];
  },

  async createLocalBackup(customDir?: string): Promise<BackupRecord> {
    if (isTauriRuntime()) return invoke("create_local_backup", { customDir });
    throw new Error("Local ZIP backup is available in the Tauri desktop runtime.");
  },

  async createEncryptedCloudBackup(passphrase: string, customDir?: string): Promise<BackupRecord> {
    if (isTauriRuntime()) return invoke("create_encrypted_cloud_backup", { passphrase, customDir });
    throw new Error("Encrypted backup is available in the Tauri desktop runtime.");
  },

  async restoreFromBackup(archivePath: string, passphrase?: string): Promise<void> {
    if (isTauriRuntime()) return invoke("restore_from_backup", { archivePath, passphrase });
    throw new Error("Restore from file is available in the Tauri desktop runtime.");
  },

  // ── Payments (not in Swagger spec; returns empty outside Tauri) ─────────
  async listPayments(): Promise<Payment[]> {
    if (!isCloudMode() && isTauriRuntime()) return invoke("list_payments");
    return [];
  },

  async createPayment(input: {
    patientId?: string | null;
    visitId?: string | null;
    title: string;
    amountDa: number;
    kind: PaymentKind;
    method: string;
    paymentDate?: string;
  }): Promise<Payment> {
    if (!isCloudMode() && isTauriRuntime()) return invoke("create_payment", input);
    throw new Error("Payments are not part of the Swagger backend API.");
  },

  async deletePayment(id: string): Promise<void> {
    if (!isCloudMode() && isTauriRuntime()) return invoke("delete_payment", { id });
  },
};
