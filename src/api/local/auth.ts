import type {
  AuthResponseDto,
  CloudDoctor,
  CurrentDoctorProfileDto,
  LoginDto,
  SignupDto,
  UpdateCloudDoctorDto,
} from "../../types";
import { loadDb, nowIso, requireCurrentDoctor, saveDb, stripDoctor, uid } from "./db";

export const localAuthApi = {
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
};
