import React from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  Activity,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Clock,
  FileText,
  MoreHorizontal,
  Pill,
  Stethoscope,
  Users,
} from "lucide-react";
import type { DashboardStats, Visit } from "../types";
import { DataTableShell } from "./DataTableShell";

interface Props {
  stats: DashboardStats | null;
  months: number;
  onChangeMonths: (m: number) => void;
  onOpenPatient: (patientId: string, visitId?: string) => void;
  t: Record<string, string>;
}

const AVATAR_COLORS = [
  "bg-red-500",
  "bg-primary",
  "bg-emerald-600",
  "bg-amber-500",
  "bg-indigo-600",
  "bg-pink-600",
];

export function getInitials(name?: string): string {
  if (!name) return "?";
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

export function getAvatarColor(name?: string): string {
  if (!name) return AVATAR_COLORS[0];
  let sum = 0;
  for (let i = 0; i < name.length; i++) sum += name.charCodeAt(i);
  return AVATAR_COLORS[sum % AVATAR_COLORS.length];
}

export const DashboardView: React.FC<Props> = ({
  stats,
  months,
  onChangeMonths,
  onOpenPatient,
  t,
}) => {
  const [feedPage, setFeedPage] = React.useState(1);
  const feedItems = stats?.recentVisits ?? [];
  const feedPageSize = 4;
  const feedTotalPages = Math.max(1, Math.ceil(feedItems.length / feedPageSize));
  const safeFeedPage = Math.min(feedPage, feedTotalPages);
  const visibleFeed = feedItems.slice(
    (safeFeedPage - 1) * feedPageSize,
    safeFeedPage * feedPageSize
  );
  const todayStr = new Date().toISOString().slice(0, 10);
  const todayCount = feedItems.filter((v) => v.visitDate === todayStr).length;
  const kpis = [
    {
      label: t.totalPatients,
      value: stats?.totalPatients ?? 0,
      icon: Users,
      iconColor: "text-emerald-600",
      badgeText: t.patients,
      badgeClass: "bg-emerald-50 text-emerald-700 border-emerald-200",
    },
    {
      label: t.visitsPeriod,
      value: stats?.visitsInPeriod ?? 0,
      icon: CalendarDays,
      iconColor: "text-primary",
      badgeText: t.visits,
      badgeClass: "bg-primary-soft text-primary border-primary-border",
    },
    {
      label: t.uniquePatientsPeriod,
      value: stats?.uniquePatientsInPeriod ?? 0,
      icon: Activity,
      iconColor: "text-indigo-600",
      badgeText: t.uniquePatientsPeriod,
      badgeClass: "bg-indigo-50 text-indigo-700 border-indigo-200",
    },
    {
      label: t.proceduresCount,
      value: stats?.totalProcedures ?? 0,
      icon: Stethoscope,
      iconColor: "text-rose-600",
      badgeText: t.procedures,
      badgeClass: "bg-rose-50 text-rose-700 border-rose-200",
    },
  ];

  return (
    <div className="space-y-5">
      {/* KPI Cards (DentDz crisp 0px radius style) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {kpis.map((k) => {
          const Icon = k.icon;
          return (
            <div
              key={k.label}
              className="bg-white border border-slate-200 p-5 flex flex-col justify-between gap-4"
            >
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-600">
                <Icon className={`w-4 h-4 ${k.iconColor}`} />
                <span>{k.label}</span>
              </div>
              <div className="flex items-end justify-between gap-2">
                <span className="text-2xl font-extrabold text-slate-900 tabular-nums leading-none">
                  {k.value}
                </span>
                <span
                  className={`px-2 py-0.5 text-[11px] font-semibold border ${k.badgeClass}`}
                >
                  {k.badgeText}
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Main Chart + Side Recent Visits */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
        <div className="xl:col-span-2 bg-white border border-slate-200 p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
            <div>
              <h2 className="text-base font-bold text-slate-900">{t.activityChartTitle}</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                {t.totalVisits}: {stats?.totalVisits ?? 0} • {t.prescriptionsCount}:{" "}
                {stats?.totalPrescriptions ?? 0}
              </p>
            </div>
            <div className="inline-flex border border-slate-200 bg-slate-50 text-xs font-semibold">
              {[
                { m: 1, label: t.last1Month },
                { m: 2, label: t.last2Months },
                { m: 3, label: t.last3Months },
              ].map((opt) => (
                <button
                  key={opt.m}
                  onClick={() => onChangeMonths(opt.m)}
                  className={`px-3.5 py-1.5 transition cursor-pointer border-e border-slate-200 last:border-e-0 ${
                    months === opt.m
                      ? "bg-primary text-white"
                      : "text-slate-600 hover:bg-white hover:text-slate-900"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={stats?.series ?? []}
                margin={{ top: 8, right: 8, left: -20, bottom: 0 }}
                barGap={2}
              >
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
                  cursor={{ fill: "#f1f5f9" }}
                  contentStyle={{
                    borderRadius: "0px",
                    border: "1px solid #e2e8f0",
                    boxShadow: "0 4px 12px rgb(0 0 0 / 0.06)",
                    fontSize: "12px",
                  }}
                />
                <Legend
                  iconType="square"
                  iconSize={10}
                  wrapperStyle={{ fontSize: "11px", paddingTop: "8px" }}
                />
                <Bar
                  dataKey="visits"
                  name={t.visits}
                  fill="var(--color-primary)"
                  radius={[0, 0, 0, 0]}
                  maxBarSize={18}
                />
                <Bar
                  dataKey="uniquePatients"
                  name={t.uniquePatientsPeriod}
                  fill="var(--color-success)"
                  radius={[0, 0, 0, 0]}
                  maxBarSize={18}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Right Side Paginated Activity Feed (DentDz card style) */}
        <div className="bg-surface border border-border p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2 mb-4">
              <h2 className="text-sm font-bold text-foreground">Activité du jour</h2>
              <span className="px-2.5 py-0.5 text-[11px] font-semibold bg-primary-soft text-primary border border-primary-border">
                {todayCount} aujourd'hui
              </span>
            </div>

            {!feedItems.length ? (
              <div className="flex flex-col items-center justify-center text-center py-12 text-muted">
                <FileText className="w-8 h-8 mb-2 opacity-60" />
                <p className="text-sm">{t.noVisitsYet}</p>
              </div>
            ) : (
              <div className="space-y-2.5">
                {visibleFeed.map((v: Visit) => {
                  const hasProc = (v.proceduresCount ?? 0) > 0;
                  const hasRx = (v.prescriptionsCount ?? 0) > 0;
                  const cardBorder = hasProc
                    ? "border-warning-border bg-warning-soft/25"
                    : hasRx
                    ? "border-success-border bg-success-soft/20"
                    : "border-border bg-surface";
                  return (
                    <button
                      key={v.id}
                      onClick={() => onOpenPatient(v.patientId, v.id)}
                      className={`w-full text-start p-3 border hover:border-primary transition cursor-pointer space-y-2 ${cardBorder}`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-foreground truncate">
                          {v.patientName}
                          {v.note ? ` — ${v.note}` : ""}
                        </span>
                        <span className="px-2 py-0.5 text-[10px] font-semibold bg-surface-subtle text-muted shrink-0">
                          {v.visitDate === todayStr ? v.createdAt.slice(11, 16) : v.visitDate}
                        </span>
                      </div>

                      <div className="flex items-center justify-between gap-2 text-[11px]">
                        <span className="inline-flex items-center gap-1.5 text-muted">
                          {hasProc ? (
                            <Stethoscope className="w-3.5 h-3.5 text-warning" />
                          ) : hasRx ? (
                            <Pill className="w-3.5 h-3.5 text-success" />
                          ) : (
                            <FileText className="w-3.5 h-3.5 text-primary" />
                          )}
                          {hasProc
                            ? "Acte médical"
                            : hasRx
                            ? "Ordonnance"
                            : "Consultation"}
                        </span>

                        <div className="flex items-center gap-1.5 shrink-0">
                          {hasRx && (
                            <span className="font-bold text-success">
                              +{v.prescriptionsCount} ord.
                            </span>
                          )}
                          {hasProc && (
                            <span className="px-1.5 py-0.5 text-[10px] font-bold bg-warning-soft text-warning border border-warning-border">
                              {v.proceduresCount} acte(s)
                            </span>
                          )}
                          {!hasProc && !hasRx && (
                            <span className="font-semibold text-primary">Visite</span>
                          )}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Card Footer Pagination */}
          <div className="pt-3 mt-4 border-t border-border flex items-center justify-between">
            <span className="text-[11px] font-medium text-muted">
              Page {safeFeedPage} de {feedTotalPages}
            </span>
            <div className="inline-flex items-center gap-1">
              <button
                type="button"
                disabled={safeFeedPage <= 1}
                onClick={() => setFeedPage((p) => Math.max(1, p - 1))}
                className="w-7 h-7 border border-border bg-surface flex items-center justify-center text-slate-600 hover:bg-surface-subtle disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                disabled={safeFeedPage >= feedTotalPages}
                onClick={() => setFeedPage((p) => Math.min(feedTotalPages, p + 1))}
                className="w-7 h-7 border border-border bg-surface flex items-center justify-center text-slate-600 hover:bg-surface-subtle disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom DentDz-style Visits Table with Pagination */}
      <DataTableShell
        title={t.recentVisits}
        items={stats?.recentVisits ?? []}
        showTopToolbar={false}
        defaultPageSize={5}
        exportFileName="tbib-recent-visits"
        exportColumns={[
          { header: "Patient", value: (v) => v.patientName ?? "" },
          { header: "Date", value: (v) => v.visitDate },
          { header: "Note", value: (v) => v.note },
        ]}
        sortOptions={[
          { value: "newest", label: "Plus récent", compare: (a, b) => b.visitDate.localeCompare(a.visitDate) },
          { value: "oldest", label: "Plus ancien", compare: (a, b) => a.visitDate.localeCompare(b.visitDate) },
        ]}
      >
        {(visibleVisits, startIdx) => (
          <table className="w-full text-start border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <th className="py-3 px-4 text-start">ID</th>
                <th className="py-3 px-4 text-start">Patient</th>
                <th className="py-3 px-4 text-start">{t.visitNote}</th>
                <th className="py-3 px-4 text-start">Date</th>
                <th className="py-3 px-4 text-start">{t.procedures}</th>
                <th className="py-3 px-4 text-end">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-xs">
              {!visibleVisits.length ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-400">
                    {t.noVisitsYet}
                  </td>
                </tr>
              ) : (
                visibleVisits.map((v, idx) => (
                  <tr
                    key={v.id}
                    onClick={() => onOpenPatient(v.patientId, v.id)}
                    className="hover:bg-slate-50/80 cursor-pointer transition"
                  >
                    <td className="py-3.5 px-4 font-semibold text-slate-600">
                      #VIS-{String(startIdx + idx + 1).padStart(3, "0")}
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-2.5">
                        <span
                          className={`w-7 h-7 rounded-full text-white text-[11px] font-bold flex items-center justify-center shrink-0 ${getAvatarColor(
                            v.patientName
                          )}`}
                        >
                          {getInitials(v.patientName)}
                        </span>
                        <span className="font-bold text-slate-900">{v.patientName}</span>
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-slate-600 max-w-xs truncate">
                      {v.note || "—"}
                    </td>
                    <td className="py-3.5 px-4 text-slate-600">
                      <span className="inline-flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5 text-slate-400" />
                        {v.visitDate}
                      </span>
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="px-2.5 py-1 text-[11px] font-semibold bg-primary-soft text-primary border border-primary-border">
                        {v.proceduresCount ?? 0} actes • {v.prescriptionsCount ?? 0} ord.
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-end">
                      <span className="inline-flex items-center justify-center w-7 h-7 border border-slate-200 text-slate-500 hover:bg-slate-100">
                        <MoreHorizontal className="w-4 h-4" />
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        )}
      </DataTableShell>
    </div>
  );
};
