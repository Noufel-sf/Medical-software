import React from "react";
import { Eye, Stethoscope, Trash2 } from "lucide-react";
import { DataTableShell } from "../DataTableShell";
import type { Procedure } from "../../types";

interface ProceduresPageProps {
  procedures: Procedure[];
  t: Record<string, string>;
  onOpenVisit: (patientId: string, visitId: string) => void;
  onDeleteProcedure: (proc: Procedure) => void;
}

export const ProceduresPage: React.FC<ProceduresPageProps> = ({
  procedures,
  t,
  onOpenVisit,
  onDeleteProcedure,
}) => (
  <DataTableShell
    title={t.procedures}
    icon={<Stethoscope className="w-4 h-4 text-primary" />}
    items={procedures}
    exportFileName="tbib-procedures"
    filterOptions={[
      { value: "all", label: "Tous les actes" },
      { value: "has_results", label: "Avec résultats" },
      { value: "pending_results", label: "Sans résultat" },
    ]}
    onFilter={(pr, f) =>
      f === "has_results" ? pr.results.length > 0 : pr.results.length === 0
    }
    sortOptions={[
      { value: "newest", label: "Plus récent", compare: (a, b) => b.createdAt.localeCompare(a.createdAt) },
      { value: "oldest", label: "Plus ancien", compare: (a, b) => a.createdAt.localeCompare(b.createdAt) },
    ]}
    exportColumns={[
      { header: "Acte", value: (pr) => pr.procedureTypeName },
      { header: "Patient", value: (pr) => pr.patientName ?? "" },
      { header: "Détails", value: (pr) => pr.details },
      { header: "Résultats", value: (pr) => pr.results.length },
    ]}
  >
    {(visibleProcs) => (
      <table className="w-full text-start border-collapse">
        <thead>
          <tr className="border-b border-slate-200 bg-slate-50/70 text-[11px] font-bold uppercase tracking-wider text-slate-500">
            <th className="py-3 px-4 text-start">{t.procedures}</th>
            <th className="py-3 px-4 text-start">Patient</th>
            <th className="py-3 px-4 text-start">Détails</th>
            <th className="py-3 px-4 text-start">{t.resultHistory}</th>
            <th className="py-3 px-4 text-end">Actions</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-200 text-xs">
          {visibleProcs.map((pr) => (
            <tr
              key={pr.id}
              onClick={() => onOpenVisit(pr.patientId, pr.visitId)}
              className="hover:bg-slate-50 cursor-pointer transition"
            >
              <td className="py-3.5 px-4 font-bold text-slate-900">
                {pr.procedureTypeName}
              </td>
              <td className="py-3.5 px-4 text-primary font-semibold">{pr.patientName}</td>
              <td className="py-3.5 px-4 text-slate-600">{pr.details || "—"}</td>
              <td className="py-3.5 px-4">
                <span className="px-2.5 py-1 text-[11px] font-semibold bg-amber-50 text-amber-800 border border-amber-200">
                  {pr.results.length} résultat(s)
                </span>
              </td>
              <td className="py-3.5 px-4 text-end" onClick={(e) => e.stopPropagation()}>
                <div className="inline-flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => onOpenVisit(pr.patientId, pr.visitId)}
                    title="Ouvrir la visite / résultats"
                    className="p-1.5 border border-border bg-surface text-slate-600 hover:text-primary hover:border-primary transition cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteProcedure(pr)}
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
