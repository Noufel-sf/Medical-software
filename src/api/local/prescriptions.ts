import type {
  CloudPrescription,
  CloudPrescriptionTemplate,
  MedicationItem,
} from "../../types";
import { loadDb, nowIso, sanitizeMedications, saveDb, uid } from "./db";

export const localPrescriptionsApi = {
  // ── Prescriptions ───────────────────────────────────────────────────────
  async createPrescription(input: {
    visitId: string;
    medications: MedicationItem[];
    notes?: string;
    templateId?: string;
  }): Promise<CloudPrescription> {
    const db = loadDb();
    if (!db.visits.some((v) => v.id === input.visitId)) {
      throw new Error("Visit not found");
    }
    const now = nowIso();
    const rx: CloudPrescription = {
      id: uid(),
      createdAt: now,
      updatedAt: now,
      medications: sanitizeMedications(input.medications),
      notes: input.notes?.trim() || null,
      visitId: input.visitId,
      templateId: input.templateId ?? null,
    };
    db.prescriptions.unshift(rx);
    saveDb(db);
    return rx;
  },

  async listPrescriptionsByVisit(visitId: string): Promise<CloudPrescription[]> {
    const db = loadDb();
    return db.prescriptions.filter((rx) => rx.visitId === visitId);
  },

  async getPrescriptionById(id: string): Promise<CloudPrescription> {
    const db = loadDb();
    const rx = db.prescriptions.find((x) => x.id === id);
    if (!rx) throw new Error("Prescription not found");
    return rx;
  },

  async updatePrescription(
    id: string,
    input: { medications?: MedicationItem[]; notes?: string; templateId?: string }
  ): Promise<CloudPrescription> {
    const db = loadDb();
    const rx = db.prescriptions.find((x) => x.id === id);
    if (!rx) throw new Error("Prescription not found");
    if (input.medications !== undefined) rx.medications = sanitizeMedications(input.medications);
    if (input.notes !== undefined) rx.notes = input.notes?.trim() || null;
    if (input.templateId !== undefined) rx.templateId = input.templateId || null;
    rx.updatedAt = nowIso();
    saveDb(db);
    return rx;
  },

  async deletePrescription(id: string): Promise<void> {
    const db = loadDb();
    db.prescriptions = db.prescriptions.filter((rx) => rx.id !== id);
    saveDb(db);
  },

  // ── Prescription Templates ──────────────────────────────────────────────
  async createPrescriptionTemplate(input: {
    name: string;
    headerConfig?: Record<string, unknown>;
    footerConfig?: Record<string, unknown>;
    isDefault?: boolean;
    doctorId?: string;
  }): Promise<CloudPrescriptionTemplate> {
    const db = loadDb();
    const now = nowIso();
    const ownerId = input.doctorId ?? db.currentDoctorId;
    if (input.isDefault) {
      db.prescriptionTemplates.forEach((t) => {
        if (t.doctorId === ownerId) t.isDefault = false;
      });
    }
    const tpl: CloudPrescriptionTemplate = {
      id: uid(),
      createdAt: now,
      updatedAt: now,
      name: input.name.trim(),
      headerConfig: input.headerConfig ?? null,
      footerConfig: input.footerConfig ?? null,
      isDefault: Boolean(input.isDefault),
      doctorId: ownerId,
    };
    db.prescriptionTemplates.push(tpl);
    if (tpl.isDefault && ownerId) {
      const doc = db.doctors.find((d) => d.id === ownerId);
      if (doc) doc.defaultPrescriptionTemplateId = tpl.id;
    }
    saveDb(db);
    return tpl;
  },

  async listPrescriptionTemplates(doctorId?: string): Promise<CloudPrescriptionTemplate[]> {
    const db = loadDb();
    const activeDoc = doctorId ?? db.currentDoctorId;
    return db.prescriptionTemplates.filter((t) => t.doctorId === null || t.doctorId === activeDoc);
  },

  async getPrescriptionTemplateById(id: string): Promise<CloudPrescriptionTemplate> {
    const db = loadDb();
    const tpl = db.prescriptionTemplates.find((x) => x.id === id);
    if (!tpl) throw new Error("PrescriptionTemplate not found");
    return tpl;
  },

  async updatePrescriptionTemplate(
    id: string,
    input: {
      name?: string;
      headerConfig?: Record<string, unknown>;
      footerConfig?: Record<string, unknown>;
      isDefault?: boolean;
      doctorId?: string;
    }
  ): Promise<CloudPrescriptionTemplate> {
    const db = loadDb();
    const tpl = db.prescriptionTemplates.find((x) => x.id === id);
    if (!tpl) throw new Error("PrescriptionTemplate not found");
    if (input.name !== undefined) tpl.name = input.name.trim();
    if (input.headerConfig !== undefined) tpl.headerConfig = input.headerConfig ?? null;
    if (input.footerConfig !== undefined) tpl.footerConfig = input.footerConfig ?? null;
    if (input.doctorId !== undefined) tpl.doctorId = input.doctorId || null;
    if (input.isDefault !== undefined) {
      if (input.isDefault) {
        db.prescriptionTemplates.forEach((t) => {
          if (t.doctorId === tpl.doctorId) t.isDefault = false;
        });
      }
      tpl.isDefault = input.isDefault;
    }
    tpl.updatedAt = nowIso();
    saveDb(db);
    return tpl;
  },

  async deletePrescriptionTemplate(id: string): Promise<void> {
    const db = loadDb();
    db.prescriptionTemplates = db.prescriptionTemplates.filter((t) => t.id !== id);
    db.doctors.forEach((d) => {
      if (d.defaultPrescriptionTemplateId === id) {
        d.defaultPrescriptionTemplateId = null;
      }
    });
    saveDb(db);
  },

  async setDefaultPrescriptionTemplate(id: string): Promise<CloudPrescriptionTemplate> {
    const db = loadDb();
    const tpl = db.prescriptionTemplates.find((x) => x.id === id);
    if (!tpl) throw new Error("PrescriptionTemplate not found");
    db.prescriptionTemplates.forEach((t) => {
      if (t.doctorId === tpl.doctorId) t.isDefault = false;
    });
    tpl.isDefault = true;
    tpl.updatedAt = nowIso();
    if (tpl.doctorId) {
      const doc = db.doctors.find((d) => d.id === tpl.doctorId);
      if (doc) doc.defaultPrescriptionTemplateId = tpl.id;
    }
    saveDb(db);
    return tpl;
  },
};
