import type { ClinicApi } from "./clinicApi";
import type {
  AuthResponseDto,
  CleanupAbandonedUploadsResponseDto,
  CloudDoctor,
  CloudOperation,
  CloudOperationType,
  CloudPatient,
  CloudPrescription,
  CloudPrescriptionTemplate,
  CloudUpload,
  CloudVisit,
  CreateCloudOperationDto,
  CreateCloudPatientDto,
  CreateCloudVisitDto,
  CurrentDoctorProfileDto,
  DailyVisitStatDto,
  InitiateUploadDto,
  InitiateUploadResponseDto,
  LoginDto,
  MedicationItem,
  SignupDto,
  UpdateCloudDoctorDto,
  UpdateCloudOperationDto,
  UpdateCloudPatientDto,
  UpdateCloudVisitDto,
} from "../types";

export const LOCAL_SWAGGER_STORAGE_KEY = "tbib_local_swagger_db_v1";

interface LocalSwaggerDb {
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

function uid(): string {
  return crypto.randomUUID();
}

function nowIso(): string {
  return new Date().toISOString();
}

function daysAgoIso(days: number): string {
  return new Date(Date.now() - days * 86400000).toISOString();
}

function currentYear(): number {
  return new Date().getFullYear();
}

function stripDoctor(d: CloudDoctor & { _password: string }): CloudDoctor {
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

function hydratePatient(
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

function sanitizeMedications(meds: MedicationItem[]): MedicationItem[] {
  return meds.map((m) => ({
    name: m.name,
    dosage: m.dosage ?? "",
    frequency: m.frequency ?? "",
    duration: m.duration ?? "",
    instructions: m.instructions ?? "",
  }));
}

function computeBirthYear(age?: number, birthYear?: number): number | null {
  if (typeof birthYear === "number" && !Number.isNaN(birthYear)) {
    return birthYear;
  }
  if (typeof age === "number" && !Number.isNaN(age)) {
    return currentYear() - age;
  }
  return null;
}

export function createSeedSwaggerDb(): LocalSwaggerDb {
  const now = nowIso();
  const doctorId = "doc-seed-0001-0000-0000-000000000001";
  const tpl1Id = "tpl-seed-0001-0000-0000-000000000001";
  const tpl2Id = "tpl-seed-0002-0000-0000-000000000002";

  const ot1Id = "ot-seed-0001-0000-0000-000000000001";
  const ot2Id = "ot-seed-0002-0000-0000-000000000002";
  const ot3Id = "ot-seed-0003-0000-0000-000000000003";
  const ot4Id = "ot-seed-0004-0000-0000-000000000004";
  const ot5Id = "ot-seed-0005-0000-0000-000000000005";

  const p1Id = "pat-seed-0001-0000-0000-000000000001";
  const p2Id = "pat-seed-0002-0000-0000-000000000002";
  const p3Id = "pat-seed-0003-0000-0000-000000000003";
  const p4Id = "pat-seed-0004-0000-0000-000000000004";

  const v1Id = "vis-seed-0001-0000-0000-000000000001";
  const v2Id = "vis-seed-0002-0000-0000-000000000002";
  const v3Id = "vis-seed-0003-0000-0000-000000000003";
  const v4Id = "vis-seed-0004-0000-0000-000000000004";
  const v5Id = "vis-seed-0005-0000-0000-000000000005";

  const op1Id = "op-seed-0001-0000-0000-000000000001";
  const op2Id = "op-seed-0002-0000-0000-000000000002";
  const op3Id = "op-seed-0003-0000-0000-000000000003";

  const up1Id = "up-seed-0001-0000-0000-000000000001";
  const up2Id = "up-seed-0002-0000-0000-000000000002";
  const up3Id = "up-seed-0003-0000-0000-000000000003";

  return {
    doctors: [
      {
        id: doctorId,
        createdAt: daysAgoIso(60),
        updatedAt: now,
        fullName: "Dr. Amine Benali",
        email: "dr.benali@clinic.com",
        specialty: "Gastroenterology",
        phone: "+213555123456",
        clinicAddress: "12 Rue Didouche Mourad, Algiers",
        defaultPrescriptionTemplateId: tpl1Id,
        _password: "StrongPass123!",
      },
    ],
    currentDoctorId: doctorId,
    prescriptionTemplates: [
      {
        id: tpl1Id,
        createdAt: daysAgoIso(45),
        updatedAt: daysAgoIso(10),
        name: "Modern Minimalist Clinic Header",
        headerConfig: {
          clinicName: "Cabinet Dr. Benali",
          doctorTitle: "Gastroenterologist",
          accentColor: "#0F766E",
          showDate: true,
          showPatientAge: true,
        },
        footerConfig: {
          address: "12 Rue Didouche Mourad, Algiers",
          phone: "+213555123456",
          signatureLabel: "Doctor Signature & Stamp",
        },
        isDefault: true,
        doctorId,
      },
      {
        id: tpl2Id,
        createdAt: daysAgoIso(30),
        updatedAt: daysAgoIso(30),
        name: "Compact A5 Prescription",
        headerConfig: {
          clinicName: "Cabinet Dr. Benali",
          doctorTitle: "Médecine Générale",
          accentColor: "#2563EB",
          showDate: true,
          showPatientAge: true,
        },
        footerConfig: {
          address: "12 Rue Didouche Mourad, Algiers",
          phone: "+213555123456",
          signatureLabel: "Cachet & Signature",
        },
        isDefault: false,
        doctorId,
      },
    ],
    operationTypes: [
      { id: ot1Id, createdAt: daysAgoIso(60), updatedAt: daysAgoIso(60), name: "Consultation", doctorId: null },
      { id: ot2Id, createdAt: daysAgoIso(60), updatedAt: daysAgoIso(60), name: "Gastroscopy", doctorId: null },
      { id: ot3Id, createdAt: daysAgoIso(60), updatedAt: daysAgoIso(60), name: "Colonoscopy", doctorId: null },
      { id: ot4Id, createdAt: daysAgoIso(40), updatedAt: daysAgoIso(40), name: "Abdominal Ultrasound", doctorId },
      { id: ot5Id, createdAt: daysAgoIso(20), updatedAt: daysAgoIso(20), name: "Helicobacter Test", doctorId },
    ],
    patients: [
      {
        id: p1Id,
        createdAt: daysAgoIso(28),
        updatedAt: daysAgoIso(1),
        firstName: "Karim",
        lastName: "Bensalem",
        phone: "0550123456",
        gender: "M",
        birthYear: 1989,
        notes: "No known drug allergies.",
      },
      {
        id: p2Id,
        createdAt: daysAgoIso(20),
        updatedAt: daysAgoIso(3),
        firstName: "Meriem",
        lastName: "Boudiaf",
        phone: "0661457890",
        gender: "F",
        birthYear: 1994,
        notes: "History of mild gastritis.",
      },
      {
        id: p3Id,
        createdAt: daysAgoIso(14),
        updatedAt: daysAgoIso(5),
        firstName: "Yacine",
        lastName: "Khelifi",
        phone: "0770987654",
        gender: "M",
        birthYear: 1978,
        notes: "Follow-up every 6 months.",
      },
      {
        id: p4Id,
        createdAt: daysAgoIso(7),
        updatedAt: daysAgoIso(7),
        firstName: "Nadia",
        lastName: "Haddad",
        phone: "0558334455",
        gender: "F",
        birthYear: 2001,
        notes: null,
      },
    ],
    visits: [
      {
        id: v1Id,
        createdAt: daysAgoIso(0),
        updatedAt: daysAgoIso(0),
        visitDate: daysAgoIso(0),
        visitNote: "Mild epigastric pain for 3 days.",
        patientId: p1Id,
        doctorId,
      },
      {
        id: v2Id,
        createdAt: daysAgoIso(2),
        updatedAt: daysAgoIso(2),
        visitDate: daysAgoIso(2),
        visitNote: "Post-treatment checkup, symptoms improved.",
        patientId: p2Id,
        doctorId,
      },
      {
        id: v3Id,
        createdAt: daysAgoIso(5),
        updatedAt: daysAgoIso(5),
        visitDate: daysAgoIso(5),
        visitNote: "Routine colonoscopy screening.",
        patientId: p3Id,
        doctorId,
      },
      {
        id: v4Id,
        createdAt: daysAgoIso(9),
        updatedAt: daysAgoIso(9),
        visitDate: daysAgoIso(9),
        visitNote: "First consultation.",
        patientId: p4Id,
        doctorId,
      },
      {
        id: v5Id,
        createdAt: daysAgoIso(15),
        updatedAt: daysAgoIso(15),
        visitDate: daysAgoIso(15),
        visitNote: "Initial gastroscopy workup.",
        patientId: p1Id,
        doctorId,
      },
    ],
    uploads: [
      {
        id: up1Id,
        createdAt: daysAgoIso(1),
        updatedAt: daysAgoIso(1),
        userId: doctorId,
        operationId: op1Id,
        publicId: "tbib/results/gastroscopy_karim",
        secureUrl: "https://res.cloudinary.com/demo/image/upload/gastroscopy_karim.pdf",
        resourceType: "raw",
        format: "pdf",
        originalFilename: "gastroscopy_report.pdf",
        contentType: "application/pdf",
        fileSize: 245760,
        status: "COMPLETED",
      },
      {
        id: up2Id,
        createdAt: daysAgoIso(5),
        updatedAt: daysAgoIso(5),
        userId: doctorId,
        operationId: op2Id,
        publicId: "tbib/results/colonoscopy_yacine",
        secureUrl: "https://res.cloudinary.com/demo/image/upload/colonoscopy_yacine.jpg",
        resourceType: "image",
        format: "jpg",
        originalFilename: "colonoscopy_image.jpg",
        contentType: "image/jpeg",
        fileSize: 512000,
        status: "COMPLETED",
      },
      {
        id: up3Id,
        createdAt: daysAgoIso(2),
        updatedAt: daysAgoIso(2),
        userId: doctorId,
        operationId: null,
        publicId: "tbib/results/abandoned_temp",
        secureUrl: null,
        resourceType: null,
        format: null,
        originalFilename: "abandoned_scan.png",
        contentType: "image/png",
        fileSize: 102400,
        status: "PENDING",
      },
    ],
    operations: [
      {
        id: op1Id,
        createdAt: daysAgoIso(0),
        updatedAt: daysAgoIso(0),
        notes: "Upper GI gastroscopy performed under local anesthesia.",
        resultFileIds: [up1Id],
        visitId: v1Id,
        patientId: p1Id,
        operationTypeId: ot2Id,
      },
      {
        id: op2Id,
        createdAt: daysAgoIso(5),
        updatedAt: daysAgoIso(5),
        notes: "Normal colonic mucosa observed.",
        resultFileIds: [up2Id],
        visitId: v3Id,
        patientId: p3Id,
        operationTypeId: ot3Id,
      },
      {
        id: op3Id,
        createdAt: daysAgoIso(9),
        updatedAt: daysAgoIso(9),
        notes: "Abdominal ultrasound - liver and gallbladder normal.",
        resultFileIds: [],
        visitId: v4Id,
        patientId: p4Id,
        operationTypeId: ot4Id,
      },
    ],
    prescriptions: [
      {
        id: "rx-seed-0001-0000-0000-000000000001",
        createdAt: daysAgoIso(0),
        updatedAt: daysAgoIso(0),
        medications: [
          {
            name: "Omeprazole 20mg",
            dosage: "1 capsule",
            frequency: "1x/day",
            duration: "14 days",
            instructions: "Before breakfast",
          },
          {
            name: "Gaviscon Suspension",
            dosage: "1 sachet",
            frequency: "3x/day",
            duration: "10 days",
            instructions: "After meals",
          },
        ],
        notes: "Avoid spicy food and NSAIDs.",
        visitId: v1Id,
        templateId: tpl1Id,
      },
      {
        id: "rx-seed-0002-0000-0000-000000000002",
        createdAt: daysAgoIso(2),
        updatedAt: daysAgoIso(2),
        medications: [
          {
            name: "Esomeprazole 40mg",
            dosage: "1 tablet",
            frequency: "1x/day",
            duration: "7 days",
            instructions: "In the morning",
          },
        ],
        notes: "Follow up if pain returns.",
        visitId: v2Id,
        templateId: tpl1Id,
      },
      {
        id: "rx-seed-0003-0000-0000-000000000003",
        createdAt: daysAgoIso(9),
        updatedAt: daysAgoIso(9),
        medications: [
          {
            name: "Paracetamol 1g",
            dosage: "1 tablet",
            frequency: "max 3x/day",
            duration: "5 days",
            instructions: "If pain, every 6 hours",
          },
        ],
        notes: "Stay hydrated.",
        visitId: v4Id,
        templateId: tpl2Id,
      },
    ],
  };
}

let memoryFallbackDb: LocalSwaggerDb | null = null;

function hasLocalStorage(): boolean {
  return typeof globalThis !== "undefined" && "localStorage" in globalThis && globalThis.localStorage != null;
}

export function resetLocalSwaggerDb(seed = true): void {
  const db = seed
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

function loadDb(): LocalSwaggerDb {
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

function saveDb(db: LocalSwaggerDb): void {
  if (hasLocalStorage()) {
    globalThis.localStorage.setItem(LOCAL_SWAGGER_STORAGE_KEY, JSON.stringify(db));
  } else {
    memoryFallbackDb = db;
  }
}

function requireCurrentDoctor(db: LocalSwaggerDb): CloudDoctor & { _password: string } {
  const doc = db.doctors.find((d) => d.id === db.currentDoctorId);
  if (!doc) {
    throw new Error("Unauthorized");
  }
  return doc;
}

export const localSwaggerApi: ClinicApi & {
  getDoctorRecord(): Promise<CloudDoctor>;
} = {
  // ── Auth ────────────────────────────────────────────────────────────────
  async signup(input: SignupDto): Promise<AuthResponseDto> {
    const db = loadDb();
    if (db.doctors.some((d) => d.email.toLowerCase() === input.email.trim().toLowerCase())) {
      throw new Error("Email already registered");
    }
    const now = nowIso();
    const doc: CloudDoctor & { _password: string } = {
      id: uid(),
      createdAt: now,
      updatedAt: now,
      fullName: input.fullName.trim(),
      email: input.email.trim().toLowerCase(),
      specialty: input.specialty?.trim() || null,
      phone: input.phone?.trim() || null,
      clinicAddress: input.clinicAddress?.trim() || null,
      defaultPrescriptionTemplateId: null,
      _password: input.password,
    };
    db.doctors.push(doc);
    db.currentDoctorId = doc.id;
    saveDb(db);
    return { expiresIn: "7d", doctor: stripDoctor(doc) };
  },

  async login(input: LoginDto): Promise<AuthResponseDto> {
    const db = loadDb();
    const doc = db.doctors.find(
      (d) =>
        d.email.toLowerCase() === input.email.trim().toLowerCase() &&
        d._password === input.password
    );
    if (!doc) {
      throw new Error("Invalid credentials");
    }
    db.currentDoctorId = doc.id;
    saveDb(db);
    return { expiresIn: "7d", doctor: stripDoctor(doc) };
  },

  async logout(): Promise<{ loggedOut: boolean }> {
    const db = loadDb();
    db.currentDoctorId = null;
    saveDb(db);
    return { loggedOut: true };
  },

  async getMe(): Promise<CurrentDoctorProfileDto> {
    const db = loadDb();
    const doc = requireCurrentDoctor(db);
    return {
      id: doc.id,
      email: doc.email,
      fullName: doc.fullName,
      specialty: doc.specialty ?? null,
    };
  },

  // ── Doctors & Clinic Settings ───────────────────────────────────────────
  async getDoctorMe(): Promise<CurrentDoctorProfileDto> {
    return this.getMe();
  },

  async getDoctorRecord(): Promise<CloudDoctor> {
    const db = loadDb();
    return stripDoctor(requireCurrentDoctor(db));
  },

  async updateDoctorMe(input: UpdateCloudDoctorDto): Promise<CloudDoctor> {
    const db = loadDb();
    const doc = requireCurrentDoctor(db);
    return this.updateDoctorById(doc.id, input);
  },

  async updateDoctorById(id: string, input: UpdateCloudDoctorDto): Promise<CloudDoctor> {
    const db = loadDb();
    const doc = db.doctors.find((d) => d.id === id);
    if (!doc) throw new Error("Doctor not found");
    if (input.fullName !== undefined) doc.fullName = input.fullName;
    if (input.specialty !== undefined) doc.specialty = input.specialty || null;
    if (input.phone !== undefined) doc.phone = input.phone || null;
    if (input.clinicAddress !== undefined) doc.clinicAddress = input.clinicAddress || null;
    if (input.defaultPrescriptionTemplateId !== undefined) {
      doc.defaultPrescriptionTemplateId = input.defaultPrescriptionTemplateId || null;
    }
    doc.updatedAt = nowIso();
    saveDb(db);
    return stripDoctor(doc);
  },

  async deleteDoctorById(id: string): Promise<void> {
    const db = loadDb();
    const idx = db.doctors.findIndex((d) => d.id === id);
    if (idx === -1) throw new Error("Doctor not found");
    db.doctors.splice(idx, 1);
    if (db.currentDoctorId === id) {
      db.currentDoctorId = db.doctors[0]?.id ?? null;
    }
    saveDb(db);
  },

  // ── Patients ────────────────────────────────────────────────────────────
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
    db.operations = db.operations.filter((o) => o.patientId !== id && !removedVisitIds.has(o.visitId));
    db.prescriptions = db.prescriptions.filter((rx) => !removedVisitIds.has(rx.visitId));
    saveDb(db);
  },

  // ── Visits ──────────────────────────────────────────────────────────────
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

  // ── Uploads ─────────────────────────────────────────────────────────────
  async initiateUpload(input: InitiateUploadDto): Promise<InitiateUploadResponseDto> {
    const db = loadDb();
    const doc = requireCurrentDoctor(db);
    const now = nowIso();
    const uploadId = uid();
    const publicId = `local/${uploadId}_${input.filename.replace(/\s+/g, "_")}`;
    const record: CloudUpload = {
      id: uploadId,
      createdAt: now,
      updatedAt: now,
      userId: doc.id,
      operationId: input.operationId ?? null,
      publicId,
      secureUrl: null,
      resourceType: input.contentType.startsWith("image/") ? "image" : "raw",
      format: input.filename.includes(".")
        ? input.filename.split(".").pop()!.toLowerCase()
        : null,
      originalFilename: input.filename,
      contentType: input.contentType,
      fileSize: input.fileSize,
      status: "PENDING",
    };
    db.uploads.unshift(record);
    saveDb(db);
    return {
      uploadId,
      cloudName: "local-dev",
      apiKey: "local-key",
      timestamp: Math.floor(Date.now() / 1000),
      signature: `local-sig-${uploadId.slice(0, 8)}`,
      folder: "tbib/local",
      publicId,
    };
  },

  async confirmUpload(uploadId: string, publicId: string): Promise<CloudUpload> {
    const db = loadDb();
    const up = db.uploads.find((u) => u.id === uploadId && u.publicId === publicId);
    if (!up) throw new Error("Upload record not found");
    up.status = "COMPLETED";
    up.secureUrl = `local://uploads/${up.id}/${encodeURIComponent(up.originalFilename)}`;
    up.updatedAt = nowIso();
    saveDb(db);
    return up;
  },

  async listUploads(): Promise<CloudUpload[]> {
    const db = loadDb();
    const doc = requireCurrentDoctor(db);
    return db.uploads.filter((u) => u.userId === doc.id);
  },

  async getUploadById(uploadId: string): Promise<CloudUpload> {
    const db = loadDb();
    const up = db.uploads.find((u) => u.id === uploadId);
    if (!up) throw new Error("Upload not found");
    return up;
  },

  async cleanupAbandonedUploads(
    olderThanMinutes = 60
  ): Promise<CleanupAbandonedUploadsResponseDto> {
    const db = loadDb();
    const cutoff = Date.now() - olderThanMinutes * 60 * 1000;
    const cleanedIds: string[] = [];
    for (const u of db.uploads) {
      if (u.status === "PENDING" && new Date(u.createdAt).getTime() <= cutoff) {
        u.status = "FAILED";
        u.updatedAt = nowIso();
        cleanedIds.push(u.id);
      }
    }
    saveDb(db);
    return { cleanedCount: cleanedIds.length, cleanedIds };
  },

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

  // ── Dashboard Analytics ─────────────────────────────────────────────────
  async getDashboardStats(params?: {
    range?: "7d" | "30d" | "60d" | "90d" | "custom";
    startDate?: string;
    endDate?: string;
    doctorId?: string;
  }): Promise<DailyVisitStatDto[]> {
    const db = loadDb();
    const range = params?.range ?? "30d";
    const endDate = params?.endDate ? new Date(params.endDate) : new Date();
    const days =
      range === "7d" ? 7 : range === "60d" ? 60 : range === "90d" ? 90 : 30;
    const startDate = params?.startDate
      ? new Date(params.startDate)
      : new Date(endDate.getTime() - (days - 1) * 86400000);

    const startStr = startDate.toISOString().slice(0, 10);
    const endStr = endDate.toISOString().slice(0, 10);

    const counts = new Map<string, number>();
    for (const v of db.visits) {
      if (params?.doctorId && v.doctorId !== params.doctorId) continue;
      const day = v.visitDate.slice(0, 10);
      if (day >= startStr && day <= endStr) {
        counts.set(day, (counts.get(day) ?? 0) + 1);
      }
    }

    const series: DailyVisitStatDto[] = [];
    const cursor = new Date(startDate);
    cursor.setUTCHours(0, 0, 0, 0);
    const endCursor = new Date(endDate);
    endCursor.setUTCHours(0, 0, 0, 0);

    while (cursor <= endCursor) {
      const key = cursor.toISOString().slice(0, 10);
      series.push({ date: key, count: counts.get(key) ?? 0 });
      cursor.setUTCDate(cursor.getUTCDate() + 1);
    }
    return series;
  },
};
