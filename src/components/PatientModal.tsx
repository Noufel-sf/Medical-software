import React, { useState } from "react";
import { X } from "lucide-react";
import type { CreatePatientInput, Patient } from "../types";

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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim()) {
      setError("Le nom complet est requis.");
      return;
    }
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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-lg overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
          <h3 className="text-base font-bold text-slate-900">
            {initial ? initial.fullName : t.addPatient}
          </h3>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 font-medium">
              {error}
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              {t.fullName} *
            </label>
            <input
              type="text"
              autoFocus
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Ex: Amine Khelifi"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
            />
          </div>

          {/* Smart Age vs Exact Birthdate */}
          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-700">
                {ageMode === "age" ? t.age : t.birthDate}
              </span>
              <div className="inline-flex rounded-lg bg-slate-200/70 p-0.5 text-xs">
                <button
                  type="button"
                  onClick={() => setAgeMode("age")}
                  className={`px-2.5 py-1 rounded-md font-medium transition cursor-pointer ${
                    ageMode === "age" ? "bg-white text-blue-600 shadow-xs" : "text-slate-600"
                  }`}
                >
                  {t.age}
                </button>
                <button
                  type="button"
                  onClick={() => setAgeMode("dob")}
                  className={`px-2.5 py-1 rounded-md font-medium transition cursor-pointer ${
                    ageMode === "dob" ? "bg-white text-blue-600 shadow-xs" : "text-slate-600"
                  }`}
                >
                  {t.birthDate}
                </button>
              </div>
            </div>

            {ageMode === "age" ? (
              <div className="flex items-center gap-3">
                <input
                  type="number"
                  min={0}
                  max={130}
                  value={age}
                  onChange={(e) => setAge(e.target.value)}
                  placeholder="Ex: 34"
                  className="w-28 px-3 py-2 rounded-xl border border-slate-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                />
                <span className="text-xs text-slate-500">
                  {age && !Number.isNaN(parseInt(age, 10))
                    ? `→ ${t.estimatedAge}: ~${currentYear - parseInt(age, 10)}`
                    : t.estimatedAge}
                </span>
              </div>
            ) : (
              <input
                type="date"
                value={birthDate}
                onChange={(e) => setBirthDate(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
              />
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                {t.gender}
              </label>
              <select
                value={gender}
                onChange={(e) => setGender(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
              >
                <option value="">—</option>
                <option value="M">{t.male}</option>
                <option value="F">{t.female}</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                {t.phone}
              </label>
              <input
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="0550 00 00 00"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              {t.address}
            </label>
            <input
              type="text"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              {t.notes}
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-sm font-semibold text-slate-600 hover:bg-slate-100 transition cursor-pointer"
            >
              {t.cancel}
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 rounded-xl bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700 disabled:opacity-50 transition cursor-pointer shadow-xs"
            >
              {t.save}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
