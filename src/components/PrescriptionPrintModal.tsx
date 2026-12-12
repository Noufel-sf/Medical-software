import React from "react";
import { Printer, X } from "lucide-react";
import type { DoctorProfile, Patient, Prescription } from "../types";

interface Props {
  prescription: Prescription;
  patient?: Patient | null;
  profile: DoctorProfile;
  t: Record<string, string>;
  onClose: () => void;
}

export function computePatientAgeLabel(patient?: Patient | null, yearsLabel = "ans"): string {
  if (!patient) return "";
  const nowYear = new Date().getFullYear();
  if (patient.birthDate) {
    const dob = new Date(patient.birthDate);
    if (!Number.isNaN(dob.getTime())) {
      let age = nowYear - dob.getFullYear();
      const m = new Date().getMonth() - dob.getMonth();
      if (m < 0 || (m === 0 && new Date().getDate() < dob.getDate())) age--;
      return `${age} ${yearsLabel}`;
    }
  }
  if (patient.birthYear) {
    const age = nowYear - patient.birthYear;
    return `${patient.isBirthYearEstimated ? "~" : ""}${age} ${yearsLabel}`;
  }
  return "";
}

export const PrescriptionPrintModal: React.FC<Props> = ({
  prescription,
  patient,
  profile,
  t,
  onClose,
}) => {
  const ageStr = computePatientAgeLabel(patient, t.yearsOld);
  const dateStr = prescription.createdAt.slice(0, 10);

  return (
    <div
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4 print:static print:bg-white print:p-0"
    >
      <div className="animate-modal-in bg-white rounded-none border border-slate-200 w-full max-w-3xl max-h-[92vh] flex flex-col overflow-hidden print:shadow-none print:border-none print:max-h-none print:rounded-none">
        {/* Toolbar (hidden on print) */}
        <div className="no-print flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-slate-50/80">
          <div>
            <h3 className="text-base font-bold text-slate-900">{t.printPreview}</h3>
            <p className="text-xs text-slate-500">{prescription.title}</p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-none bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700 transition cursor-pointer "
            >
              <Printer className="w-4 h-4" />
              {t.printNow}
            </button>
            <button
              onClick={onClose}
              className="p-2 rounded-none text-slate-500 hover:bg-slate-200/70 hover:text-slate-800 transition cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Printable Sheet */}
        <div className="overflow-y-auto p-8 sm:p-10 print:p-6 print-sheet">
          <div className="border border-slate-200 rounded-none p-8 print:border-none print:p-0 min-h-[680px] flex flex-col justify-between bg-white">
            <div>
              {/* Clinic / Doctor Header */}
              <div className="flex items-start justify-between gap-6 pb-6 border-b-2 border-blue-600">
                <div className="flex items-center gap-4">
                  {profile.logoBase64 ? (
                    <img
                      src={profile.logoBase64}
                      alt="Logo"
                      className="w-16 h-16 object-contain rounded-none border border-slate-100"
                    />
                  ) : (
                    <div className="w-14 h-14 rounded-none bg-blue-50 border border-blue-100 flex items-center justify-center text-blue-600 font-extrabold text-xl">
                      Rx
                    </div>
                  )}
                  <div>
                    <h1 className="text-xl font-extrabold text-slate-900">{profile.doctorName}</h1>
                    <p className="text-sm font-semibold text-blue-600">{profile.specialty}</p>
                    {profile.clinicName && (
                      <p className="text-xs text-slate-600 mt-0.5">{profile.clinicName}</p>
                    )}
                  </div>
                </div>
                <div className="text-end text-xs text-slate-600 space-y-0.5">
                  {profile.address && <p>{profile.address}</p>}
                  {profile.phone && <p className="font-semibold text-slate-800">{profile.phone}</p>}
                  {profile.headerNote && <p className="text-slate-500">{profile.headerNote}</p>}
                </div>
              </div>

              {/* Patient & Date Info */}
              <div className="mt-6 flex flex-wrap items-center justify-between gap-4 bg-slate-50 rounded-none px-5 py-3.5 border border-slate-200/80">
                <div className="flex items-center gap-6">
                  <div>
                    <span className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold block">
                      Patient
                    </span>
                    <span className="text-sm font-bold text-slate-900">
                      {patient?.fullName || prescription.patientName || "—"}
                    </span>
                  </div>
                  {ageStr && (
                    <div>
                      <span className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold block">
                        {t.age}
                      </span>
                      <span className="text-sm font-semibold text-slate-700">{ageStr}</span>
                    </div>
                  )}
                </div>
                <div className="text-end">
                  <span className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold block">
                    Date
                  </span>
                  <span className="text-sm font-semibold text-slate-800">{dateStr}</span>
                </div>
              </div>

              {/* Title */}
              <div className="mt-8 mb-5 text-center">
                <h2 className="text-lg font-extrabold tracking-wide uppercase text-slate-900 underline decoration-blue-500/60 underline-offset-8">
                  Ordonnance Médicale
                </h2>
              </div>

              {/* Medications */}
              <div className="space-y-4 mt-6">
                {prescription.medications.map((med, idx) => (
                  <div
                    key={idx}
                    className="flex items-start justify-between gap-4 pb-3 border-b border-dashed border-slate-200"
                  >
                    <div>
                      <p className="text-sm font-bold text-slate-900">
                        {idx + 1}. {med.name}{" "}
                        {med.dosage && (
                          <span className="font-semibold text-blue-700">— {med.dosage}</span>
                        )}
                      </p>
                      {med.instructions && (
                        <p className="text-xs text-slate-600 mt-1 ps-4">{med.instructions}</p>
                      )}
                    </div>
                    <div className="text-end shrink-0 text-xs font-semibold text-slate-700">
                      {med.frequency && <p>{med.frequency}</p>}
                      {med.duration && <p className="text-slate-500">{med.duration}</p>}
                    </div>
                  </div>
                ))}
              </div>

              {/* Notes */}
              {prescription.notes && (
                <div className="mt-6 p-4 rounded-none bg-amber-50/60 border border-amber-200/70 text-xs text-slate-700">
                  <span className="font-bold text-slate-900">Recommandations : </span>
                  {prescription.notes}
                </div>
              )}
            </div>

            {/* Signature Footer */}
            <div className="mt-14 pt-6 border-t border-slate-200 flex items-end justify-between text-xs text-slate-400">
              <span>Document généré localement par Tbib</span>
              <div className="text-center">
                <div className="w-44 h-12 border-b border-slate-300 mb-1" />
                <span className="text-slate-600 font-semibold">Signature & Cachet</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
