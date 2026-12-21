import type { DailyVisitStatDto } from "../../types";
import type { DashboardStatsParams } from "../clinicApi";
import { cloudRequest } from "./client";

export const cloudDashboardApi = {
  getDashboardStats(params?: DashboardStatsParams): Promise<DailyVisitStatDto[]> {
    return cloudRequest<DailyVisitStatDto[]>({
      url: "/api/dashboard/stats",
      method: "GET",
      params,
    });
  },
};
