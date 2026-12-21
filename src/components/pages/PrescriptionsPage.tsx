import React from "react";
import { Eye, Pill, Printer, Trash2 } from "lucide-react";
import { DataTableShell } from "../DataTableShell";
import type { Prescription } from "../../types";

interface PrescriptionsPageProps {
  prescriptions: Prescription[];
  t: Record<string, string>;
  onOpenVisit: (patientId: string, visitId: string) => void;
  onPrintRx: (rx: Prescription) => void;
  onDeleteRx: (rx: Prescription) => void;
}

export const PrescriptionsPage: React.FC<PrescriptionsPageProps> = ({
  prescriptions,
  t,
  onOpenVisit,
  onPrintRx,
  onDeleteRx,
}) => (
  <DataTableShell
    title={t.prescriptions}
    icon={<Pill className="w-4 h-4 text-primary" />}
    items={prescriptions}
    exportFileName="tbib-prescriptions"
    filterOptions={[
      { value: "all", label: "Toutes les ordonnances" },
      { value: "with_notes", label: "Avec recommandations" },
    ]}
    onFilter={(rx, f) => (f === "with_notes" ? rx.notes.trim() !== "" : true)}
    sortOptions={[
      { value: "newest", label: "Plus récent", compare: (a, b) => b.createdAt.localeCompare(a.createdAt) },
      { value: "oldest", label: "Plus ancien", compare: (a, b) => a.createdAt.localeCompare(b.createdAt) },
    ]}
    exportColumns={[
      { header: "Ordonnance", value: (rx) => rx.title },
      { header: "Patient", value: (rx) => rx.patientName ?? "" },
      { header: "Médicaments", value: (rx) => rx.medications.map((m) => m.name).join(" | ") },
      { header: "Date", value: (rx) => rx.createdAt.slice(0, 10) },
    ]}
  >
    {(visibleRxs) => (
      <table className="w-full text-start border-collapse">
        <thead>
          <tr className="border-b border-slate-200 bg-slate-50/70 text-[11px] font-bold uppercase tracking-wider text-slate-500">
            <th className="py-3 px-4 text-start">{t.prescriptions}</th>
            <th className="py-3 px-4 text-start">Patient</th>
            <th className="py-3 px-4 text-start">Médicaments</th>
            <th className="py-3 px-4 text-end">Actions</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-200 text-xs">
          {visibleRxs.map((rx) => (
            <tr key={rx.id} className="hover:bg-slate-50 transition">
              <td
                onClick={() => onOpenVisit(rx.patientId, rx.visitId)}
                className="py-3.5 px-4 font-bold text-slate-900 cursor-pointer"
              >
                {rx.title}
              </td>
              <td
                onClick={() => onOpenVisit(rx.patientId, rx.visitId)}
                className="py-3.5 px-4 text-primary font-semibold cursor-pointer"
              >
                {rx.patientName}
              </td>
              <td className="py-3.5 px-4 text-slate-600">
                {rx.medications.map((m) => m.name).join(" • ")}
              </td>
              <td className="py-3.5 px-4 text-end">
                <div className="inline-flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => onPrintRx(rx)}
                    title={t.printPreview}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:border-primary hover:text-primary cursor-pointer"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    {t.printPreview}
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenVisit(rx.patientId, rx.visitId)}
                    title="Ouvrir la visite"
                    className="p-1.5 border border-border bg-surface text-slate-600 hover:text-primary hover:border-primary transition cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteRx(rx)}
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
