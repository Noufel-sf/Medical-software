import type {
  CloudPatient,
  CreateCloudPatientDto,
  UpdateCloudPatientDto,
} from "../../types";
import { computeBirthYear, hydratePatient, loadDb, nowIso, saveDb, uid } from "./db";

export const localPatientsApi = {
  async createPatient(input: CreateCloudPatientDto): Promise<CloudPatient> {
    const db = loadDb();
    const now = nowIso();
    const rec = {
      id: uid(),
      createdAt: now,
      updatedAt: now,
      firstName: input.firstName.trim(),
      lastName: input.lastName.trim(),
      phone: input.phone?.trim() || null,
      gender: input.gender?.trim() || null,
      birthYear: computeBirthYear(input.age, input.birthYear),
      notes: input.notes?.trim() || null,
    };
    db.patients.unshift(rec);

    if (input.createInitialVisit) {
      db.visits.unshift({
        id: uid(),
        createdAt: now,
        updatedAt: now,
        visitDate: now,
        visitNote: input.initialVisitNote?.trim() || null,
        patientId: rec.id,
        doctorId: db.currentDoctorId,
      });
    }
    saveDb(db);
    return hydratePatient(rec);
  },

  async listPatients(): Promise<CloudPatient[]> {
    const db = loadDb();
    return db.patients.map(hydratePatient);
  },

  async searchPatients(q: string, limit = 20): Promise<CloudPatient[]> {
    const db = loadDb();
    const needle = q.trim().toLowerCase();
    const matches = db.patients.filter((p) => {
      if (!needle) return true;
      const full = `${p.firstName} ${p.lastName}`.toLowerCase();
      return (
        p.firstName.toLowerCase().includes(needle) ||
        p.lastName.toLowerCase().includes(needle) ||
        full.includes(needle) ||
        (p.phone ?? "").toLowerCase().includes(needle)
      );
    });
    return matches.slice(0, limit).map(hydratePatient);
  },

  async getPatientById(id: string): Promise<CloudPatient> {
    const db = loadDb();
    const p = db.patients.find((x) => x.id === id);
    if (!p) throw new Error("Patient not found");
    const visits = db.visits
      .filter((v) => v.patientId === id)
      .sort((a, b) => b.visitDate.localeCompare(a.visitDate));
    const visitIds = new Set(visits.map((v) => v.id));
    const operations = db.operations.filter((o) => o.patientId === id);
    const prescriptions = db.prescriptions.filter((rx) => visitIds.has(rx.visitId));
    return {
      ...hydratePatient(p),
      visits: visits.map((v) => ({
        ...v,
        operations: operations.filter((o) => o.visitId === v.id),
        prescriptions: prescriptions.filter((rx) => rx.visitId === v.id),
      })),
      operations,
      prescriptions,
    };
  },

  async updatePatient(id: string, input: UpdateCloudPatientDto): Promise<CloudPatient> {
    const db = loadDb();
    const p = db.patients.find((x) => x.id === id);
    if (!p) throw new Error("Patient not found");
    if (input.firstName !== undefined) p.firstName = input.firstName.trim();
    if (input.lastName !== undefined) p.lastName = input.lastName.trim();
    if (input.phone !== undefined) p.phone = input.phone?.trim() || null;
    if (input.gender !== undefined) p.gender = input.gender?.trim() || null;
    if (input.age !== undefined || input.birthYear !== undefined) {
      p.birthYear = computeBirthYear(input.age, input.birthYear);
    }
    if (input.notes !== undefined) p.notes = input.notes?.trim() || null;
    p.updatedAt = nowIso();
    saveDb(db);
    return hydratePatient(p);
  },

  async deletePatient(id: string): Promise<void> {
    const db = loadDb();
    const removedVisitIds = new Set(
      db.visits.filter((v) => v.patientId === id).map((v) => v.id)
    );
    db.patients = db.patients.filter((p) => p.id !== id);
    db.visits = db.visits.filter((v) => v.patientId !== id);
    db.operations = db.operations.filter(
      (o) => o.patientId !== id && !removedVisitIds.has(o.visitId)
    );
    db.prescriptions = db.prescriptions.filter((rx) => !removedVisitIds.has(rx.visitId));
    saveDb(db);
  },
};
