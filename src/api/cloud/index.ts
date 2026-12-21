import type { CloudUpload, InitiateUploadResponseDto } from "../../types";
import type { ClinicApi } from "../clinicApi";
import { cloudAuthApi } from "./auth";
import { cloudDashboardApi } from "./dashboard";
import { cloudOperationsApi } from "./operations";
import { cloudPatientsApi } from "./patients";
import { cloudPrescriptionsApi } from "./prescriptions";
import { cloudUploadsApi } from "./uploads";
import { cloudVisitsApi } from "./visits";

export {
  DEFAULT_CLOUD_BASE_URL,
  cloudClient,
  getCloudBaseUrl,
  setCloudBaseUrl,
} from "./client";

export const cloudApi: ClinicApi & {
  uploadFileToCloudinary(
    init: InitiateUploadResponseDto,
    file: Blob | File,
    filename: string
  ): Promise<Record<string, unknown>>;
  uploadOperationResultFile(file: File, operationId?: string): Promise<CloudUpload>;
} = {
  ...cloudAuthApi,
  ...cloudPatientsApi,
  ...cloudVisitsApi,
  ...cloudOperationsApi,
  ...cloudUploadsApi,
  ...cloudPrescriptionsApi,
  ...cloudDashboardApi,
};
