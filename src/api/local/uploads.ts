import type {
  CleanupAbandonedUploadsResponseDto,
  CloudUpload,
  InitiateUploadDto,
  InitiateUploadResponseDto,
} from "../../types";
import { loadDb, nowIso, requireCurrentDoctor, saveDb, uid } from "./db";

export const localUploadsApi = {
  async initiateUpload(input: InitiateUploadDto): Promise<InitiateUploadResponseDto> {
    const db = loadDb();
    const doc = requireCurrentDoctor(db);
    const now = nowIso();
    const uploadId = uid();
    const publicId = `local/${uploadId}_${input.filename.replace(/\s+/g, "_")}`;
    const record: CloudUpload = {
      id: uploadId,
      createdAt: now,
      updatedAt: now,
      userId: doc.id,
      operationId: input.operationId ?? null,
      publicId,
      secureUrl: null,
      resourceType: input.contentType.startsWith("image/") ? "image" : "raw",
      format: input.filename.includes(".")
        ? input.filename.split(".").pop()!.toLowerCase()
        : null,
      originalFilename: input.filename,
      contentType: input.contentType,
      fileSize: input.fileSize,
      status: "PENDING",
    };
    db.uploads.unshift(record);
    saveDb(db);
    return {
      uploadId,
      cloudName: "local-dev",
      apiKey: "local-key",
      timestamp: Math.floor(Date.now() / 1000),
      signature: `local-sig-${uploadId.slice(0, 8)}`,
      folder: "tbib/local",
      publicId,
    };
  },

  async confirmUpload(uploadId: string, publicId: string): Promise<CloudUpload> {
    const db = loadDb();
    const up = db.uploads.find((u) => u.id === uploadId && u.publicId === publicId);
    if (!up) throw new Error("Upload record not found");
    up.status = "COMPLETED";
    up.secureUrl = `local://uploads/${up.id}/${encodeURIComponent(up.originalFilename)}`;
    up.updatedAt = nowIso();
    saveDb(db);
    return up;
  },

  async listUploads(): Promise<CloudUpload[]> {
    const db = loadDb();
    const doc = requireCurrentDoctor(db);
    return db.uploads.filter((u) => u.userId === doc.id);
  },

  async getUploadById(uploadId: string): Promise<CloudUpload> {
    const db = loadDb();
    const up = db.uploads.find((u) => u.id === uploadId);
    if (!up) throw new Error("Upload not found");
    return up;
  },

  async cleanupAbandonedUploads(
    olderThanMinutes = 60
  ): Promise<CleanupAbandonedUploadsResponseDto> {
    const db = loadDb();
    const cutoff = Date.now() - olderThanMinutes * 60 * 1000;
    const cleanedIds: string[] = [];
    for (const u of db.uploads) {
      if (u.status === "PENDING" && new Date(u.createdAt).getTime() <= cutoff) {
        u.status = "FAILED";
        u.updatedAt = nowIso();
        cleanedIds.push(u.id);
      }
    }
    saveDb(db);
    return { cleanedCount: cleanedIds.length, cleanedIds };
  },
};
