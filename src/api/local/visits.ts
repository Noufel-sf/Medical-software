import type {
  CloudOperation,
  CloudPrescription,
  CloudVisit,
  CreateCloudVisitDto,
  UpdateCloudVisitDto,
} from "../../types";
import { computeBirthYear, loadDb, nowIso, sanitizeMedications, saveDb, uid } from "./db";

export const localVisitsApi = {
  async createVisit(input: CreateCloudVisitDto): Promise<CloudVisit> {
    const db = loadDb();
    const now = nowIso();
    let patientId = input.patientId;

    if (!patientId && input.patient) {
      const pRec = {
        id: uid(),
        createdAt: now,
        updatedAt: now,
        firstName: input.patient.firstName.trim(),
        lastName: input.patient.lastName.trim(),
        phone: input.patient.phone?.trim() || null,
        gender: input.patient.gender?.trim() || null,
        birthYear: computeBirthYear(input.patient.age, input.patient.birthYear),
        notes: input.patient.notes?.trim() || null,
      };
      db.patients.unshift(pRec);
      patientId = pRec.id;
    }

    if (!patientId) {
      throw new Error("Either patientId or inline patient is required");
    }

    const vRec = {
      id: uid(),
      createdAt: now,
      updatedAt: now,
      visitDate: input.visitDate || now,
      visitNote: input.visitNote?.trim() || null,
      patientId,
      doctorId: input.doctorId ?? db.currentDoctorId,
    };
    db.visits.unshift(vRec);

    const createdOps: CloudOperation[] = [];
    for (const opIn of input.operations ?? []) {
      const op: CloudOperation = {
        id: uid(),
        createdAt: now,
        updatedAt: now,
        notes: opIn.notes?.trim() || null,
        resultFileIds: [...(opIn.resultFileIds ?? [])],
        visitId: vRec.id,
        patientId,
        operationTypeId: opIn.operationTypeId ?? null,
      };
      db.operations.unshift(op);
      createdOps.push(op);
    }

    const createdRxs: CloudPrescription[] = [];
    for (const rxIn of input.prescriptions ?? []) {
      const rx: CloudPrescription = {
        id: uid(),
        createdAt: now,
        updatedAt: now,
        medications: sanitizeMedications(rxIn.medications),
        notes: rxIn.notes?.trim() || null,
        visitId: vRec.id,
        templateId: rxIn.templateId ?? null,
      };
      db.prescriptions.unshift(rx);
      createdRxs.push(rx);
    }

    saveDb(db);
    return { ...vRec, operations: createdOps, prescriptions: createdRxs };
  },

  async listVisits(patientId?: string): Promise<CloudVisit[]> {
    const db = loadDb();
    return db.visits
      .filter((v) => !patientId || v.patientId === patientId)
      .sort((a, b) => b.visitDate.localeCompare(a.visitDate))
      .map((v) => ({
        ...v,
        operations: db.operations.filter((o) => o.visitId === v.id),
        prescriptions: db.prescriptions.filter((rx) => rx.visitId === v.id),
      }));
  },

  async getVisitById(id: string): Promise<CloudVisit> {
    const db = loadDb();
    const v = db.visits.find((x) => x.id === id);
    if (!v) throw new Error("Visit not found");
    return {
      ...v,
      operations: db.operations.filter((o) => o.visitId === id),
      prescriptions: db.prescriptions.filter((rx) => rx.visitId === id),
    };
  },

  async updateVisit(id: string, input: UpdateCloudVisitDto): Promise<CloudVisit> {
    const db = loadDb();
    const v = db.visits.find((x) => x.id === id);
    if (!v) throw new Error("Visit not found");
    if (input.doctorId !== undefined) v.doctorId = input.doctorId || null;
    if (input.visitDate !== undefined) v.visitDate = input.visitDate;
    if (input.visitNote !== undefined) v.visitNote = input.visitNote?.trim() || null;
    v.updatedAt = nowIso();
    saveDb(db);
    return { ...v };
  },

  async deleteVisit(id: string): Promise<void> {
    const db = loadDb();
    db.visits = db.visits.filter((v) => v.id !== id);
    db.operations = db.operations.filter((o) => o.visitId !== id);
    db.prescriptions = db.prescriptions.filter((rx) => rx.visitId !== id);
    saveDb(db);
  },
};
