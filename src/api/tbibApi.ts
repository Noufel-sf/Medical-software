import { invoke } from "@tauri-apps/api/core";
import { cloudApi, getCloudBaseUrl } from "./cloudApi";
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

export function getDataMode(): DataMode {
  try {
    const saved = localStorage.getItem(DATA_MODE_KEY);
    return saved === "local" ? "local" : "cloud";
  } catch {
    return "cloud";
  }
}

export function setDataModeStorage(mode: DataMode): void {
  try {
    localStorage.setItem(DATA_MODE_KEY, mode);
  } catch {
    // ignore
  }
}

const isCloudMode = (): boolean => getDataMode() === "cloud";

function splitFullName(fullName: string): { firstName: string; lastName: string } {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return { firstName: "Patient", lastName: "." };
  if (parts.length === 1) return { firstName: parts[0], lastName: "." };
  return { firstName: parts[0], lastName: parts.slice(1).join(" ") };
}

function mapCloudPatient(p: CloudPatient): Patient {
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
    isBirthYearEstimated: Boolean(p.birthYear),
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

function mapCloudVisit(v: CloudVisit, patientName?: string): Visit {
  return {
    id: v.id,
    patientId: v.patientId,
    patientName:
      patientName ??
      (v.patient ? mapCloudPatient(v.patient).fullName : undefined),
    visitDate: v.visitDate.slice(0, 10),
    note: v.visitNote ?? "",
    createdAt: v.createdAt,
    updatedAt: v.updatedAt,
    proceduresCount: v.operations?.length,
    prescriptionsCount: v.prescriptions?.length,
  };
}

function mapCloudOperation(op: CloudOperation, patientName?: string): Procedure {
  return {
    id: op.id,
    visitId: op.visitId,
    patientId: op.patientId,
    patientName,
    procedureTypeId: op.operationTypeId ?? null,
    procedureTypeName: op.operationType?.name ?? "Acte médical",
    details: op.notes ?? "",
    createdAt: op.createdAt,
    updatedAt: op.updatedAt,
    results: (op.resultFileIds ?? []).map((fid, idx) => ({
      id: `${op.id}-file-${idx}`,
      procedureId: op.id,
      resultText: `Fichier cloud attaché (${fid})`,
      attachmentId: fid,
      attachmentName: fid,
      createdAt: op.updatedAt,
    })),
  };
}

function mapCloudPrescription(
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

function mapCloudTemplate(tpl: CloudPrescriptionTemplate): PrescriptionTemplate {
  const hdr = (tpl.headerConfig ?? {}) as Record<string, unknown>;
  const ftr = (tpl.footerConfig ?? {}) as Record<string, unknown>;
  const meds = Array.isArray(hdr.medications) ? (hdr.medications as MedicationItem[]) : [];
  return {
    id: tpl.id,
    title: tpl.name,
    specialtyTag: typeof hdr.specialtyTag === "string" ? hdr.specialtyTag : "",
    medications: meds,
    notes: typeof ftr.notes === "string" ? ftr.notes : "",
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

const STORAGE_KEY = "tbib_local_store_v2";

interface LocalStore {
  profile: DoctorProfile;
  patients: Patient[];
  visits: Visit[];
  procedureTypes: ProcedureType[];
  procedures: Procedure[];
  templates: PrescriptionTemplate[];
  prescriptions: Prescription[];
  attachments: Attachment[];
  attachmentData: Record<string, string>;
  backups: BackupRecord[];
  payments?: Payment[];
}

function nowIso() {
  return new Date().toISOString();
}

function todayYmd() {
  return new Date().toISOString().slice(0, 10);
}

function uid() {
  return crypto.randomUUID();
}

function createInitialStore(): LocalStore {
  const now = nowIso();
  return {
    profile: {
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
      cloudEndpoint: getCloudBaseUrl(),
      updatedAt: now,
    },
    patients: [],
    visits: [],
    procedureTypes: [],
    procedures: [],
    templates: [],
    prescriptions: [],
    attachments: [],
    attachmentData: {},
    backups: [],
    payments: [],
  };
}

function loadStore(): LocalStore {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw) as LocalStore;
  } catch {
    // ignore corrupted cache
  }
  const init = createInitialStore();
  saveStore(init);
  return init;
}

function saveStore(store: LocalStore) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
}

function resolveBirthFields(age?: number | null, birthDate?: string | null) {
  const currentYear = new Date().getFullYear();
  if (birthDate && birthDate.trim()) {
    const year = parseInt(birthDate.slice(0, 4), 10);
    if (!Number.isNaN(year)) {
      return { birthYear: year, birthDate: birthDate.trim(), isBirthYearEstimated: false };
    }
  }
  if (typeof age === "number" && age >= 0 && age <= 130) {
    return { birthYear: currentYear - age, birthDate: null, isBirthYearEstimated: true };
  }
  return { birthYear: null, birthDate: null, isBirthYearEstimated: false };
}

export const tbibApi = {
  async getDoctorProfile(): Promise<DoctorProfile> {
    if (isCloudMode()) {
      const local = loadStore().profile;
      const me = await cloudApi.getDoctorMe();
      return {
        ...local,
        doctorName: me.fullName,
        specialty: me.specialty ?? "",
        cloudBackupEnabled: true,
        cloudEndpoint: getCloudBaseUrl(),
      };
    }
    if (isTauriRuntime()) return invoke("get_doctor_profile");
    return loadStore().profile;
  },

  async updateDoctorProfile(profile: DoctorProfile): Promise<DoctorProfile> {
    if (isCloudMode()) {
      const updated = await cloudApi.updateDoctorMe({
        fullName: profile.doctorName,
        specialty: profile.specialty,
        phone: profile.phone,
        clinicAddress: profile.address,
      });
      const s = loadStore();
      s.profile = {
        ...profile,
        doctorName: updated.fullName,
        specialty: updated.specialty ?? profile.specialty,
        phone: updated.phone ?? profile.phone,
        address: updated.clinicAddress ?? profile.address,
        cloudBackupEnabled: true,
        cloudEndpoint: getCloudBaseUrl(),
        updatedAt: updated.updatedAt,
      };
      saveStore(s);
      return s.profile;
    }
    if (isTauriRuntime()) return invoke("update_doctor_profile", { profile });
    const s = loadStore();
    s.profile = { ...profile, updatedAt: nowIso() };
    saveStore(s);
    return s.profile;
  },

  async getDashboardStats(months: number): Promise<DashboardStats> {
    if (isCloudMode()) {
      const range = months >= 3 ? "90d" : months === 2 ? "60d" : "30d";
      const [daily, patients, visits] = await Promise.all([
        cloudApi.getDashboardStats({ range }),
        cloudApi.listPatients(),
        cloudApi.listVisits(),
      ]);
      const pMap = new Map(patients.map((p) => [p.id, mapCloudPatient(p).fullName]));
      const series = daily.map((d) => ({
        date: d.date.slice(0, 10),
        visits: d.count,
        uniquePatients: d.count,
      }));
      const visitsInPeriod = daily.reduce((acc, d) => acc + d.count, 0);
      const recentVisits = [...visits]
        .sort((a, b) => b.visitDate.localeCompare(a.visitDate))
        .slice(0, 8)
        .map((v) => mapCloudVisit(v, pMap.get(v.patientId)));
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
    }
    if (isTauriRuntime()) return invoke("get_dashboard_stats", { months });
    const s = loadStore();
    const days = Math.max(1, months) * 30;
    const end = new Date();
    const start = new Date(Date.now() - days * 86400000);
    const startStr = start.toISOString().slice(0, 10);

    const inPeriod = s.visits.filter((v) => v.visitDate >= startStr);
    const uniquePatientsInPeriod = new Set(inPeriod.map((v) => v.patientId)).size;

    const byDate = new Map<string, { visits: number; patients: Set<string> }>();
    for (const v of inPeriod) {
      const entry = byDate.get(v.visitDate) ?? { visits: 0, patients: new Set() };
      entry.visits += 1;
      entry.patients.add(v.patientId);
      byDate.set(v.visitDate, entry);
    }

    const series = [];
    for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
      const key = d.toISOString().slice(0, 10);
      const val = byDate.get(key);
      series.push({
        date: key,
        visits: val ? val.visits : 0,
        uniquePatients: val ? val.patients.size : 0,
      });
    }

    const patientMap = new Map(s.patients.map((p) => [p.id, p.fullName]));
    const recentVisits = [...s.visits]
      .sort((a, b) => b.visitDate.localeCompare(a.visitDate))
      .slice(0, 8)
      .map((v) => ({
        ...v,
        patientName: patientMap.get(v.patientId) ?? "Patient",
        proceduresCount: s.procedures.filter((p) => p.visitId === v.id).length,
        prescriptionsCount: s.prescriptions.filter((r) => r.visitId === v.id).length,
      }));

    return {
      totalPatients: s.patients.length,
      totalVisits: s.visits.length,
      visitsInPeriod: inPeriod.length,
      uniquePatientsInPeriod,
      totalProcedures: s.procedures.length,
      totalPrescriptions: s.prescriptions.length,
      series,
      recentVisits,
    };
  },

  async listPatients(query?: string): Promise<Patient[]> {
    if (isCloudMode()) {
      const q = (query ?? "").trim();
      const rows = q
        ? await cloudApi.searchPatients(q, 50)
        : await cloudApi.listPatients();
      return rows.map(mapCloudPatient);
    }
    if (isTauriRuntime()) return invoke("list_patients", { query });
    const s = loadStore();
    const q = (query ?? "").trim().toLowerCase();
    const filtered = q
      ? s.patients.filter(
          (p) =>
            p.fullName.toLowerCase().includes(q) || p.phone.toLowerCase().includes(q)
        )
      : s.patients;

    return filtered.map((p) => {
      const pVisits = s.visits.filter((v) => v.patientId === p.id);
      const last = pVisits.map((v) => v.visitDate).sort().reverse()[0] ?? null;
      return { ...p, visitCount: pVisits.length, lastVisitDate: last };
    });
  },

  async getPatient(id: string): Promise<Patient> {
    if (isCloudMode()) {
      const p = await cloudApi.getPatientById(id);
      return mapCloudPatient(p);
    }
    if (isTauriRuntime()) return invoke("get_patient", { id });
    const s = loadStore();
    const p = s.patients.find((x) => x.id === id);
    if (!p) throw new Error("Patient not found");
    const pVisits = s.visits.filter((v) => v.patientId === p.id);
    return {
      ...p,
      visitCount: pVisits.length,
      lastVisitDate: pVisits.map((v) => v.visitDate).sort().reverse()[0] ?? null,
    };
  },

  async createPatient(input: CreatePatientInput): Promise<Patient> {
    if (isCloudMode()) {
      const { firstName, lastName } = splitFullName(input.fullName);
      const birthYear =
        typeof input.birthDate === "string" && input.birthDate.trim()
          ? parseInt(input.birthDate.slice(0, 4), 10)
          : undefined;
      const created = await cloudApi.createPatient({
        firstName,
        lastName,
        phone: input.phone || undefined,
        gender: input.gender || undefined,
        age: typeof input.age === "number" ? input.age : undefined,
        birthYear: Number.isNaN(birthYear) ? undefined : birthYear,
        notes: input.notes || undefined,
      });
      return mapCloudPatient(created);
    }
    if (isTauriRuntime()) return invoke("create_patient", { input });
    const s = loadStore();
    const now = nowIso();
    const resolved = resolveBirthFields(input.age, input.birthDate);
    const pat: Patient = {
      id: uid(),
      fullName: input.fullName.trim(),
      ...resolved,
      gender: (input.gender as "M" | "F" | "") ?? "",
      phone: input.phone ?? "",
      address: input.address ?? "",
      notes: input.notes ?? "",
      createdAt: now,
      updatedAt: now,
      visitCount: 0,
      lastVisitDate: null,
    };
    s.patients.unshift(pat);
    saveStore(s);
    return pat;
  },

  async updatePatient(input: UpdatePatientInput): Promise<Patient> {
    if (isCloudMode()) {
      const { firstName, lastName } = splitFullName(input.fullName);
      const birthYear =
        typeof input.birthDate === "string" && input.birthDate.trim()
          ? parseInt(input.birthDate.slice(0, 4), 10)
          : undefined;
      const updated = await cloudApi.updatePatient(input.id, {
        firstName,
        lastName,
        phone: input.phone || undefined,
        gender: input.gender || undefined,
        age: typeof input.age === "number" ? input.age : undefined,
        birthYear: Number.isNaN(birthYear) ? undefined : birthYear,
        notes: input.notes || undefined,
      });
      return mapCloudPatient(updated);
    }
    if (isTauriRuntime()) return invoke("update_patient", { input });
    const s = loadStore();
    const idx = s.patients.findIndex((p) => p.id === input.id);
    if (idx === -1) throw new Error("Patient not found");
    const resolved = resolveBirthFields(input.age, input.birthDate);
    s.patients[idx] = {
      ...s.patients[idx],
      fullName: input.fullName.trim(),
      ...resolved,
      gender: (input.gender as "M" | "F" | "") ?? "",
      phone: input.phone ?? "",
      address: input.address ?? "",
      notes: input.notes ?? "",
      updatedAt: nowIso(),
    };
    saveStore(s);
    return s.patients[idx];
  },

  async deletePatient(id: string): Promise<void> {
    if (isCloudMode()) return cloudApi.deletePatient(id);
    if (isTauriRuntime()) return invoke("delete_patient", { id });
    const s = loadStore();
    s.patients = s.patients.filter((p) => p.id !== id);
    s.visits = s.visits.filter((v) => v.patientId !== id);
    s.procedures = s.procedures.filter((pr) => pr.patientId !== id);
    s.prescriptions = s.prescriptions.filter((rx) => rx.patientId !== id);
    s.attachments = s.attachments.filter((a) => a.patientId !== id);
    saveStore(s);
  },

  async listVisits(patientId?: string): Promise<Visit[]> {
    if (isCloudMode()) {
      const [visits, patients] = await Promise.all([
        cloudApi.listVisits(patientId),
        cloudApi.listPatients(),
      ]);
      const pMap = new Map(patients.map((p) => [p.id, mapCloudPatient(p).fullName]));
      return visits
        .map((v) => mapCloudVisit(v, pMap.get(v.patientId)))
        .sort((a, b) => b.visitDate.localeCompare(a.visitDate));
    }
    if (isTauriRuntime()) return invoke("list_visits", { patientId });
    const s = loadStore();
    const pMap = new Map(s.patients.map((p) => [p.id, p.fullName]));
    return s.visits
      .filter((v) => !patientId || v.patientId === patientId)
      .sort((a, b) => b.visitDate.localeCompare(a.visitDate))
      .map((v) => ({
        ...v,
        patientName: pMap.get(v.patientId) ?? "Patient",
        proceduresCount: s.procedures.filter((pr) => pr.visitId === v.id).length,
        prescriptionsCount: s.prescriptions.filter((rx) => rx.visitId === v.id).length,
      }));
  },

  async createVisit(patientId: string, visitDate?: string, note?: string): Promise<Visit> {
    if (isCloudMode()) {
      const created = await cloudApi.createVisit({
        patientId,
        visitDate: visitDate && visitDate.trim() ? visitDate : todayYmd(),
        visitNote: note ?? "",
      });
      return mapCloudVisit(created);
    }
    if (isTauriRuntime()) return invoke("create_visit", { patientId, visitDate, note });
    const s = loadStore();
    const now = nowIso();
    const p = s.patients.find((x) => x.id === patientId);
    const v: Visit = {
      id: uid(),
      patientId,
      patientName: p?.fullName ?? "",
      visitDate: visitDate && visitDate.trim() ? visitDate : todayYmd(),
      note: note ?? "",
      createdAt: now,
      updatedAt: now,
      proceduresCount: 0,
      prescriptionsCount: 0,
    };
    s.visits.unshift(v);
    saveStore(s);
    return v;
  },

  async updateVisit(id: string, visitDate: string, note: string): Promise<void> {
    if (isCloudMode()) {
      await cloudApi.updateVisit(id, { visitDate, visitNote: note });
      return;
    }
    if (isTauriRuntime()) return invoke("update_visit", { id, visitDate, note });
    const s = loadStore();
    const v = s.visits.find((x) => x.id === id);
    if (v) {
      v.visitDate = visitDate;
      v.note = note;
      v.updatedAt = nowIso();
      saveStore(s);
    }
  },

  async deleteVisit(id: string): Promise<void> {
    if (isCloudMode()) return cloudApi.deleteVisit(id);
    if (isTauriRuntime()) return invoke("delete_visit", { id });
    const s = loadStore();
    s.visits = s.visits.filter((v) => v.id !== id);
    s.procedures = s.procedures.filter((p) => p.visitId !== id);
    s.prescriptions = s.prescriptions.filter((r) => r.visitId !== id);
    saveStore(s);
  },

  async listProcedureTypes(): Promise<ProcedureType[]> {
    if (isCloudMode()) {
      const rows = await cloudApi.listOperationTypes();
      return rows.map((ot, i) => ({
        id: ot.id,
        name: ot.name,
        category: "Général",
        defaultDescription: "",
        isActive: true,
        sortOrder: i + 1,
      }));
    }
    if (isTauriRuntime()) return invoke("list_procedure_types");
    return loadStore().procedureTypes;
  },

  async saveProcedureType(input: {
    id?: string;
    name: string;
    category: string;
    defaultDescription: string;
    isActive: boolean;
  }): Promise<ProcedureType> {
    if (isCloudMode()) {
      const res = input.id
        ? await cloudApi.updateOperationType(input.id, { name: input.name })
        : await cloudApi.createOperationType({ name: input.name });
      return {
        id: res.id,
        name: res.name,
        category: input.category || "Général",
        defaultDescription: input.defaultDescription || "",
        isActive: input.isActive,
        sortOrder: 1,
      };
    }
    if (isTauriRuntime()) return invoke("save_procedure_type", input);
    const s = loadStore();
    const existing = input.id ? s.procedureTypes.find((t) => t.id === input.id) : undefined;
    if (existing) {
      Object.assign(existing, input);
      saveStore(s);
      return existing;
    }
    const created: ProcedureType = {
      id: uid(),
      name: input.name,
      category: input.category,
      defaultDescription: input.defaultDescription,
      isActive: input.isActive,
      sortOrder: s.procedureTypes.length + 1,
    };
    s.procedureTypes.push(created);
    saveStore(s);
    return created;
  },

  async deleteProcedureType(id: string): Promise<void> {
    if (isCloudMode()) return cloudApi.deleteOperationType(id);
    if (isTauriRuntime()) return invoke("delete_procedure_type", { id });
    const s = loadStore();
    s.procedureTypes = s.procedureTypes.filter((t) => t.id !== id);
    saveStore(s);
  },

  async listProcedures(patientId?: string, visitId?: string): Promise<Procedure[]> {
    if (isCloudMode()) {
      if (visitId) {
        const ops = await cloudApi.listOperationsByVisit(visitId);
        return ops.map((op) => mapCloudOperation(op));
      }
      if (patientId) {
        const ops = await cloudApi.listOperationsByPatient(patientId);
        return ops.map((op) => mapCloudOperation(op));
      }
      const [visits, patients] = await Promise.all([
        cloudApi.listVisits(),
        cloudApi.listPatients(),
      ]);
      const pMap = new Map(patients.map((p) => [p.id, mapCloudPatient(p).fullName]));
      const allOps: Procedure[] = [];
      for (const v of visits.slice(0, 30)) {
        const ops = v.operations ?? (await cloudApi.listOperationsByVisit(v.id));
        for (const op of ops) {
          allOps.push(mapCloudOperation(op, pMap.get(op.patientId)));
        }
      }
      return allOps;
    }
    if (isTauriRuntime()) return invoke("list_procedures", { patientId, visitId });
    const s = loadStore();
    const pMap = new Map(s.patients.map((p) => [p.id, p.fullName]));
    return s.procedures
      .filter((pr) => (!patientId || pr.patientId === patientId) && (!visitId || pr.visitId === visitId))
      .map((pr) => ({ ...pr, patientName: pMap.get(pr.patientId) ?? "Patient" }));
  },

  async createProcedure(input: {
    visitId: string;
    patientId: string;
    procedureTypeId?: string | null;
    procedureTypeName: string;
    details: string;
  }): Promise<Procedure> {
    if (isCloudMode()) {
      const created = await cloudApi.createOperation({
        visitId: input.visitId,
        patientId: input.patientId,
        operationTypeId: input.procedureTypeId ?? undefined,
        notes: input.details,
      });
      return {
        ...mapCloudOperation(created),
        procedureTypeName: input.procedureTypeName || "Acte médical",
      };
    }
    if (isTauriRuntime()) return invoke("create_procedure", input);
    const s = loadStore();
    const now = nowIso();
    const pr: Procedure = {
      id: uid(),
      visitId: input.visitId,
      patientId: input.patientId,
      procedureTypeId: input.procedureTypeId ?? null,
      procedureTypeName: input.procedureTypeName,
      details: input.details,
      createdAt: now,
      updatedAt: now,
      results: [],
    };
    s.procedures.unshift(pr);
    saveStore(s);
    return pr;
  },

  async deleteProcedure(id: string): Promise<void> {
    if (isCloudMode()) return cloudApi.deleteOperation(id);
    if (isTauriRuntime()) return invoke("delete_procedure", { id });
    const s = loadStore();
    s.procedures = s.procedures.filter((p) => p.id !== id);
    saveStore(s);
  },

  async addProcedureResult(input: {
    procedureId: string;
    resultText: string;
    attachmentId?: string | null;
  }): Promise<ProcedureResult> {
    if (isCloudMode()) {
      const existing = await cloudApi.getOperationById(input.procedureId);
      const nextNotes = [existing.notes, input.resultText].filter(Boolean).join("\n");
      const nextFileIds = input.attachmentId
        ? Array.from(new Set([...(existing.resultFileIds ?? []), input.attachmentId]))
        : existing.resultFileIds ?? [];
      await cloudApi.updateOperation(input.procedureId, {
        notes: nextNotes,
        resultFileIds: nextFileIds,
      });
      return {
        id: uid(),
        procedureId: input.procedureId,
        resultText: input.resultText,
        attachmentId: input.attachmentId ?? null,
        attachmentName: input.attachmentId ?? null,
        createdAt: nowIso(),
      };
    }
    if (isTauriRuntime()) return invoke("add_procedure_result", input);
    const s = loadStore();
    const pr = s.procedures.find((x) => x.id === input.procedureId);
    if (!pr) throw new Error("Procedure not found");
    const att = input.attachmentId ? s.attachments.find((a) => a.id === input.attachmentId) : undefined;
    const res: ProcedureResult = {
      id: uid(),
      procedureId: input.procedureId,
      resultText: input.resultText,
      attachmentId: input.attachmentId ?? null,
      attachmentName: att?.fileName ?? null,
      createdAt: nowIso(),
    };
    pr.results.unshift(res);
    pr.updatedAt = nowIso();
    saveStore(s);
    return res;
  },

  async listPrescriptionTemplates(): Promise<PrescriptionTemplate[]> {
    if (isCloudMode()) {
      const rows = await cloudApi.listPrescriptionTemplates();
      return rows.map(mapCloudTemplate);
    }
    if (isTauriRuntime()) return invoke("list_prescription_templates");
    return loadStore().templates;
  },

  async savePrescriptionTemplate(input: {
    id?: string;
    title: string;
    specialtyTag: string;
    medications: MedicationItem[];
    notes: string;
    isDefault: boolean;
  }): Promise<PrescriptionTemplate> {
    if (isCloudMode()) {
      const payload = {
        name: input.title,
        headerConfig: {
          specialtyTag: input.specialtyTag,
          medications: input.medications,
        },
        footerConfig: {
          notes: input.notes,
        },
        isDefault: input.isDefault,
      };
      const saved = input.id
        ? await cloudApi.updatePrescriptionTemplate(input.id, payload)
        : await cloudApi.createPrescriptionTemplate(payload);
      if (input.isDefault) {
        await cloudApi.setDefaultPrescriptionTemplate(saved.id);
      }
      return mapCloudTemplate(saved);
    }
    if (isTauriRuntime()) return invoke("save_prescription_template", input);
    const s = loadStore();
    const now = nowIso();
    if (input.isDefault) {
      s.templates.forEach((t) => (t.isDefault = false));
    }
    const existing = input.id ? s.templates.find((t) => t.id === input.id) : undefined;
    if (existing) {
      Object.assign(existing, { ...input, updatedAt: now });
      saveStore(s);
      return existing;
    }
    const created: PrescriptionTemplate = {
      id: uid(),
      title: input.title,
      specialtyTag: input.specialtyTag,
      medications: input.medications,
      notes: input.notes,
      isDefault: input.isDefault,
      createdAt: now,
      updatedAt: now,
    };
    s.templates.push(created);
    saveStore(s);
    return created;
  },

  async deletePrescriptionTemplate(id: string): Promise<void> {
    if (isCloudMode()) return cloudApi.deletePrescriptionTemplate(id);
    if (isTauriRuntime()) return invoke("delete_prescription_template", { id });
    const s = loadStore();
    s.templates = s.templates.filter((t) => t.id !== id);
    saveStore(s);
  },

  async listPrescriptions(patientId?: string, visitId?: string): Promise<Prescription[]> {
    if (isCloudMode()) {
      if (visitId) {
        const rows = await cloudApi.listPrescriptionsByVisit(visitId);
        return rows.map((r) => mapCloudPrescription(r, patientId ?? ""));
      }
      const [visits, patients] = await Promise.all([
        cloudApi.listVisits(patientId),
        cloudApi.listPatients(),
      ]);
      const pMap = new Map(patients.map((p) => [p.id, mapCloudPatient(p).fullName]));
      const out: Prescription[] = [];
      for (const v of visits.slice(0, 30)) {
        const rows = v.prescriptions ?? (await cloudApi.listPrescriptionsByVisit(v.id));
        for (const r of rows) {
          out.push(mapCloudPrescription(r, v.patientId, pMap.get(v.patientId)));
        }
      }
      return out;
    }
    if (isTauriRuntime()) return invoke("list_prescriptions", { patientId, visitId });
    const s = loadStore();
    const pMap = new Map(s.patients.map((p) => [p.id, p.fullName]));
    return s.prescriptions
      .filter((rx) => (!patientId || rx.patientId === patientId) && (!visitId || rx.visitId === visitId))
      .map((rx) => ({ ...rx, patientName: pMap.get(rx.patientId) ?? "Patient" }));
  },

  async createPrescription(input: {
    visitId: string;
    patientId: string;
    templateId?: string | null;
    title: string;
    medications: MedicationItem[];
    notes: string;
  }): Promise<Prescription> {
    if (isCloudMode()) {
      const created = await cloudApi.createPrescription({
        visitId: input.visitId,
        medications: input.medications,
        notes: input.notes,
        templateId: input.templateId ?? undefined,
      });
      return {
        ...mapCloudPrescription(created, input.patientId),
        title: input.title || "Ordonnance",
      };
    }
    if (isTauriRuntime()) return invoke("create_prescription", input);
    const s = loadStore();
    const now = nowIso();
    const rx: Prescription = {
      id: uid(),
      visitId: input.visitId,
      patientId: input.patientId,
      templateId: input.templateId ?? null,
      title: input.title,
      medications: JSON.parse(JSON.stringify(input.medications)), // Snapshot!
      notes: input.notes,
      createdAt: now,
      updatedAt: now,
    };
    s.prescriptions.unshift(rx);
    saveStore(s);
    return rx;
  },

  async deletePrescription(id: string): Promise<void> {
    if (isCloudMode()) return cloudApi.deletePrescription(id);
    if (isTauriRuntime()) return invoke("delete_prescription", { id });
    const s = loadStore();
    s.prescriptions = s.prescriptions.filter((r) => r.id !== id);
    saveStore(s);
  },

  async listAttachments(patientId?: string, visitId?: string): Promise<Attachment[]> {
    if (isCloudMode()) {
      const uploads = await cloudApi.listUploads();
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
    }
    if (isTauriRuntime()) return invoke("list_attachments", { patientId, visitId });
    const s = loadStore();
    return s.attachments.filter(
      (a) => (!patientId || a.patientId === patientId) && (!visitId || a.visitId === visitId)
    );
  },

  async saveAttachmentBytes(input: {
    patientId: string;
    visitId?: string | null;
    procedureId?: string | null;
    fileName: string;
    mimeType: string;
    dataBase64: string;
  }): Promise<Attachment> {
    if (isCloudMode()) {
      const blob = base64ToBlob(input.dataBase64, input.mimeType);
      const init = await cloudApi.initiateUpload({
        filename: input.fileName,
        contentType: input.mimeType,
        fileSize: blob.size,
        operationId: input.procedureId ?? undefined,
      });
      await cloudApi.uploadFileToCloudinary(init, blob, input.fileName);
      const confirmed = await cloudApi.confirmUpload(init.uploadId, init.publicId);
      if (input.procedureId) {
        await cloudApi.attachResultFiles(input.procedureId, [confirmed.id]);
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
    }
    if (isTauriRuntime()) return invoke("save_attachment_bytes", input);
    const s = loadStore();
    const id = uid();
    const att: Attachment = {
      id,
      patientId: input.patientId,
      visitId: input.visitId ?? null,
      procedureId: input.procedureId ?? null,
      fileName: input.fileName,
      storedPath: `local://${id}`,
      mimeType: input.mimeType,
      sizeBytes: Math.round((input.dataBase64.length * 3) / 4),
      createdAt: nowIso(),
    };
    s.attachments.unshift(att);
    s.attachmentData[id] = input.dataBase64;
    saveStore(s);
    return att;
  },

  async readAttachmentBase64(id: string): Promise<string> {
    if (isTauriRuntime()) return invoke("read_attachment_base64", { id });
    return loadStore().attachmentData[id] ?? "";
  },

  async deleteAttachment(id: string): Promise<void> {
    if (isTauriRuntime()) return invoke("delete_attachment", { id });
    const s = loadStore();
    s.attachments = s.attachments.filter((a) => a.id !== id);
    delete s.attachmentData[id];
    saveStore(s);
  },

  async listBackups(): Promise<BackupRecord[]> {
    if (isTauriRuntime()) return invoke("list_backups");
    return loadStore().backups;
  },

  async createLocalBackup(customDir?: string): Promise<BackupRecord> {
    if (isTauriRuntime()) return invoke("create_local_backup", { customDir });
    const s = loadStore();
    const payload = JSON.stringify(s);
    const rec: BackupRecord = {
      id: uid(),
      backupType: "local_manual",
      filePath: `${customDir || s.profile.autoBackupPath}/tbib_backup_${Date.now()}.zip`,
      sizeBytes: payload.length,
      checksumSha256: "preview-sha256-" + Date.now().toString(16),
      isEncrypted: false,
      status: "completed",
      createdAt: nowIso(),
    };
    s.backups.unshift(rec);
    saveStore(s);
    return rec;
  },

  async createEncryptedCloudBackup(passphrase: string, customDir?: string): Promise<BackupRecord> {
    if (isTauriRuntime()) return invoke("create_encrypted_cloud_backup", { passphrase, customDir });
    if (passphrase.trim().length < 6) throw new Error("Passphrase must be at least 6 characters");
    const s = loadStore();
    const payload = JSON.stringify(s);
    const rec: BackupRecord = {
      id: uid(),
      backupType: "cloud_encrypted",
      filePath: `${customDir || s.profile.autoBackupPath}/tbib_cloud_${Date.now()}.tbib.enc`,
      sizeBytes: payload.length,
      checksumSha256: "aes256gcm-" + Date.now().toString(16),
      isEncrypted: true,
      status: "encrypted_ready",
      createdAt: nowIso(),
    };
    s.backups.unshift(rec);
    saveStore(s);
    return rec;
  },

  async restoreFromBackup(archivePath: string, passphrase?: string): Promise<void> {
    if (isTauriRuntime()) return invoke("restore_from_backup", { archivePath, passphrase });
    throw new Error("Restore from file is available in the Tauri desktop runtime.");
  },

  async listPayments(): Promise<Payment[]> {
    if (isCloudMode()) return [];
    if (isTauriRuntime()) return invoke("list_payments");
    const s = loadStore();
    if (!s.payments) {
      s.payments = createInitialStore().payments;
      saveStore(s);
    }
    const pMap = new Map(s.patients.map((p) => [p.id, p.fullName]));
    return (s.payments ?? []).map((pay) => ({
      ...pay,
      patientName: pay.patientId ? pMap.get(pay.patientId) ?? pay.patientName : pay.patientName,
    }));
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
    if (isTauriRuntime()) return invoke("create_payment", input);
    const s = loadStore();
    if (!s.payments) s.payments = [];
    const p = input.patientId ? s.patients.find((x) => x.id === input.patientId) : undefined;
    const pay: Payment = {
      id: uid(),
      patientId: input.patientId ?? null,
      patientName: p?.fullName ?? null,
      visitId: input.visitId ?? null,
      title: input.title,
      amountDa: input.amountDa,
      kind: input.kind,
      method: input.method,
      paymentDate: input.paymentDate || todayYmd(),
      createdAt: nowIso(),
    };
    s.payments.unshift(pay);
    saveStore(s);
    return pay;
  },

  async deletePayment(id: string): Promise<void> {
    if (isTauriRuntime()) return invoke("delete_payment", { id });
    const s = loadStore();
    s.payments = (s.payments ?? []).filter((p) => p.id !== id);
    saveStore(s);
  },
};
