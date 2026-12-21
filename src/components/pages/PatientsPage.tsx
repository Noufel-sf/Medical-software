import React from "react";
import { Edit3, Trash2, Users } from "lucide-react";
import { getAvatarColor, getInitials } from "../DashboardView";
import { DataTableShell } from "../DataTableShell";
import { computePatientAgeLabel } from "../PrescriptionPrintModal";
import type { Patient } from "../../types";

interface PatientsPageProps {
  patients: Patient[];
  t: Record<string, string>;
  onOpenPatient: (patientId: string) => void;
  onEditPatient: (patientId: string) => void;
  onDeletePatient: (patient: Patient) => void;
}

export const PatientsPage: React.FC<PatientsPageProps> = ({
  patients,
  t,
  onOpenPatient,
  onEditPatient,
  onDeletePatient,
}) => (
  <DataTableShell
    title={t.patients}
    icon={<Users className="w-4 h-4 text-primary" />}
    items={patients}
    exportFileName="tbib-patients"
    filterOptions={[
      { value: "all", label: "Tous les patients" },
      { value: "M", label: t.male },
      { value: "F", label: t.female },
      { value: "has_visits", label: "Avec visites" },
    ]}
    onFilter={(p, f) =>
      f === "has_visits" ? (p.visitCount ?? 0) > 0 : p.gender === f
    }
    sortOptions={[
      { value: "recent", label: "Plus récent", compare: (a, b) => b.updatedAt.localeCompare(a.updatedAt) },
      { value: "az", label: "Nom (A → Z)", compare: (a, b) => a.fullName.localeCompare(b.fullName) },
      { value: "visits", label: "Plus de visites", compare: (a, b) => (b.visitCount ?? 0) - (a.visitCount ?? 0) },
    ]}
    exportColumns={[
      { header: "Nom", value: (p) => p.fullName },
      { header: "Âge", value: (p) => computePatientAgeLabel(p, t.yearsOld) },
      { header: "Téléphone", value: (p) => p.phone },
      { header: "Visites", value: (p) => p.visitCount ?? 0 },
    ]}
  >
    {(visiblePatients) => (
      <table className="w-full text-start border-collapse">
        <thead>
          <tr className="border-b border-slate-200 bg-slate-50/70 text-[11px] font-bold uppercase tracking-wider text-slate-500">
            <th className="py-3 px-4 text-start">Patient</th>
            <th className="py-3 px-4 text-start">{t.age}</th>
            <th className="py-3 px-4 text-start">{t.phone}</th>
            <th className="py-3 px-4 text-start">{t.visits}</th>
            <th className="py-3 px-4 text-end">Actions</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-200 text-xs">
          {visiblePatients.map((p) => (
            <tr
              key={p.id}
              onClick={() => onOpenPatient(p.id)}
              className="hover:bg-slate-50 cursor-pointer transition"
            >
              <td className="py-3.5 px-4">
                <div className="flex items-center gap-2.5">
                  <span
                    className={`w-7 h-7 rounded-full text-white text-[11px] font-bold flex items-center justify-center shrink-0 ${getAvatarColor(
                      p.fullName
                    )}`}
                  >
                    {getInitials(p.fullName)}
                  </span>
                  <span className="font-bold text-slate-900">{p.fullName}</span>
                </div>
              </td>
              <td className="py-3.5 px-4 text-slate-600">
                {computePatientAgeLabel(p, t.yearsOld) || "—"}
              </td>
              <td className="py-3.5 px-4 text-slate-600">{p.phone || "—"}</td>
              <td className="py-3.5 px-4">
                <span className="px-2.5 py-1 text-[11px] font-semibold bg-primary-soft text-primary border border-primary-border">
                  {p.visitCount ?? 0} {t.visits}
                </span>
              </td>
              <td className="py-3.5 px-4 text-end" onClick={(e) => e.stopPropagation()}>
                <div className="inline-flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => onEditPatient(p.id)}
                    title="Modifier"
                    className="p-1.5 border border-border bg-surface text-slate-600 hover:text-primary hover:border-primary transition cursor-pointer"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeletePatient(p)}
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
