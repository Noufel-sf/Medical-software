import type {
  CloudPatient,
  CreateCloudPatientDto,
  UpdateCloudPatientDto,
} from "../../types";
import { cloudRequest } from "./client";

export const cloudPatientsApi = {
  createPatient(input: CreateCloudPatientDto): Promise<CloudPatient> {
    return cloudRequest<CloudPatient>({
      url: "/api/patients",
      method: "POST",
      data: input,
    });
  },

  listPatients(): Promise<CloudPatient[]> {
    return cloudRequest<CloudPatient[]>({
      url: "/api/patients",
      method: "GET",
    });
  },

  searchPatients(q: string, limit = 20): Promise<CloudPatient[]> {
    return cloudRequest<CloudPatient[]>({
      url: "/api/patients/search",
      method: "GET",
      params: { q, limit },
    });
  },

  getPatientById(id: string): Promise<CloudPatient> {
    return cloudRequest<CloudPatient>({
      url: `/api/patients/${encodeURIComponent(id)}`,
      method: "GET",
    });
  },

  updatePatient(id: string, input: UpdateCloudPatientDto): Promise<CloudPatient> {
    return cloudRequest<CloudPatient>({
      url: `/api/patients/${encodeURIComponent(id)}`,
      method: "PATCH",
      data: input,
    });
  },

  deletePatient(id: string): Promise<void> {
    return cloudRequest<void>({
      url: `/api/patients/${encodeURIComponent(id)}`,
      method: "DELETE",
    });
  },
};
