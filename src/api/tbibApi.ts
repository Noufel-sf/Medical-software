import { invoke } from "@tauri-apps/api/core";
import type {
  Attachment,
  BackupRecord,
  CreatePatientInput,
  DashboardStats,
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

const STORAGE_KEY = "tbib_local_store_v1";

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
  const d0 = todayYmd();
  const d1 = new Date(Date.now() - 86400000 * 2).toISOString().slice(0, 10);
  const d2 = new Date(Date.now() - 86400000 * 5).toISOString().slice(0, 10);
  const d3 = new Date(Date.now() - 86400000 * 11).toISOString().slice(0, 10);

  const p1: Patient = {
    id: "pat-demo-1",
    fullName: "Amine Khelifi",
    birthYear: 1991,
    birthDate: null,
    isBirthYearEstimated: true,
    gender: "M",
    phone: "0550 12 34 56",
    address: "Alger Centre",
    notes: "Allergie pénicilline à vérifier.",
    createdAt: now,
    updatedAt: now,
  };
  const p2: Patient = {
    id: "pat-demo-2",
    fullName: "Meriem Boudiaf",
    birthYear: 1986,
    birthDate: "1986-04-19",
    isBirthYearEstimated: false,
    gender: "F",
    phone: "0661 45 78 90",
    address: "Oran",
    notes: "",
    createdAt: now,
    updatedAt: now,
  };

  const v1: Visit = {
    id: "vis-demo-1",
    patientId: p1.id,
    visitDate: d0,
    note: "Douleur épigastrique modérée depuis 3 jours.",
    createdAt: now,
    updatedAt: now,
  };
  const v2: Visit = {
    id: "vis-demo-2",
    patientId: p2.id,
    visitDate: d1,
    note: "Contrôle post-traitement.",
    createdAt: now,
    updatedAt: now,
  };
  const v3: Visit = {
    id: "vis-demo-3",
    patientId: p1.id,
    visitDate: d2,
    note: "",
    createdAt: now,
    updatedAt: now,
  };
  const v4: Visit = {
    id: "vis-demo-4",
    patientId: p2.id,
    visitDate: d3,
    note: "Première consultation.",
    createdAt: now,
    updatedAt: now,
  };

  return {
    profile: {
      id: 1,
      doctorName: "Dr. Ahmed Benali",
      specialty: "Médecine Générale / Gastro-entérologie",
      clinicName: "Cabinet Médical El-Shifa",
      phone: "021 63 45 89",
      address: "Rue Didouche Mourad, Alger",
      headerNote: "Consultations sur place • Horaires: 08h30 - 17h00",
      logoBase64: null,
      language: "fr",
      autoBackupEnabled: true,
      autoBackupPath: "C:\\Users\\Doctor\\Documents\\TbibBackups",
      autoBackupKeepCount: 7,
      cloudBackupEnabled: false,
      cloudEndpoint: "",
      updatedAt: now,
    },
    patients: [p1, p2],
    visits: [v1, v2, v3, v4],
    procedureTypes: [
      { id: "pt-1", name: "Consultation", category: "Général", defaultDescription: "Examen clinique standard", isActive: true, sortOrder: 1 },
      { id: "pt-2", name: "Fibroscopy", category: "Gastro-entérologie", defaultDescription: "Endoscopie digestive haute", isActive: true, sortOrder: 2 },
      { id: "pt-3", name: "Colonoscopy", category: "Gastro-entérologie", defaultDescription: "Endoscopie digestive basse", isActive: true, sortOrder: 3 },
      { id: "pt-4", name: "Dental Filling", category: "Dentaire", defaultDescription: "Obturation dentaire", isActive: true, sortOrder: 4 },
      { id: "pt-5", name: "Tooth Extraction", category: "Dentaire", defaultDescription: "Extraction dentaire", isActive: true, sortOrder: 5 },
      { id: "pt-6", name: "Échographie", category: "Imagerie", defaultDescription: "Examen échographique", isActive: true, sortOrder: 6 },
    ],
    procedures: [
      {
        id: "proc-demo-1",
        visitId: v1.id,
        patientId: p1.id,
        procedureTypeId: "pt-2",
        procedureTypeName: "Fibroscopy",
        details: "Fibroscopie oeso-gastro-duodénale programmée à jeun.",
        createdAt: now,
        updatedAt: now,
        results: [
          {
            id: "res-demo-1",
            procedureId: "proc-demo-1",
            resultText: "Muqueuse antrale discrètement érythémateuse. Biopsie effectuée.",
            attachmentId: null,
            attachmentName: null,
            createdAt: now,
          },
        ],
      },
    ],
    templates: [
      {
        id: "tpl-default-1",
        title: "Ordonnance Standard (Gastrite / Douleur)",
        specialtyTag: "Gastro-entérologie",
        medications: [
          {
            name: "Oméprazole 20mg",
            dosage: "1 gélule",
            frequency: "1 fois / jour",
            duration: "14 jours",
            instructions: "Le matin à jeun, 30 min avant le petit-déjeuner",
          },
          {
            name: "Gaviscon suspension",
            dosage: "1 sachet",
            frequency: "3 fois / jour",
            duration: "10 jours",
            instructions: "Après les repas et au coucher",
          },
        ],
        notes: "Éviter les épices, le café à jeun et les anti-inflammatoires.",
        isDefault: true,
        createdAt: now,
        updatedAt: now,
      },
    ],
    prescriptions: [
      {
        id: "rx-demo-1",
        visitId: v1.id,
        patientId: p1.id,
        templateId: "tpl-default-1",
        title: "Ordonnance Standard (Gastrite / Douleur)",
        medications: [
          {
            name: "Oméprazole 20mg",
            dosage: "1 gélule",
            frequency: "1 fois / jour",
            duration: "14 jours",
            instructions: "Le matin à jeun, 30 min avant le petit-déjeuner",
          },
        ],
        notes: "Contrôle dans 2 semaines.",
        createdAt: now,
        updatedAt: now,
      },
    ],
    attachments: [],
    attachmentData: {},
    backups: [],
    payments: [
      {
        id: "pay-1",
        patientId: p1.id,
        patientName: p1.fullName,
        visitId: v1.id,
        title: "Fibroscopy - Amine Khelifi",
        amountDa: 12000,
        kind: "income",
        method: "Espèces",
        paymentDate: d0,
        createdAt: now,
      },
      {
        id: "pay-2",
        title: "Fournitures de bureau",
        amountDa: -8500,
        kind: "expense",
        method: "Espèces",
        paymentDate: d0,
        createdAt: now,
      },
      {
        id: "pay-3",
        patientId: p2.id,
        patientName: p2.fullName,
        visitId: v2.id,
        title: "Consultation - Meriem Boudiaf",
        amountDa: 7500,
        kind: "income",
        method: "Carte De Crédit",
        paymentDate: d0,
        createdAt: now,
      },
      {
        id: "pay-4",
        title: "Remboursement...",
        amountDa: -4500,
        kind: "refund",
        method: "Espèces",
        paymentDate: d0,
        createdAt: now,
      },
    ],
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
    if (isTauriRuntime()) return invoke("get_doctor_profile");
    return loadStore().profile;
  },

  async updateDoctorProfile(profile: DoctorProfile): Promise<DoctorProfile> {
    if (isTauriRuntime()) return invoke("update_doctor_profile", { profile });
    const s = loadStore();
    s.profile = { ...profile, updatedAt: nowIso() };
    saveStore(s);
    return s.profile;
  },

  async getDashboardStats(months: number): Promise<DashboardStats> {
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
    if (isTauriRuntime()) return invoke("delete_visit", { id });
    const s = loadStore();
    s.visits = s.visits.filter((v) => v.id !== id);
    s.procedures = s.procedures.filter((p) => p.visitId !== id);
    s.prescriptions = s.prescriptions.filter((r) => r.visitId !== id);
    saveStore(s);
  },

  async listProcedureTypes(): Promise<ProcedureType[]> {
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
    if (isTauriRuntime()) return invoke("delete_procedure_type", { id });
    const s = loadStore();
    s.procedureTypes = s.procedureTypes.filter((t) => t.id !== id);
    saveStore(s);
  },

  async listProcedures(patientId?: string, visitId?: string): Promise<Procedure[]> {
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
    if (isTauriRuntime()) return invoke("delete_prescription_template", { id });
    const s = loadStore();
    s.templates = s.templates.filter((t) => t.id !== id);
    saveStore(s);
  },

  async listPrescriptions(patientId?: string, visitId?: string): Promise<Prescription[]> {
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
    if (isTauriRuntime()) return invoke("delete_prescription", { id });
    const s = loadStore();
    s.prescriptions = s.prescriptions.filter((r) => r.id !== id);
    saveStore(s);
  },

  async listAttachments(patientId?: string, visitId?: string): Promise<Attachment[]> {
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
