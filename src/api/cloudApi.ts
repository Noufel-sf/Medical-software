import axios, { type AxiosRequestConfig } from "axios";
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

export const DEFAULT_CLOUD_BASE_URL = "https://tbib-clinic-backend.vercel.app";
const CLOUD_URL_KEY = "tbib_cloud_base_url";

export function getCloudBaseUrl(): string {
  try {
    const saved = localStorage.getItem(CLOUD_URL_KEY)?.trim();
    return saved ? saved.replace(/\/+$/, "") : DEFAULT_CLOUD_BASE_URL;
  } catch {
    return DEFAULT_CLOUD_BASE_URL;
  }
}

export function setCloudBaseUrl(url: string): void {
  try {
    const cleaned = url.trim().replace(/\/+$/, "");
    if (cleaned) {
      localStorage.setItem(CLOUD_URL_KEY, cleaned);
    } else {
      localStorage.removeItem(CLOUD_URL_KEY);
    }
  } catch {
    // ignore
  }
}

export const cloudClient = axios.create({
  withCredentials: true,
  headers: {
    "Content-Type": "application/json",
  },
});

cloudClient.interceptors.request.use((config) => {
  config.baseURL = getCloudBaseUrl();
  return config;
});

async function request<T>(config: AxiosRequestConfig): Promise<T> {
  try {
    const res = await cloudClient.request<T>(config);
    return res.data;
  } catch (err) {
    if (axios.isAxiosError(err)) {
      const data = err.response?.data as { message?: string | string[] } | undefined;
      if (typeof data?.message === "string") {
        throw new Error(data.message);
      }
      if (Array.isArray(data?.message)) {
        throw new Error(data.message.join(", "));
      }
      const status = err.response?.status;
      const statusText = err.response?.statusText;
      throw new Error(
        status ? `HTTP ${status} ${statusText ?? ""}`.trim() : err.message
      );
    }
    throw err;
  }
}

export const cloudApi: ClinicApi & {
  uploadFileToCloudinary(
    init: InitiateUploadResponseDto,
    file: Blob | File,
    filename: string
  ): Promise<Record<string, unknown>>;
  uploadOperationResultFile(file: File, operationId?: string): Promise<CloudUpload>;
} = {
  // ── Auth ────────────────────────────────────────────────────────────────
  signup(input: SignupDto): Promise<AuthResponseDto> {
    return request<AuthResponseDto>({
      url: "/api/auth/signup",
      method: "POST",
      data: input,
    });
  },

  login(input: LoginDto): Promise<AuthResponseDto> {
    return request<AuthResponseDto>({
      url: "/api/auth/login",
      method: "POST",
      data: input,
    });
  },

  logout(): Promise<{ loggedOut: boolean }> {
    return request<{ loggedOut: boolean }>({
      url: "/api/auth/logout",
      method: "POST",
    });
  },

  getMe(): Promise<CurrentDoctorProfileDto> {
    return request<CurrentDoctorProfileDto>({
      url: "/api/auth/me",
      method: "GET",
    });
  },

  // ── Doctors & Clinic Settings ───────────────────────────────────────────
  getDoctorMe(): Promise<CurrentDoctorProfileDto> {
    return request<CurrentDoctorProfileDto>({
      url: "/api/doctors/me",
      method: "GET",
    });
  },

  updateDoctorMe(input: UpdateCloudDoctorDto): Promise<CloudDoctor> {
    return request<CloudDoctor>({
      url: "/api/doctors/me",
      method: "PATCH",
      data: input,
    });
  },

  updateDoctorById(id: string, input: UpdateCloudDoctorDto): Promise<CloudDoctor> {
    return request<CloudDoctor>({
      url: `/api/doctors/${encodeURIComponent(id)}`,
      method: "PATCH",
      data: input,
    });
  },

  deleteDoctorById(id: string): Promise<void> {
    return request<void>({
      url: `/api/doctors/${encodeURIComponent(id)}`,
      method: "DELETE",
    });
  },

  // ── Patients ────────────────────────────────────────────────────────────
  createPatient(input: CreateCloudPatientDto): Promise<CloudPatient> {
    return request<CloudPatient>({
      url: "/api/patients",
      method: "POST",
      data: input,
    });
  },

  listPatients(): Promise<CloudPatient[]> {
    return request<CloudPatient[]>({
      url: "/api/patients",
      method: "GET",
    });
  },

  searchPatients(q: string, limit = 20): Promise<CloudPatient[]> {
    return request<CloudPatient[]>({
      url: "/api/patients/search",
      method: "GET",
      params: { q, limit },
    });
  },

  getPatientById(id: string): Promise<CloudPatient> {
    return request<CloudPatient>({
      url: `/api/patients/${encodeURIComponent(id)}`,
      method: "GET",
    });
  },

  updatePatient(id: string, input: UpdateCloudPatientDto): Promise<CloudPatient> {
    return request<CloudPatient>({
      url: `/api/patients/${encodeURIComponent(id)}`,
      method: "PATCH",
      data: input,
    });
  },

  deletePatient(id: string): Promise<void> {
    return request<void>({
      url: `/api/patients/${encodeURIComponent(id)}`,
      method: "DELETE",
    });
  },

  // ── Visits ──────────────────────────────────────────────────────────────
  createVisit(input: CreateCloudVisitDto): Promise<CloudVisit> {
    return request<CloudVisit>({
      url: "/api/visits",
      method: "POST",
      data: input,
    });
  },

  listVisits(patientId?: string): Promise<CloudVisit[]> {
    return request<CloudVisit[]>({
      url: "/api/visits",
      method: "GET",
      params: patientId ? { patientId } : undefined,
    });
  },

  getVisitById(id: string): Promise<CloudVisit> {
    return request<CloudVisit>({
      url: `/api/visits/${encodeURIComponent(id)}`,
      method: "GET",
    });
  },

  updateVisit(id: string, input: UpdateCloudVisitDto): Promise<CloudVisit> {
    return request<CloudVisit>({
      url: `/api/visits/${encodeURIComponent(id)}`,
      method: "PATCH",
      data: input,
    });
  },

  deleteVisit(id: string): Promise<void> {
    return request<void>({
      url: `/api/visits/${encodeURIComponent(id)}`,
      method: "DELETE",
    });
  },

  // ── Operation Types ─────────────────────────────────────────────────────
  createOperationType(input: { name: string; doctorId?: string }): Promise<CloudOperationType> {
    return request<CloudOperationType>({
      url: "/api/operation-types",
      method: "POST",
      data: input,
    });
  },

  listOperationTypes(doctorId?: string): Promise<CloudOperationType[]> {
    return request<CloudOperationType[]>({
      url: "/api/operation-types",
      method: "GET",
      params: doctorId ? { doctorId } : undefined,
    });
  },

  getOperationTypeById(id: string): Promise<CloudOperationType> {
    return request<CloudOperationType>({
      url: `/api/operation-types/${encodeURIComponent(id)}`,
      method: "GET",
    });
  },

  updateOperationType(
    id: string,
    input: { name?: string; doctorId?: string }
  ): Promise<CloudOperationType> {
    return request<CloudOperationType>({
      url: `/api/operation-types/${encodeURIComponent(id)}`,
      method: "PATCH",
      data: input,
    });
  },

  deleteOperationType(id: string): Promise<void> {
    return request<void>({
      url: `/api/operation-types/${encodeURIComponent(id)}`,
      method: "DELETE",
    });
  },

  // ── Operations ──────────────────────────────────────────────────────────
  createOperation(input: CreateCloudOperationDto): Promise<CloudOperation> {
    return request<CloudOperation>({
      url: "/api/operations",
      method: "POST",
      data: input,
    });
  },

  listOperationsByVisit(visitId: string): Promise<CloudOperation[]> {
    return request<CloudOperation[]>({
      url: `/api/operations/visit/${encodeURIComponent(visitId)}`,
      method: "GET",
    });
  },

  listOperationsByPatient(patientId: string): Promise<CloudOperation[]> {
    return request<CloudOperation[]>({
      url: `/api/operations/patient/${encodeURIComponent(patientId)}`,
      method: "GET",
    });
  },

  getOperationById(id: string): Promise<CloudOperation> {
    return request<CloudOperation>({
      url: `/api/operations/${encodeURIComponent(id)}`,
      method: "GET",
    });
  },

  updateOperation(id: string, input: UpdateCloudOperationDto): Promise<CloudOperation> {
    return request<CloudOperation>({
      url: `/api/operations/${encodeURIComponent(id)}`,
      method: "PATCH",
      data: input,
    });
  },

  deleteOperation(id: string): Promise<void> {
    return request<void>({
      url: `/api/operations/${encodeURIComponent(id)}`,
      method: "DELETE",
    });
  },

  attachResultFiles(operationId: string, fileIds: string[]): Promise<CloudOperation> {
    return request<CloudOperation>({
      url: `/api/operations/${encodeURIComponent(operationId)}/result-files`,
      method: "POST",
      data: { fileIds },
    });
  },

  // ── Uploads (Direct to Cloudinary) ──────────────────────────────────────
  initiateUpload(input: InitiateUploadDto): Promise<InitiateUploadResponseDto> {
    return request<InitiateUploadResponseDto>({
      url: "/api/uploads/initiate",
      method: "POST",
      data: input,
    });
  },

  async uploadFileToCloudinary(
    init: InitiateUploadResponseDto,
    file: Blob | File,
    filename: string
  ): Promise<Record<string, unknown>> {
    const formData = new FormData();
    formData.append("file", file, filename);
    formData.append("api_key", init.apiKey);
    formData.append("timestamp", String(init.timestamp));
    formData.append("signature", init.signature);
    formData.append("folder", init.folder);
    formData.append("public_id", init.publicId);

    const res = await axios.post<Record<string, unknown>>(
      `https://api.cloudinary.com/v1_1/${init.cloudName}/auto/upload`,
      formData
    );
    return res.data;
  },

  confirmUpload(uploadId: string, publicId: string): Promise<CloudUpload> {
    return request<CloudUpload>({
      url: `/api/uploads/${encodeURIComponent(uploadId)}/confirm`,
      method: "POST",
      data: { publicId },
    });
  },

  listUploads(): Promise<CloudUpload[]> {
    return request<CloudUpload[]>({
      url: "/api/uploads",
      method: "GET",
    });
  },

  getUploadById(uploadId: string): Promise<CloudUpload> {
    return request<CloudUpload>({
      url: `/api/uploads/${encodeURIComponent(uploadId)}`,
      method: "GET",
    });
  },

  cleanupAbandonedUploads(
    olderThanMinutes = 60,
    cronSecret?: string
  ): Promise<CleanupAbandonedUploadsResponseDto> {
    return request<CleanupAbandonedUploadsResponseDto>({
      url: "/api/uploads/cleanup",
      method: "POST",
      data: { olderThanMinutes },
      headers: cronSecret ? { "x-cron-secret": cronSecret } : undefined,
    });
  },

  async uploadOperationResultFile(
    file: File,
    operationId?: string
  ): Promise<CloudUpload> {
    const init = await this.initiateUpload({
      filename: file.name,
      contentType: file.type || "application/octet-stream",
      fileSize: file.size,
      operationId,
    });
    await this.uploadFileToCloudinary(init, file, file.name);
    const confirmed = await this.confirmUpload(init.uploadId, init.publicId);
    if (operationId) {
      await this.attachResultFiles(operationId, [confirmed.id]);
    }
    return confirmed;
  },

  // ── Prescriptions ───────────────────────────────────────────────────────
  createPrescription(input: {
    visitId: string;
    medications: MedicationItem[];
    notes?: string;
    templateId?: string;
  }): Promise<CloudPrescription> {
    return request<CloudPrescription>({
      url: "/api/prescriptions",
      method: "POST",
      data: input,
    });
  },

  listPrescriptionsByVisit(visitId: string): Promise<CloudPrescription[]> {
    return request<CloudPrescription[]>({
      url: `/api/prescriptions/visit/${encodeURIComponent(visitId)}`,
      method: "GET",
    });
  },

  getPrescriptionById(id: string): Promise<CloudPrescription> {
    return request<CloudPrescription>({
      url: `/api/prescriptions/${encodeURIComponent(id)}`,
      method: "GET",
    });
  },

  updatePrescription(
    id: string,
    input: {
      medications?: MedicationItem[];
      notes?: string;
      templateId?: string;
    }
  ): Promise<CloudPrescription> {
    return request<CloudPrescription>({
      url: `/api/prescriptions/${encodeURIComponent(id)}`,
      method: "PATCH",
      data: input,
    });
  },

  deletePrescription(id: string): Promise<void> {
    return request<void>({
      url: `/api/prescriptions/${encodeURIComponent(id)}`,
      method: "DELETE",
    });
  },

  // ── Prescription Templates ──────────────────────────────────────────────
  createPrescriptionTemplate(input: {
    name: string;
    headerConfig?: Record<string, unknown>;
    footerConfig?: Record<string, unknown>;
    isDefault?: boolean;
    doctorId?: string;
  }): Promise<CloudPrescriptionTemplate> {
    return request<CloudPrescriptionTemplate>({
      url: "/api/prescription-templates",
      method: "POST",
      data: input,
    });
  },

  listPrescriptionTemplates(doctorId?: string): Promise<CloudPrescriptionTemplate[]> {
    return request<CloudPrescriptionTemplate[]>({
      url: "/api/prescription-templates",
      method: "GET",
      params: doctorId ? { doctorId } : undefined,
    });
  },

  getPrescriptionTemplateById(id: string): Promise<CloudPrescriptionTemplate> {
    return request<CloudPrescriptionTemplate>({
      url: `/api/prescription-templates/${encodeURIComponent(id)}`,
      method: "GET",
    });
  },

  updatePrescriptionTemplate(
    id: string,
    input: {
      name?: string;
      headerConfig?: Record<string, unknown>;
      footerConfig?: Record<string, unknown>;
      isDefault?: boolean;
      doctorId?: string;
    }
  ): Promise<CloudPrescriptionTemplate> {
    return request<CloudPrescriptionTemplate>({
      url: `/api/prescription-templates/${encodeURIComponent(id)}`,
      method: "PATCH",
      data: input,
    });
  },

  deletePrescriptionTemplate(id: string): Promise<void> {
    return request<void>({
      url: `/api/prescription-templates/${encodeURIComponent(id)}`,
      method: "DELETE",
    });
  },

  setDefaultPrescriptionTemplate(id: string): Promise<CloudPrescriptionTemplate> {
    return request<CloudPrescriptionTemplate>({
      url: `/api/prescription-templates/${encodeURIComponent(id)}/set-default`,
      method: "PATCH",
    });
  },

  // ── Dashboard Analytics ─────────────────────────────────────────────────
  getDashboardStats(params?: {
    range?: "7d" | "30d" | "60d" | "90d" | "custom";
    startDate?: string;
    endDate?: string;
    doctorId?: string;
  }): Promise<DailyVisitStatDto[]> {
    return request<DailyVisitStatDto[]>({
      url: "/api/dashboard/stats",
      method: "GET",
      params,
    });
  },
};
