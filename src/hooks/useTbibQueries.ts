import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { tbibApi } from "../api/tbibApi";
import type {
  CreatePatientInput,
  DoctorProfile,
  MedicationItem,
  PaymentKind,
  UpdatePatientInput,
} from "../types";

export const tbibKeys = {
  profile: ["profile"] as const,
  dashboard: (months: number) => ["dashboard", months] as const,
  patients: (query?: string) => ["patients", query ?? ""] as const,
  patient: (id: string) => ["patient", id] as const,
  visits: (patientId?: string) => ["visits", patientId ?? "all"] as const,
  procedures: (patientId?: string) => ["procedures", patientId ?? "all"] as const,
  prescriptions: (patientId?: string) => ["prescriptions", patientId ?? "all"] as const,
  attachments: (patientId?: string) => ["attachments", patientId ?? "all"] as const,
  procedureTypes: ["procedureTypes"] as const,
  templates: ["templates"] as const,
  backups: ["backups"] as const,
  payments: ["payments"] as const,
};

export function useDoctorProfile() {
  return useQuery({
    queryKey: tbibKeys.profile,
    queryFn: () => tbibApi.getDoctorProfile(),
  });
}

export function useUpdateDoctorProfile() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (profile: DoctorProfile) => tbibApi.updateDoctorProfile(profile),
    onSuccess: (updated) => {
      qc.setQueryData(tbibKeys.profile, updated);
    },
  });
}

export function useDashboardStats(months: number) {
  return useQuery({
    queryKey: tbibKeys.dashboard(months),
    queryFn: () => tbibApi.getDashboardStats(months),
  });
}

export function usePatients(query?: string) {
  return useQuery({
    queryKey: tbibKeys.patients(query),
    queryFn: () => tbibApi.listPatients(query),
  });
}

export function usePatient(id: string) {
  return useQuery({
    queryKey: tbibKeys.patient(id),
    queryFn: () => tbibApi.getPatient(id),
    enabled: Boolean(id),
  });
}

export function useVisits(patientId?: string) {
  return useQuery({
    queryKey: tbibKeys.visits(patientId),
    queryFn: () => tbibApi.listVisits(patientId),
  });
}

export function useProcedures(patientId?: string) {
  return useQuery({
    queryKey: tbibKeys.procedures(patientId),
    queryFn: () => tbibApi.listProcedures(patientId),
  });
}

export function usePrescriptions(patientId?: string) {
  return useQuery({
    queryKey: tbibKeys.prescriptions(patientId),
    queryFn: () => tbibApi.listPrescriptions(patientId),
  });
}

export function useAttachments(patientId?: string) {
  return useQuery({
    queryKey: tbibKeys.attachments(patientId),
    queryFn: () => tbibApi.listAttachments(patientId),
  });
}

export function useProcedureTypes() {
  return useQuery({
    queryKey: tbibKeys.procedureTypes,
    queryFn: () => tbibApi.listProcedureTypes(),
  });
}

export function usePrescriptionTemplates() {
  return useQuery({
    queryKey: tbibKeys.templates,
    queryFn: () => tbibApi.listPrescriptionTemplates(),
  });
}

export function useBackups() {
  return useQuery({
    queryKey: tbibKeys.backups,
    queryFn: () => tbibApi.listBackups(),
  });
}

export function useInvalidateClinicalData() {
  const qc = useQueryClient();
  return () => {
    qc.invalidateQueries({ queryKey: ["dashboard"] });
    qc.invalidateQueries({ queryKey: ["patients"] });
    qc.invalidateQueries({ queryKey: ["patient"] });
    qc.invalidateQueries({ queryKey: ["visits"] });
    qc.invalidateQueries({ queryKey: ["procedures"] });
    qc.invalidateQueries({ queryKey: ["prescriptions"] });
    qc.invalidateQueries({ queryKey: ["attachments"] });
  };
}

export function useCreatePatient() {
  const invalidate = useInvalidateClinicalData();
  return useMutation({
    mutationFn: (input: CreatePatientInput) => tbibApi.createPatient(input),
    onSuccess: invalidate,
  });
}

export function useUpdatePatient() {
  const invalidate = useInvalidateClinicalData();
  return useMutation({
    mutationFn: (input: UpdatePatientInput) => tbibApi.updatePatient(input),
    onSuccess: invalidate,
  });
}

export function useDeletePatient() {
  const invalidate = useInvalidateClinicalData();
  return useMutation({
    mutationFn: (id: string) => tbibApi.deletePatient(id),
    onSuccess: invalidate,
  });
}

export function useCreateVisit() {
  const invalidate = useInvalidateClinicalData();
  return useMutation({
    mutationFn: ({
      patientId,
      visitDate,
      note,
    }: {
      patientId: string;
      visitDate?: string;
      note?: string;
    }) => tbibApi.createVisit(patientId, visitDate, note),
    onSuccess: invalidate,
  });
}

export function useUpdateVisit() {
  const invalidate = useInvalidateClinicalData();
  return useMutation({
    mutationFn: ({ id, visitDate, note }: { id: string; visitDate: string; note: string }) =>
      tbibApi.updateVisit(id, visitDate, note),
    onSuccess: invalidate,
  });
}

export function useDeleteVisit() {
  const invalidate = useInvalidateClinicalData();
  return useMutation({
    mutationFn: (id: string) => tbibApi.deleteVisit(id),
    onSuccess: invalidate,
  });
}

export function useCreateProcedure() {
  const invalidate = useInvalidateClinicalData();
  return useMutation({
    mutationFn: (input: {
      visitId: string;
      patientId: string;
      procedureTypeId?: string | null;
      procedureTypeName: string;
      details: string;
    }) => tbibApi.createProcedure(input),
    onSuccess: invalidate,
  });
}

export function useAddProcedureResult() {
  const invalidate = useInvalidateClinicalData();
  return useMutation({
    mutationFn: (input: {
      procedureId: string;
      resultText: string;
      attachmentId?: string | null;
    }) => tbibApi.addProcedureResult(input),
    onSuccess: invalidate,
  });
}

export function useCreatePrescription() {
  const invalidate = useInvalidateClinicalData();
  return useMutation({
    mutationFn: (input: {
      visitId: string;
      patientId: string;
      templateId?: string | null;
      title: string;
      medications: MedicationItem[];
      notes: string;
    }) => tbibApi.createPrescription(input),
    onSuccess: invalidate,
  });
}

export function useSaveAttachment() {
  const invalidate = useInvalidateClinicalData();
  return useMutation({
    mutationFn: (input: {
      patientId: string;
      visitId?: string | null;
      procedureId?: string | null;
      fileName: string;
      mimeType: string;
      dataBase64: string;
    }) => tbibApi.saveAttachmentBytes(input),
    onSuccess: invalidate,
  });
}

export function useDeleteProcedure() {
  const invalidate = useInvalidateClinicalData();
  return useMutation({
    mutationFn: (id: string) => tbibApi.deleteProcedure(id),
    onSuccess: invalidate,
  });
}

export function useDeletePrescription() {
  const invalidate = useInvalidateClinicalData();
  return useMutation({
    mutationFn: (id: string) => tbibApi.deletePrescription(id),
    onSuccess: invalidate,
  });
}

export function useDeleteAttachment() {
  const invalidate = useInvalidateClinicalData();
  return useMutation({
    mutationFn: (id: string) => tbibApi.deleteAttachment(id),
    onSuccess: invalidate,
  });
}

export function usePayments() {
  return useQuery({
    queryKey: tbibKeys.payments,
    queryFn: () => tbibApi.listPayments(),
  });
}

export function useCreatePayment() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: {
      patientId?: string | null;
      visitId?: string | null;
      title: string;
      amountDa: number;
      kind: PaymentKind;
      method: string;
      paymentDate?: string;
    }) => tbibApi.createPayment(input),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: tbibKeys.payments });
    },
  });
}

export function useDeletePayment() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => tbibApi.deletePayment(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: tbibKeys.payments });
    },
  });
}
