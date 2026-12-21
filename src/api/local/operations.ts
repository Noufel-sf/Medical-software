import type {
  CloudOperation,
  CloudOperationType,
  CreateCloudOperationDto,
  UpdateCloudOperationDto,
} from "../../types";
import { loadDb, nowIso, saveDb, uid } from "./db";

export const localOperationsApi = {
  // ── Operation Types ─────────────────────────────────────────────────────
  async createOperationType(input: {
    name: string;
    doctorId?: string;
  }): Promise<CloudOperationType> {
    const db = loadDb();
    const now = nowIso();
    const ot: CloudOperationType = {
      id: uid(),
      createdAt: now,
      updatedAt: now,
      name: input.name.trim(),
      doctorId: input.doctorId ?? db.currentDoctorId,
    };
    db.operationTypes.push(ot);
    saveDb(db);
    return ot;
  },

  async listOperationTypes(doctorId?: string): Promise<CloudOperationType[]> {
    const db = loadDb();
    const activeDoc = doctorId ?? db.currentDoctorId;
    return db.operationTypes.filter((ot) => ot.doctorId === null || ot.doctorId === activeDoc);
  },

  async getOperationTypeById(id: string): Promise<CloudOperationType> {
    const db = loadDb();
    const ot = db.operationTypes.find((x) => x.id === id);
    if (!ot) throw new Error("OperationType not found");
    return ot;
  },

  async updateOperationType(
    id: string,
    input: { name?: string; doctorId?: string }
  ): Promise<CloudOperationType> {
    const db = loadDb();
    const ot = db.operationTypes.find((x) => x.id === id);
    if (!ot) throw new Error("OperationType not found");
    if (input.name !== undefined) ot.name = input.name.trim();
    if (input.doctorId !== undefined) ot.doctorId = input.doctorId || null;
    ot.updatedAt = nowIso();
    saveDb(db);
    return ot;
  },

  async deleteOperationType(id: string): Promise<void> {
    const db = loadDb();
    db.operationTypes = db.operationTypes.filter((ot) => ot.id !== id);
    saveDb(db);
  },

  // ── Operations ──────────────────────────────────────────────────────────
  async createOperation(input: CreateCloudOperationDto): Promise<CloudOperation> {
    const db = loadDb();
    const visit = db.visits.find((v) => v.id === input.visitId);
    if (!visit) throw new Error("Visit not found");
    const now = nowIso();
    const op: CloudOperation = {
      id: uid(),
      createdAt: now,
      updatedAt: now,
      notes: input.notes?.trim() || null,
      resultFileIds: [...(input.resultFileIds ?? [])],
      visitId: input.visitId,
      patientId: input.patientId ?? visit.patientId,
      operationTypeId: input.operationTypeId ?? null,
    };
    db.operations.unshift(op);
    saveDb(db);
    return op;
  },

  async listOperationsByVisit(visitId: string): Promise<CloudOperation[]> {
    const db = loadDb();
    return db.operations.filter((o) => o.visitId === visitId);
  },

  async listOperationsByPatient(patientId: string): Promise<CloudOperation[]> {
    const db = loadDb();
    return db.operations.filter((o) => o.patientId === patientId);
  },

  async getOperationById(id: string): Promise<CloudOperation> {
    const db = loadDb();
    const op = db.operations.find((x) => x.id === id);
    if (!op) throw new Error("Operation not found");
    return op;
  },

  async updateOperation(id: string, input: UpdateCloudOperationDto): Promise<CloudOperation> {
    const db = loadDb();
    const op = db.operations.find((x) => x.id === id);
    if (!op) throw new Error("Operation not found");
    if (input.operationTypeId !== undefined) op.operationTypeId = input.operationTypeId || null;
    if (input.notes !== undefined) op.notes = input.notes?.trim() || null;
    if (input.resultFileIds !== undefined) op.resultFileIds = [...input.resultFileIds];
    op.updatedAt = nowIso();
    saveDb(db);
    return op;
  },

  async deleteOperation(id: string): Promise<void> {
    const db = loadDb();
    db.operations = db.operations.filter((o) => o.id !== id);
    saveDb(db);
  },

  async attachResultFiles(operationId: string, fileIds: string[]): Promise<CloudOperation> {
    const db = loadDb();
    const op = db.operations.find((x) => x.id === operationId);
    if (!op) throw new Error("Operation not found");
    op.resultFileIds = Array.from(new Set([...op.resultFileIds, ...fileIds]));
    op.updatedAt = nowIso();
    saveDb(db);
    return op;
  },
};
