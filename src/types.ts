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

// ============================================================================
// Cloud Backend API Types (Doctor Clinic Management API v1.0.0)
// ============================================================================

export type DataMode = "local" | "cloud";

export interface CloudDoctor {
  id: string;
  createdAt: string;
  updatedAt: string;
  fullName: string;
  email: string;
  specialty: string | null;
  phone: string | null;
  clinicAddress: string | null;
  defaultPrescriptionTemplateId: string | null;
}

export interface SignupDto {
  fullName: string;
  email: string;
  password: string;
  specialty?: string;
  phone?: string;
  clinicAddress?: string;
}

export interface LoginDto {
  email: string;
  password: string;
}

export interface AuthResponseDto {
  expiresIn: string;
  doctor: CloudDoctor;
}

export interface CurrentDoctorProfileDto {
  id: string;
  email: string;
  fullName: string;
  specialty: string | null;
}

export interface UpdateCloudDoctorDto {
  fullName?: string;
  specialty?: string;
  phone?: string;
  clinicAddress?: string;
  defaultPrescriptionTemplateId?: string;
}

export interface CloudPatient {
  id: string;
  createdAt: string;
  updatedAt: string;
  firstName: string;
  lastName: string;
  phone: string | null;
  gender: string | null;
  birthYear: number | null;
  notes: string | null;
  currentAge: number | null;
  visits?: CloudVisit[];
  operations?: CloudOperation[];
  prescriptions?: CloudPrescription[];
}

export interface CreateCloudPatientDto {
  firstName: string;
  lastName: string;
  phone?: string;
  gender?: string;
  age?: number;
  birthYear?: number;
  notes?: string;
  createInitialVisit?: boolean;
  initialVisitNote?: string;
}

export interface UpdateCloudPatientDto {
  firstName?: string;
  lastName?: string;
  phone?: string;
  gender?: string;
  age?: number;
  birthYear?: number;
  notes?: string;
}

export interface CloudVisit {
  id: string;
  createdAt: string;
  updatedAt: string;
  visitDate: string;
  visitNote: string | null;
  patientId: string;
  doctorId: string | null;
  patient?: CloudPatient;
  prescriptions?: CloudPrescription[];
  operations?: CloudOperation[];
}

export interface CreateCloudVisitDto {
  patientId?: string;
  patient?: Omit<CreateCloudPatientDto, "createInitialVisit" | "initialVisitNote">;
  doctorId?: string;
  visitDate?: string;
  visitNote?: string;
  prescriptions?: Array<{
    medications: MedicationItem[];
    notes?: string;
    templateId?: string;
  }>;
  operations?: Array<{
    operationTypeId?: string;
    notes?: string;
    resultFileIds?: string[];
  }>;
}

export interface UpdateCloudVisitDto {
  doctorId?: string;
  visitDate?: string;
  visitNote?: string;
}

export interface CloudOperationType {
  id: string;
  createdAt: string;
  updatedAt: string;
  name: string;
  doctorId: string | null;
}

export interface CloudOperation {
  id: string;
  createdAt: string;
  updatedAt: string;
  notes: string | null;
  resultFileIds: string[];
  visitId: string;
  patientId: string;
  operationTypeId: string | null;
  operationType?: CloudOperationType | null;
}

export interface CreateCloudOperationDto {
  visitId: string;
  patientId?: string;
  operationTypeId?: string;
  notes?: string;
  resultFileIds?: string[];
}

export interface UpdateCloudOperationDto {
  operationTypeId?: string;
  notes?: string;
  resultFileIds?: string[];
}

export interface InitiateUploadDto {
  filename: string;
  contentType: string;
  fileSize: number;
  operationId?: string;
}

export interface InitiateUploadResponseDto {
  uploadId: string;
  cloudName: string;
  apiKey: string;
  timestamp: number;
  signature: string;
  folder: string;
  publicId: string;
}

export interface CloudUpload {
  id: string;
  createdAt: string;
  updatedAt: string;
  userId: string;
  operationId: string | null;
  publicId: string;
  secureUrl: string | null;
  resourceType: string | null;
  format: string | null;
  originalFilename: string;
  contentType: string;
  fileSize: number;
  status: string;
}

export interface CleanupAbandonedUploadsResponseDto {
  cleanedCount: number;
  cleanedIds: string[];
}

export interface CloudPrescription {
  id: string;
  createdAt: string;
  updatedAt: string;
  medications: MedicationItem[];
  notes: string | null;
  visitId: string;
  templateId: string | null;
}

export interface CloudPrescriptionTemplate {
  id: string;
  createdAt: string;
  updatedAt: string;
  name: string;
  headerConfig: Record<string, unknown> | null;
  footerConfig: Record<string, unknown> | null;
  isDefault: boolean;
  doctorId: string | null;
}

export interface DailyVisitStatDto {
  date: string;
  count: number;
}
