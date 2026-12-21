import type { DailyVisitStatDto } from "../../types";
import type { DashboardStatsParams } from "../clinicApi";
import { loadDb } from "./db";

export const localDashboardApi = {
  async getDashboardStats(params?: DashboardStatsParams): Promise<DailyVisitStatDto[]> {
    const db = loadDb();
    const range = params?.range ?? "30d";
    const endDate = params?.endDate ? new Date(params.endDate) : new Date();
    const days = range === "7d" ? 7 : range === "60d" ? 60 : range === "90d" ? 90 : 30;
    const startDate = params?.startDate
      ? new Date(params.startDate)
      : new Date(endDate.getTime() - (days - 1) * 86400000);

    const startStr = startDate.toISOString().slice(0, 10);
    const endStr = endDate.toISOString().slice(0, 10);

    const counts = new Map<string, number>();
    for (const v of db.visits) {
      if (params?.doctorId && v.doctorId !== params.doctorId) continue;
      const day = v.visitDate.slice(0, 10);
      if (day >= startStr && day <= endStr) {
        counts.set(day, (counts.get(day) ?? 0) + 1);
      }
    }

    const series: DailyVisitStatDto[] = [];
    const cursor = new Date(startDate);
    cursor.setUTCHours(0, 0, 0, 0);
    const endCursor = new Date(endDate);
    endCursor.setUTCHours(0, 0, 0, 0);

    while (cursor <= endCursor) {
      const key = cursor.toISOString().slice(0, 10);
      series.push({ date: key, count: counts.get(key) ?? 0 });
      cursor.setUTCDate(cursor.getUTCDate() + 1);
    }
    return series;
  },
};
