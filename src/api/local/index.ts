import type { CloudDoctor } from "../../types";
import type { ClinicApi } from "../clinicApi";
import { localAuthApi } from "./auth";
import { localDashboardApi } from "./dashboard";
import { localOperationsApi } from "./operations";
import { localPatientsApi } from "./patients";
import { localPrescriptionsApi } from "./prescriptions";
import { localUploadsApi } from "./uploads";
import { localVisitsApi } from "./visits";

export { LOCAL_SWAGGER_STORAGE_KEY, resetLocalSwaggerDb } from "./db";
export { createSeedSwaggerDb } from "./seed";

export const localSwaggerApi: ClinicApi & {
  getDoctorRecord(): Promise<CloudDoctor>;
} = {
  ...localAuthApi,
  ...localPatientsApi,
  ...localVisitsApi,
  ...localOperationsApi,
  ...localUploadsApi,
  ...localPrescriptionsApi,
  ...localDashboardApi,
};
