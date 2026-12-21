import React from "react";
import { Calendar, CalendarDays, Trash2 } from "lucide-react";
import { DataTableShell } from "../DataTableShell";
import type { Visit } from "../../types";

interface PatientVisitsTableProps {
  visits: Visit[];
  patientName?: string;
  isNew: boolean;
  t: Record<string, string>;
  onSelectVisit: (visitId: string) => void;
  onDeleteVisit: (visit: Visit) => void;
}

export const PatientVisitsTable: React.FC<PatientVisitsTableProps> = ({
  visits,
  patientName,
  isNew,
  t,
  onSelectVisit,
  onDeleteVisit,
}) => (
  <DataTableShell
    title={t.visits}
    icon={<CalendarDays className="w-4 h-4 text-primary" />}
    items={visits}
    defaultPageSize={5}
    exportFileName={`tbib-visits-${patientName ?? "patient"}`}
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
      {
        value: "newest",
        label: "Plus récent",
        compare: (a, b) => b.visitDate.localeCompare(a.visitDate),
      },
      {
        value: "oldest",
        label: "Plus ancien",
        compare: (a, b) => a.visitDate.localeCompare(b.visitDate),
      },
    ]}
    exportColumns={[
      { header: "Date", value: (v) => v.visitDate },
      { header: "Note", value: (v) => v.note },
      { header: "Actes", value: (v) => v.proceduresCount ?? 0 },
      { header: "Ordonnances", value: (v) => v.prescriptionsCount ?? 0 },
    ]}
  >
    {(visibleVisits) => (
      <table className="w-full text-start border-collapse">
        <thead>
          <tr className="border-b border-border bg-slate-50/70 text-[11px] font-bold uppercase tracking-wider text-slate-500">
            <th className="py-3 px-4 text-start">{t.visitDate}</th>
            <th className="py-3 px-4 text-start">{t.visitNote}</th>
            <th className="py-3 px-4 text-start">{t.procedures}</th>
            <th className="py-3 px-4 text-end">Actions</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border text-xs">
          {!visibleVisits.length ? (
            <tr>
              <td colSpan={4} className="py-8 text-center text-muted">
                {isNew
                  ? "Enregistrez le patient ci-dessus pour ajouter sa première visite."
                  : t.noVisitsYet}
              </td>
            </tr>
          ) : (
            visibleVisits.map((v) => (
              <tr
                key={v.id}
                onClick={() => onSelectVisit(v.id)}
                className="hover:bg-slate-50 cursor-pointer transition"
              >
                <td className="py-3.5 px-4 font-bold text-foreground">
                  <span className="inline-flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-primary" />
                    {v.visitDate}
                  </span>
                </td>
                <td className="py-3.5 px-4 text-slate-600 max-w-md truncate">
                  {v.note || "—"}
                </td>
                <td className="py-3.5 px-4">
                  <span className="px-2.5 py-1 text-[11px] font-semibold bg-primary-soft text-primary border border-primary-border">
                    {v.proceduresCount ?? 0} actes • {v.prescriptionsCount ?? 0} ord.
                  </span>
                </td>
                <td className="py-3.5 px-4 text-end" onClick={(e) => e.stopPropagation()}>
                  <button
                    type="button"
                    onClick={() => onDeleteVisit(v)}
                    title="Supprimer cette visite"
                    className="p-1.5 border border-border bg-surface text-danger hover:bg-danger-soft hover:border-danger-border cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    )}
  </DataTableShell>
);
