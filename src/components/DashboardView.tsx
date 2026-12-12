import React from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Activity, CalendarDays, FileText, Stethoscope, Users } from "lucide-react";
import type { DashboardStats, Visit } from "../types";

interface Props {
  stats: DashboardStats | null;
  months: number;
  onChangeMonths: (m: number) => void;
  onOpenPatient: (patientId: string, visitId?: string) => void;
  t: Record<string, string>;
}

export const DashboardView: React.FC<Props> = ({
  stats,
  months,
  onChangeMonths,
  onOpenPatient,
  t,
}) => {
  const kpis = [
    {
      label: t.totalPatients,
      value: stats?.totalPatients ?? 0,
      icon: Users,
      accent: "bg-blue-50 text-blue-600 border-blue-100",
    },
    {
      label: t.visitsPeriod,
      value: stats?.visitsInPeriod ?? 0,
      icon: CalendarDays,
      accent: "bg-emerald-50 text-emerald-600 border-emerald-100",
    },
    {
      label: t.uniquePatientsPeriod,
      value: stats?.uniquePatientsInPeriod ?? 0,
      icon: Activity,
      accent: "bg-indigo-50 text-indigo-600 border-indigo-100",
    },
    {
      label: t.proceduresCount,
      value: stats?.totalProcedures ?? 0,
      icon: Stethoscope,
      accent: "bg-amber-50 text-amber-600 border-amber-100",
    },
  ];

  return (
    <div className="space-y-6">
      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {kpis.map((k) => {
          const Icon = k.icon;
          return (
            <div
              key={k.label}
              className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-2xs flex items-center justify-between"
            >
              <div>
                <p className="text-xs font-semibold text-slate-500">{k.label}</p>
                <p className="text-2xl font-extrabold text-slate-900 mt-1 tabular-nums">
                  {k.value}
                </p>
              </div>
              <div className={`w-11 h-11 rounded-xl border flex items-center justify-center ${k.accent}`}>
                <Icon className="w-5 h-5" />
              </div>
            </div>
          );
        })}
      </div>

      {/* Main Chart + Recent Visits */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className="xl:col-span-2 bg-white rounded-2xl border border-slate-200/90 p-6 shadow-2xs">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
            <div>
              <h2 className="text-base font-bold text-slate-900">{t.activityChartTitle}</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                {t.totalVisits}: {stats?.totalVisits ?? 0} • {t.prescriptionsCount}:{" "}
                {stats?.totalPrescriptions ?? 0}
              </p>
            </div>
            <div className="inline-flex rounded-xl bg-slate-100 p-1 text-xs font-semibold">
              {[
                { m: 1, label: t.last1Month },
                { m: 2, label: t.last2Months },
                { m: 3, label: t.last3Months },
              ].map((opt) => (
                <button
                  key={opt.m}
                  onClick={() => onChangeMonths(opt.m)}
                  className={`px-3 py-1.5 rounded-lg transition cursor-pointer ${
                    months === opt.m
                      ? "bg-white text-blue-600 shadow-xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={stats?.series ?? []} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="visitsGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#2563eb" stopOpacity={0.22} />
                    <stop offset="95%" stopColor="#2563eb" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="patientsGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.18} />
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis
                  dataKey="date"
                  tick={{ fontSize: 11, fill: "#64748b" }}
                  tickFormatter={(v: string) => v.slice(5)}
                  minTickGap={24}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fontSize: 11, fill: "#64748b" }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={{
                    borderRadius: "12px",
                    border: "1px solid #e2e8f0",
                    boxShadow: "0 10px 25px -5px rgb(0 0 0 / 0.08)",
                    fontSize: "12px",
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="visits"
                  name={t.visits}
                  stroke="#2563eb"
                  strokeWidth={2.2}
                  fillOpacity={1}
                  fill="url(#visitsGrad)"
                />
                <Area
                  type="monotone"
                  dataKey="uniquePatients"
                  name={t.uniquePatientsPeriod}
                  stroke="#10b981"
                  strokeWidth={2}
                  fillOpacity={1}
                  fill="url(#patientsGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Recent Visits */}
        <div className="bg-white rounded-2xl border border-slate-200/90 p-6 shadow-2xs flex flex-col">
          <h2 className="text-base font-bold text-slate-900 mb-4">{t.recentVisits}</h2>
          {!stats?.recentVisits.length ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center py-8 text-slate-400">
              <FileText className="w-8 h-8 mb-2 opacity-60" />
              <p className="text-sm">{t.noVisitsYet}</p>
            </div>
          ) : (
            <div className="space-y-2.5 overflow-y-auto">
              {stats.recentVisits.map((v: Visit) => (
                <button
                  key={v.id}
                  onClick={() => onOpenPatient(v.patientId, v.id)}
                  className="w-full text-start p-3 rounded-xl border border-slate-100 hover:border-blue-200 hover:bg-blue-50/40 transition cursor-pointer flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-slate-900 truncate">{v.patientName}</p>
                    <p className="text-xs text-slate-500 truncate mt-0.5">
                      {v.note || v.visitDate}
                    </p>
                  </div>
                  <div className="text-end shrink-0">
                    <span className="text-[11px] font-semibold text-blue-600 bg-blue-50 px-2 py-0.5 rounded-lg">
                      {v.visitDate}
                    </span>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
