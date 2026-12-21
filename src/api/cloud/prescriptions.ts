import type {
  CloudPrescription,
  CloudPrescriptionTemplate,
  MedicationItem,
} from "../../types";
import { cloudRequest } from "./client";

export const cloudPrescriptionsApi = {
  // ── Prescriptions ───────────────────────────────────────────────────────
  createPrescription(input: {
    visitId: string;
    medications: MedicationItem[];
    notes?: string;
    templateId?: string;
  }): Promise<CloudPrescription> {
    return cloudRequest<CloudPrescription>({
      url: "/api/prescriptions",
      method: "POST",
      data: input,
    });
  },

  listPrescriptionsByVisit(visitId: string): Promise<CloudPrescription[]> {
    return cloudRequest<CloudPrescription[]>({
      url: `/api/prescriptions/visit/${encodeURIComponent(visitId)}`,
      method: "GET",
    });
  },

  getPrescriptionById(id: string): Promise<CloudPrescription> {
    return cloudRequest<CloudPrescription>({
      url: `/api/prescriptions/${encodeURIComponent(id)}`,
      method: "GET",
    });
  },

  updatePrescription(
    id: string,
    input: { medications?: MedicationItem[]; notes?: string; templateId?: string }
  ): Promise<CloudPrescription> {
    return cloudRequest<CloudPrescription>({
      url: `/api/prescriptions/${encodeURIComponent(id)}`,
      method: "PATCH",
      data: input,
    });
  },

  deletePrescription(id: string): Promise<void> {
    return cloudRequest<void>({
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
    return cloudRequest<CloudPrescriptionTemplate>({
      url: "/api/prescription-templates",
      method: "POST",
      data: input,
    });
  },

  listPrescriptionTemplates(doctorId?: string): Promise<CloudPrescriptionTemplate[]> {
    return cloudRequest<CloudPrescriptionTemplate[]>({
      url: "/api/prescription-templates",
      method: "GET",
      params: doctorId ? { doctorId } : undefined,
    });
  },

  getPrescriptionTemplateById(id: string): Promise<CloudPrescriptionTemplate> {
    return cloudRequest<CloudPrescriptionTemplate>({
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
    return cloudRequest<CloudPrescriptionTemplate>({
      url: `/api/prescription-templates/${encodeURIComponent(id)}`,
      method: "PATCH",
      data: input,
    });
  },

  deletePrescriptionTemplate(id: string): Promise<void> {
    return cloudRequest<void>({
      url: `/api/prescription-templates/${encodeURIComponent(id)}`,
      method: "DELETE",
    });
  },

  setDefaultPrescriptionTemplate(id: string): Promise<CloudPrescriptionTemplate> {
    return cloudRequest<CloudPrescriptionTemplate>({
      url: `/api/prescription-templates/${encodeURIComponent(id)}/set-default`,
      method: "PATCH",
    });
  },
};
