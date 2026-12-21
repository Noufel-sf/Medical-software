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
  DataMode,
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

export interface DashboardStatsParams {
  range?: "7d" | "30d" | "60d" | "90d" | "custom";
  startDate?: string;
  endDate?: string;
  doctorId?: string;
}

/**
 * Single Repository contract matching the Doctor Clinic Management API (Swagger v1.0.0).
 * Implemented by both `localSwaggerApi` (offline/seed) and `cloudApi` (Axios HTTP).
 */
export interface ClinicApi {
  // Auth
  signup(input: SignupDto): Promise<AuthResponseDto>;
  login(input: LoginDto): Promise<AuthResponseDto>;
  logout(): Promise<{ loggedOut: boolean }>;
  getMe(): Promise<CurrentDoctorProfileDto>;

  // Doctors & Clinic Settings
  getDoctorMe(): Promise<CurrentDoctorProfileDto>;
  updateDoctorMe(input: UpdateCloudDoctorDto): Promise<CloudDoctor>;
  updateDoctorById(id: string, input: UpdateCloudDoctorDto): Promise<CloudDoctor>;
  deleteDoctorById(id: string): Promise<void>;

  // Patients
  createPatient(input: CreateCloudPatientDto): Promise<CloudPatient>;
  listPatients(): Promise<CloudPatient[]>;
  searchPatients(q: string, limit?: number): Promise<CloudPatient[]>;
  getPatientById(id: string): Promise<CloudPatient>;
  updatePatient(id: string, input: UpdateCloudPatientDto): Promise<CloudPatient>;
  deletePatient(id: string): Promise<void>;

  // Visits
  createVisit(input: CreateCloudVisitDto): Promise<CloudVisit>;
  listVisits(patientId?: string): Promise<CloudVisit[]>;
  getVisitById(id: string): Promise<CloudVisit>;
  updateVisit(id: string, input: UpdateCloudVisitDto): Promise<CloudVisit>;
  deleteVisit(id: string): Promise<void>;

  // Operation Types
  createOperationType(input: { name: string; doctorId?: string }): Promise<CloudOperationType>;
  listOperationTypes(doctorId?: string): Promise<CloudOperationType[]>;
  getOperationTypeById(id: string): Promise<CloudOperationType>;
  updateOperationType(
    id: string,
    input: { name?: string; doctorId?: string }
  ): Promise<CloudOperationType>;
  deleteOperationType(id: string): Promise<void>;

  // Operations
  createOperation(input: CreateCloudOperationDto): Promise<CloudOperation>;
  listOperationsByVisit(visitId: string): Promise<CloudOperation[]>;
  listOperationsByPatient(patientId: string): Promise<CloudOperation[]>;
  getOperationById(id: string): Promise<CloudOperation>;
  updateOperation(id: string, input: UpdateCloudOperationDto): Promise<CloudOperation>;
  deleteOperation(id: string): Promise<void>;
  attachResultFiles(operationId: string, fileIds: string[]): Promise<CloudOperation>;

  // Uploads
  initiateUpload(input: InitiateUploadDto): Promise<InitiateUploadResponseDto>;
  confirmUpload(uploadId: string, publicId: string): Promise<CloudUpload>;
  listUploads(): Promise<CloudUpload[]>;
  getUploadById(uploadId: string): Promise<CloudUpload>;
  cleanupAbandonedUploads(
    olderThanMinutes?: number,
    cronSecret?: string
  ): Promise<CleanupAbandonedUploadsResponseDto>;

  // Prescriptions
  createPrescription(input: {
    visitId: string;
    medications: MedicationItem[];
    notes?: string;
    templateId?: string;
  }): Promise<CloudPrescription>;
  listPrescriptionsByVisit(visitId: string): Promise<CloudPrescription[]>;
  getPrescriptionById(id: string): Promise<CloudPrescription>;
  updatePrescription(
    id: string,
    input: { medications?: MedicationItem[]; notes?: string; templateId?: string }
  ): Promise<CloudPrescription>;
  deletePrescription(id: string): Promise<void>;

  // Prescription Templates
  createPrescriptionTemplate(input: {
    name: string;
    headerConfig?: Record<string, unknown>;
    footerConfig?: Record<string, unknown>;
    isDefault?: boolean;
    doctorId?: string;
  }): Promise<CloudPrescriptionTemplate>;
  listPrescriptionTemplates(doctorId?: string): Promise<CloudPrescriptionTemplate[]>;
  getPrescriptionTemplateById(id: string): Promise<CloudPrescriptionTemplate>;
  updatePrescriptionTemplate(
    id: string,
    input: {
      name?: string;
      headerConfig?: Record<string, unknown>;
      footerConfig?: Record<string, unknown>;
      isDefault?: boolean;
      doctorId?: string;
    }
  ): Promise<CloudPrescriptionTemplate>;
  deletePrescriptionTemplate(id: string): Promise<void>;
  setDefaultPrescriptionTemplate(id: string): Promise<CloudPrescriptionTemplate>;

  // Dashboard Analytics
  getDashboardStats(params?: DashboardStatsParams): Promise<DailyVisitStatDto[]>;
}

const DATA_MODE_KEY = "tbib_data_mode";

export function getDataMode(): DataMode {
  try {
    const saved = localStorage.getItem(DATA_MODE_KEY);
    return saved === "cloud" ? "cloud" : "local";
  } catch {
    return "local";
  }
}

export function setDataModeStorage(mode: DataMode): void {
  try {
    localStorage.setItem(DATA_MODE_KEY, mode);
  } catch {
    // ignore
  }
}
