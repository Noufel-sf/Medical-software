import type {
  CloudVisit,
  CreateCloudVisitDto,
  UpdateCloudVisitDto,
} from "../../types";
import { cloudRequest } from "./client";

export const cloudVisitsApi = {
  createVisit(input: CreateCloudVisitDto): Promise<CloudVisit> {
    return cloudRequest<CloudVisit>({
      url: "/api/visits",
      method: "POST",
      data: input,
    });
  },

  listVisits(patientId?: string): Promise<CloudVisit[]> {
    return cloudRequest<CloudVisit[]>({
      url: "/api/visits",
      method: "GET",
      params: patientId ? { patientId } : undefined,
    });
  },

  getVisitById(id: string): Promise<CloudVisit> {
    return cloudRequest<CloudVisit>({
      url: `/api/visits/${encodeURIComponent(id)}`,
      method: "GET",
    });
  },

  updateVisit(id: string, input: UpdateCloudVisitDto): Promise<CloudVisit> {
    return cloudRequest<CloudVisit>({
      url: `/api/visits/${encodeURIComponent(id)}`,
      method: "PATCH",
      data: input,
    });
  },

  deleteVisit(id: string): Promise<void> {
    return cloudRequest<void>({
      url: `/api/visits/${encodeURIComponent(id)}`,
      method: "DELETE",
    });
  },
};
