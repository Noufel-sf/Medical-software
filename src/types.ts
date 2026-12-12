export type Language = "fr" | "ar" | "en";

export interface DoctorProfile {
  id: number;
  doctorName: string;
  specialty: string;
  clinicName: string;
  phone: string;
  address: string;
  headerNote: string;
  logoBase64: string | null;
  language: Language;
  autoBackupEnabled: boolean;
  autoBackupPath: string;
  autoBackupKeepCount: number;
  cloudBackupEnabled: boolean;
  cloudEndpoint: string;
  updatedAt: string;
}

export interface Patient {
  id: string;
  fullName: string;
  birthYear: number | null;
  birthDate: string | null;
  isBirthYearEstimated: boolean;
  gender: "M" | "F" | "";
  phone: string;
  address: string;
  notes: string;
  createdAt: string;
  updatedAt: string;
  visitCount?: number;
  lastVisitDate?: string | null;
}

export interface CreatePatientInput {
  fullName: string;
  age?: number | null;
  birthDate?: string | null;
  gender?: string;
  phone?: string;
  address?: string;
  notes?: string;
}

export interface UpdatePatientInput extends CreatePatientInput {
  id: string;
}

export interface Visit {
  id: string;
  patientId: string;
  patientName?: string;
  visitDate: string;
  note: string;
  createdAt: string;
  updatedAt: string;
  proceduresCount?: number;
  prescriptionsCount?: number;
}

export interface ProcedureType {
  id: string;
  name: string;
  category: string;
  defaultDescription: string;
  isActive: boolean;
  sortOrder: number;
}

export interface ProcedureResult {
  id: string;
  procedureId: string;
  resultText: string;
  attachmentId?: string | null;
  attachmentName?: string | null;
  createdAt: string;
}

export interface Procedure {
  id: string;
  visitId: string;
  patientId: string;
  patientName?: string;
  procedureTypeId?: string | null;
  procedureTypeName: string;
  details: string;
  createdAt: string;
  updatedAt: string;
  results: ProcedureResult[];
}

export interface MedicationItem {
  name: string;
  dosage: string;
  frequency: string;
  duration: string;
  instructions: string;
}

export interface PrescriptionTemplate {
  id: string;
  title: string;
  specialtyTag: string;
  medications: MedicationItem[];
  notes: string;
  isDefault: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Prescription {
  id: string;
  visitId: string;
  patientId: string;
  patientName?: string;
  templateId?: string | null;
  title: string;
  medications: MedicationItem[];
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export interface Attachment {
  id: string;
  patientId: string;
  visitId?: string | null;
  procedureId?: string | null;
  fileName: string;
  storedPath: string;
  mimeType: string;
  sizeBytes: number;
  createdAt: string;
}

export interface DashboardPoint {
  date: string;
  visits: number;
  uniquePatients: number;
}

export interface DashboardStats {
  totalPatients: number;
  totalVisits: number;
  visitsInPeriod: number;
  uniquePatientsInPeriod: number;
  totalProcedures: number;
  totalPrescriptions: number;
  series: DashboardPoint[];
  recentVisits: Visit[];
}

export interface BackupRecord {
  id: string;
  backupType: "local_auto" | "local_manual" | "cloud_encrypted";
  filePath: string;
  sizeBytes: number;
  checksumSha256: string;
  isEncrypted: boolean;
  status: string;
  createdAt: string;
}

export type PaymentKind = "income" | "expense" | "refund";

export interface Payment {
  id: string;
  patientId?: string | null;
  patientName?: string | null;
  visitId?: string | null;
  title: string;
  amountDa: number;
  kind: PaymentKind;
  method: string;
  paymentDate: string;
  createdAt: string;
}
