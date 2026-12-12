import React, { useState } from "react";
import { X } from "lucide-react";
import type { CreatePatientInput, Patient } from "../types";
import {
  validateAge,
  validateAlgerianPhone,
  validateBirthDate,
  validateRequired,
} from "../utils/validation";

interface Props {
  initial?: Patient | null;
  t: Record<string, string>;
  onSave: (data: CreatePatientInput) => Promise<void>;
  onClose: () => void;
}

export const PatientModal: React.FC<Props> = ({ initial, t, onSave, onClose }) => {
  const currentYear = new Date().getFullYear();
  const initialAge =
    initial?.birthYear != null && !initial?.birthDate ? String(currentYear - initial.birthYear) : "";

  const [fullName, setFullName] = useState(initial?.fullName ?? "");
  const [ageMode, setAgeMode] = useState<"age" | "dob">(
    initial?.birthDate ? "dob" : "age"
  );
  const [age, setAge] = useState(initialAge);
  const [birthDate, setBirthDate] = useState(initial?.birthDate ?? "");
  const [gender, setGender] = useState<string>(initial?.gender ?? "");
  const [phone, setPhone] = useState(initial?.phone ?? "");
  const [address, setAddress] = useState(initial?.address ?? "");
  const [notes, setNotes] = useState(initial?.notes ?? "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const validateForm = (): boolean => {
    const errs: Record<string, string> = {};
    const nameErr = validateRequired(fullName, t.fullName, 2);
    if (nameErr) errs.fullName = nameErr;

    if (ageMode === "age") {
      const ageErr = validateAge(age);
      if (ageErr) errs.age = ageErr;
    } else {
      const dobErr = validateBirthDate(birthDate);
      if (dobErr) errs.birthDate = dobErr;
    }

    const phoneErr = validateAlgerianPhone(phone, false);
    if (phoneErr) errs.phone = phoneErr;

    setFieldErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) return;
    setSaving(true);
    setError("");
    try {
      await onSave({
        fullName: fullName.trim(),
        age: ageMode === "age" && age.trim() !== "" ? parseInt(age, 10) : null,
        birthDate: ageMode === "dob" && birthDate.trim() !== "" ? birthDate : null,
        gender,
        phone: phone.trim(),
        address: address.trim(),
        notes: notes.trim(),
      });
      onClose();
    } catch (err) {
      setError(String(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-3"
    >
      <div className="animate-modal-in bg-white rounded-none border border-slate-200 w-full max-w-md max-h-[90vh] flex flex-col overflow-hidden">
        <div className="flex items-center justify-between px-5 py-3 border-b border-slate-200 shrink-0">
          <h3 className="text-sm font-bold text-slate-900">
            {initial ? initial.fullName : t.addPatient}
          </h3>
          <button
            onClick={onClose}
            className="p-1 text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col min-h-0 flex-1">
          <div className="p-4 space-y-3 overflow-y-auto">
            {error && (
              <div className="p-2.5 bg-red-50 border border-red-200 text-xs text-red-700 font-medium">
                {error}
              </div>
            )}

            <div>
              <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                {t.fullName} *
              </label>
              <input
                type="text"
                autoFocus
                value={fullName}
                onChange={(e) => {
                  setFullName(e.target.value);
                  if (fieldErrors.fullName) setFieldErrors((p) => ({ ...p, fullName: "" }));
                }}
                placeholder="Ex: Amine Khelifi"
                className={`w-full px-3 py-1.5 border text-xs focus:outline-none ${
                  fieldErrors.fullName
                    ? "border-rose-500 bg-rose-50/40 focus:border-rose-600"
                    : "border-slate-200 focus:border-blue-500"
                }`}
              />
              {fieldErrors.fullName && (
                <p className="text-[11px] font-medium text-rose-600 mt-1">{fieldErrors.fullName}</p>
              )}
            </div>

            {/* Smart Age vs Exact Birthdate */}
            <div className="p-2.5 bg-slate-50 border border-slate-200 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold text-slate-700">
                  {ageMode === "age" ? t.age : t.birthDate}
                </span>
                <div className="inline-flex bg-slate-200/70 p-0.5 text-[11px]">
                  <button
                    type="button"
                    onClick={() => setAgeMode("age")}
                    className={`px-2 py-0.5 font-medium transition cursor-pointer ${
                      ageMode === "age" ? "bg-white text-blue-600" : "text-slate-600"
                    }`}
                  >
                    {t.age}
                  </button>
                  <button
                    type="button"
                    onClick={() => setAgeMode("dob")}
                    className={`px-2 py-0.5 font-medium transition cursor-pointer ${
                      ageMode === "dob" ? "bg-white text-blue-600" : "text-slate-600"
                    }`}
                  >
                    {t.birthDate}
                  </button>
                </div>
              </div>

              {ageMode === "age" ? (
                <div>
                  <div className="flex items-center gap-2.5">
                    <input
                      type="number"
                      min={0}
                      max={130}
                      value={age}
                      onChange={(e) => {
                        setAge(e.target.value);
                        if (fieldErrors.age) setFieldErrors((p) => ({ ...p, age: "" }));
                      }}
                      placeholder="Ex: 34"
                      className={`w-24 px-2.5 py-1.5 border bg-white text-xs focus:outline-none ${
                        fieldErrors.age ? "border-rose-500 bg-rose-50/40" : "border-slate-200 focus:border-blue-500"
                      }`}
                    />
                    <span className="text-[11px] text-slate-500">
                      {age && !Number.isNaN(parseInt(age, 10)) && !fieldErrors.age
                        ? `→ ${t.estimatedAge}: ~${currentYear - parseInt(age, 10)}`
                        : t.estimatedAge}
                    </span>
                  </div>
                  {fieldErrors.age && (
                    <p className="text-[11px] font-medium text-rose-600 mt-1">{fieldErrors.age}</p>
                  )}
                </div>
              ) : (
                <div>
                  <input
                    type="date"
                    value={birthDate}
                    onChange={(e) => {
                      setBirthDate(e.target.value);
                      if (fieldErrors.birthDate) setFieldErrors((p) => ({ ...p, birthDate: "" }));
                    }}
                    className={`w-full px-2.5 py-1.5 border bg-white text-xs focus:outline-none ${
                      fieldErrors.birthDate ? "border-rose-500 bg-rose-50/40" : "border-slate-200 focus:border-blue-500"
                    }`}
                  />
                  {fieldErrors.birthDate && (
                    <p className="text-[11px] font-medium text-rose-600 mt-1">{fieldErrors.birthDate}</p>
                  )}
                </div>
              )}
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                  {t.gender}
                </label>
                <select
                  value={gender}
                  onChange={(e) => setGender(e.target.value)}
                  className="w-full px-2.5 py-1.5 border border-slate-200 text-xs bg-white focus:outline-none focus:border-blue-500"
                >
                  <option value="">—</option>
                  <option value="M">{t.male}</option>
                  <option value="F">{t.female}</option>
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                  {t.phone}
                </label>
                <input
                  type="text"
                  value={phone}
                  onChange={(e) => {
                    setPhone(e.target.value);
                    if (fieldErrors.phone) setFieldErrors((p) => ({ ...p, phone: "" }));
                  }}
                  placeholder="0550 12 34 56"
                  className={`w-full px-2.5 py-1.5 border text-xs focus:outline-none ${
                    fieldErrors.phone
                      ? "border-rose-500 bg-rose-50/40 focus:border-rose-600"
                      : "border-slate-200 focus:border-blue-500"
                  }`}
                />
                {fieldErrors.phone && (
                  <p className="text-[11px] font-medium text-rose-600 mt-1">{fieldErrors.phone}</p>
                )}
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                {t.address}
              </label>
              <input
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                className="w-full px-3 py-1.5 border border-slate-200 text-xs focus:outline-none focus:border-blue-500"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                {t.notes}
              </label>
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full px-3 py-1.5 border border-slate-200 text-xs focus:outline-none focus:border-blue-500"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 px-4 py-3 border-t border-slate-200 bg-slate-50 shrink-0">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-200/70 transition cursor-pointer"
            >
              {t.cancel}
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-1.5 bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700 disabled:opacity-50 transition cursor-pointer"
            >
              {t.save}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
