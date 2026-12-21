import React from "react";
import { CalendarDays, Eye, Trash2 } from "lucide-react";
import { DataTableShell } from "../DataTableShell";
import type { Visit } from "../../types";

interface VisitsPageProps {
  visits: Visit[];
  t: Record<string, string>;
  onOpenVisit: (patientId: string, visitId: string) => void;
  onDeleteVisit: (visit: Visit) => void;
}

export const VisitsPage: React.FC<VisitsPageProps> = ({
  visits,
  t,
  onOpenVisit,
  onDeleteVisit,
}) => (
  <DataTableShell
    title={t.visits}
    icon={<CalendarDays className="w-4 h-4 text-primary" />}
    items={visits}
    exportFileName="tbib-visits"
    filterOptions={[
      { value: "all", label: "Toutes les visites" },
      { value: "with_note", label: "Avec note clinique" },
      { value: "with_proc", label: "Avec actes" },
      { value: "with_rx", label: "Avec ordonnance" },
    ]}
    onFilter={(v, f) =>
      f === "with_note"
        ? v.note.trim() !== ""
        : f === "with_proc"
        ? (v.proceduresCount ?? 0) > 0
        : (v.prescriptionsCount ?? 0) > 0
    }
    sortOptions={[
      { value: "newest", label: "Plus récent", compare: (a, b) => b.visitDate.localeCompare(a.visitDate) },
      { value: "oldest", label: "Plus ancien", compare: (a, b) => a.visitDate.localeCompare(b.visitDate) },
    ]}
    exportColumns={[
      { header: "Patient", value: (v) => v.patientName ?? "" },
      { header: "Date", value: (v) => v.visitDate },
      { header: "Note", value: (v) => v.note },
      { header: "Actes", value: (v) => v.proceduresCount ?? 0 },
      { header: "Ordonnances", value: (v) => v.prescriptionsCount ?? 0 },
    ]}
  >
    {(visibleVisits) => (
      <table className="w-full text-start border-collapse">
        <thead>
          <tr className="border-b border-slate-200 bg-slate-50/70 text-[11px] font-bold uppercase tracking-wider text-slate-500">
            <th className="py-3 px-4 text-start">Patient</th>
            <th className="py-3 px-4 text-start">{t.visitNote}</th>
            <th className="py-3 px-4 text-start">{t.visitDate}</th>
            <th className="py-3 px-4 text-start">{t.procedures}</th>
            <th className="py-3 px-4 text-end">Actions</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-200 text-xs">
          {visibleVisits.map((v) => (
            <tr
              key={v.id}
              onClick={() => onOpenVisit(v.patientId, v.id)}
              className="hover:bg-slate-50 cursor-pointer transition"
            >
              <td className="py-3.5 px-4 font-bold text-slate-900">{v.patientName}</td>
              <td className="py-3.5 px-4 text-slate-600">{v.note || "—"}</td>
              <td className="py-3.5 px-4 text-slate-600">{v.visitDate}</td>
              <td className="py-3.5 px-4">
                <span className="px-2.5 py-1 text-[11px] font-semibold bg-primary-soft text-primary border border-primary-border">
                  {v.proceduresCount ?? 0} actes • {v.prescriptionsCount ?? 0} ord.
                </span>
              </td>
              <td className="py-3.5 px-4 text-end" onClick={(e) => e.stopPropagation()}>
                <div className="inline-flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => onOpenVisit(v.patientId, v.id)}
                    title="Ouvrir la visite"
                    className="p-1.5 border border-border bg-surface text-slate-600 hover:text-primary hover:border-primary transition cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteVisit(v)}
                    title="Supprimer"
                    className="p-1.5 border border-border bg-surface text-danger hover:bg-danger-soft hover:border-danger-border transition cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    )}
  </DataTableShell>
);
