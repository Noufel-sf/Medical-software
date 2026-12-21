import type {
  CloudOperation,
  CloudOperationType,
  CreateCloudOperationDto,
  UpdateCloudOperationDto,
} from "../../types";
import { cloudRequest } from "./client";

export const cloudOperationsApi = {
  // ── Operation Types ─────────────────────────────────────────────────────
  createOperationType(input: { name: string; doctorId?: string }): Promise<CloudOperationType> {
    return cloudRequest<CloudOperationType>({
      url: "/api/operation-types",
      method: "POST",
      data: input,
    });
  },

  listOperationTypes(doctorId?: string): Promise<CloudOperationType[]> {
    return cloudRequest<CloudOperationType[]>({
      url: "/api/operation-types",
      method: "GET",
      params: doctorId ? { doctorId } : undefined,
    });
  },

  getOperationTypeById(id: string): Promise<CloudOperationType> {
    return cloudRequest<CloudOperationType>({
      url: `/api/operation-types/${encodeURIComponent(id)}`,
      method: "GET",
    });
  },

  updateOperationType(
    id: string,
    input: { name?: string; doctorId?: string }
  ): Promise<CloudOperationType> {
    return cloudRequest<CloudOperationType>({
      url: `/api/operation-types/${encodeURIComponent(id)}`,
      method: "PATCH",
      data: input,
    });
  },

  deleteOperationType(id: string): Promise<void> {
    return cloudRequest<void>({
      url: `/api/operation-types/${encodeURIComponent(id)}`,
      method: "DELETE",
    });
  },

  // ── Operations ──────────────────────────────────────────────────────────
  createOperation(input: CreateCloudOperationDto): Promise<CloudOperation> {
    return cloudRequest<CloudOperation>({
      url: "/api/operations",
      method: "POST",
      data: input,
    });
  },

  listOperationsByVisit(visitId: string): Promise<CloudOperation[]> {
    return cloudRequest<CloudOperation[]>({
      url: `/api/operations/visit/${encodeURIComponent(visitId)}`,
      method: "GET",
    });
  },

  listOperationsByPatient(patientId: string): Promise<CloudOperation[]> {
    return cloudRequest<CloudOperation[]>({
      url: `/api/operations/patient/${encodeURIComponent(patientId)}`,
      method: "GET",
    });
  },

  getOperationById(id: string): Promise<CloudOperation> {
    return cloudRequest<CloudOperation>({
      url: `/api/operations/${encodeURIComponent(id)}`,
      method: "GET",
    });
  },

  updateOperation(id: string, input: UpdateCloudOperationDto): Promise<CloudOperation> {
    return cloudRequest<CloudOperation>({
      url: `/api/operations/${encodeURIComponent(id)}`,
      method: "PATCH",
      data: input,
    });
  },

  deleteOperation(id: string): Promise<void> {
    return cloudRequest<void>({
      url: `/api/operations/${encodeURIComponent(id)}`,
      method: "DELETE",
    });
  },

  attachResultFiles(operationId: string, fileIds: string[]): Promise<CloudOperation> {
    return cloudRequest<CloudOperation>({
      url: `/api/operations/${encodeURIComponent(operationId)}/result-files`,
      method: "POST",
      data: { fileIds },
    });
  },
};
