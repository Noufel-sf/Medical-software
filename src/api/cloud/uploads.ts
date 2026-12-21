import axios from "axios";
import type {
  CleanupAbandonedUploadsResponseDto,
  CloudUpload,
  InitiateUploadDto,
  InitiateUploadResponseDto,
} from "../../types";
import { cloudRequest } from "./client";
import { cloudOperationsApi } from "./operations";

export const cloudUploadsApi = {
  initiateUpload(input: InitiateUploadDto): Promise<InitiateUploadResponseDto> {
    return cloudRequest<InitiateUploadResponseDto>({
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
    return cloudRequest<CloudUpload>({
      url: `/api/uploads/${encodeURIComponent(uploadId)}/confirm`,
      method: "POST",
      data: { publicId },
    });
  },

  listUploads(): Promise<CloudUpload[]> {
    return cloudRequest<CloudUpload[]>({
      url: "/api/uploads",
      method: "GET",
    });
  },

  getUploadById(uploadId: string): Promise<CloudUpload> {
    return cloudRequest<CloudUpload>({
      url: `/api/uploads/${encodeURIComponent(uploadId)}`,
      method: "GET",
    });
  },

  cleanupAbandonedUploads(
    olderThanMinutes = 60,
    cronSecret?: string
  ): Promise<CleanupAbandonedUploadsResponseDto> {
    return cloudRequest<CleanupAbandonedUploadsResponseDto>({
      url: "/api/uploads/cleanup",
      method: "POST",
      data: { olderThanMinutes },
      headers: cronSecret ? { "x-cron-secret": cronSecret } : undefined,
    });
  },

  async uploadOperationResultFile(file: File, operationId?: string): Promise<CloudUpload> {
    const init = await this.initiateUpload({
      filename: file.name,
      contentType: file.type || "application/octet-stream",
      fileSize: file.size,
      operationId,
    });
    await this.uploadFileToCloudinary(init, file, file.name);
    const confirmed = await this.confirmUpload(init.uploadId, init.publicId);
    if (operationId) {
      await cloudOperationsApi.attachResultFiles(operationId, [confirmed.id]);
    }
    return confirmed;
  },
};
