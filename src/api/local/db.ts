import type {
  CloudDoctor,
  CloudOperation,
  CloudOperationType,
  CloudPatient,
  CloudPrescription,
  CloudPrescriptionTemplate,
  CloudUpload,
  CloudVisit,
  MedicationItem,
} from "../../types";
import { createSeedSwaggerDb } from "./seed";

export const LOCAL_SWAGGER_STORAGE_KEY = "tbib_local_swagger_db_v1";

export interface LocalSwaggerDb {
  doctors: Array<CloudDoctor & { _password: string }>;
  currentDoctorId: string | null;
  patients: Array<Omit<CloudPatient, "currentAge" | "visits" | "operations" | "prescriptions">>;
  visits: Array<Omit<CloudVisit, "patient" | "prescriptions" | "operations">>;
  operationTypes: CloudOperationType[];
  operations: Array<Omit<CloudOperation, "operationType">>;
  uploads: CloudUpload[];
  prescriptions: CloudPrescription[];
  prescriptionTemplates: CloudPrescriptionTemplate[];
}

export function uid(): string {
  return crypto.randomUUID();
}

export function nowIso(): string {
  return new Date().toISOString();
}

export function currentYear(): number {
  return new Date().getFullYear();
}

export function stripDoctor(d: CloudDoctor & { _password: string }): CloudDoctor {
  return {
    id: d.id,
    createdAt: d.createdAt,
    updatedAt: d.updatedAt,
    fullName: d.fullName,
    email: d.email,
    specialty: d.specialty ?? null,
    phone: d.phone ?? null,
    clinicAddress: d.clinicAddress ?? null,
    defaultPrescriptionTemplateId: d.defaultPrescriptionTemplateId ?? null,
  };
}

export function hydratePatient(
  p: Omit<CloudPatient, "currentAge" | "visits" | "operations" | "prescriptions">
): CloudPatient {
  return {
    id: p.id,
    createdAt: p.createdAt,
    updatedAt: p.updatedAt,
    firstName: p.firstName,
    lastName: p.lastName,
    phone: p.phone ?? null,
    gender: p.gender ?? null,
    birthYear: p.birthYear ?? null,
    notes: p.notes ?? null,
    currentAge: p.birthYear != null ? currentYear() - p.birthYear : null,
  };
}

export function sanitizeMedications(meds: MedicationItem[]): MedicationItem[] {
  return meds.map((m) => ({
    name: m.name,
    dosage: m.dosage ?? "",
    frequency: m.frequency ?? "",
    duration: m.duration ?? "",
    instructions: m.instructions ?? "",
  }));
}

export function computeBirthYear(age?: number, birthYear?: number): number | null {
  if (typeof birthYear === "number" && !Number.isNaN(birthYear)) {
    return birthYear;
  }
  if (typeof age === "number" && !Number.isNaN(age)) {
    return currentYear() - age;
  }
  return null;
}

let memoryFallbackDb: LocalSwaggerDb | null = null;

function hasLocalStorage(): boolean {
  return (
    typeof globalThis !== "undefined" &&
    "localStorage" in globalThis &&
    globalThis.localStorage != null
  );
}

export function resetLocalSwaggerDb(seed = true): void {
  const db: LocalSwaggerDb = seed
    ? createSeedSwaggerDb()
    : {
        doctors: [],
        currentDoctorId: null,
        patients: [],
        visits: [],
        operationTypes: [],
        operations: [],
        uploads: [],
        prescriptions: [],
        prescriptionTemplates: [],
      };
  saveDb(db);
}

export function loadDb(): LocalSwaggerDb {
  if (hasLocalStorage()) {
    try {
      const raw = globalThis.localStorage.getItem(LOCAL_SWAGGER_STORAGE_KEY);
      if (raw) {
        return JSON.parse(raw) as LocalSwaggerDb;
      }
    } catch {
      // reseed on corrupted JSON
    }
    const seed = createSeedSwaggerDb();
    saveDb(seed);
    return seed;
  }
  if (!memoryFallbackDb) {
    memoryFallbackDb = createSeedSwaggerDb();
  }
  return memoryFallbackDb;
}

export function saveDb(db: LocalSwaggerDb): void {
  if (hasLocalStorage()) {
    globalThis.localStorage.setItem(LOCAL_SWAGGER_STORAGE_KEY, JSON.stringify(db));
  } else {
    memoryFallbackDb = db;
  }
}

export function requireCurrentDoctor(db: LocalSwaggerDb): CloudDoctor & { _password: string } {
  const doc = db.doctors.find((d) => d.id === db.currentDoctorId);
  if (!doc) {
    throw new Error("Unauthorized");
  }
  return doc;
}
