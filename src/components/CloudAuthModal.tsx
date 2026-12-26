import React, { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Cloud, CloudOff, LogOut, X } from "lucide-react";
import { cloudApi, getCloudBaseUrl, setCloudBaseUrl } from "../api/cloudApi";
import { useAppStore } from "../store/useAppStore";

export const CloudAuthModal: React.FC = () => {
  const qc = useQueryClient();
  const open = useAppStore((s) => s.cloudAuthOpen);
  const setOpen = useAppStore((s) => s.setCloudAuthOpen);
  const dataMode = useAppStore((s) => s.dataMode);
  const setDataMode = useAppStore((s) => s.setDataMode);
  const cloudDoctor = useAppStore((s) => s.cloudDoctor);
  const setCloudDoctor = useAppStore((s) => s.setCloudDoctor);
  const notify = useAppStore((s) => s.notify);

  const [mode, setMode] = useState<"login" | "signup">("login");
  const [baseUrl, setBaseUrl] = useState(getCloudBaseUrl());
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [specialty, setSpecialty] = useState("");
  const [phone, setPhone] = useState("");
  const [clinicAddress, setClinicAddress] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      setCloudBaseUrl(baseUrl);
      const res =
        mode === "login"
          ? await cloudApi.login({ email: email.trim(), password })
          : await cloudApi.signup({
              fullName: fullName.trim(),
              email: email.trim(),
              password,
              specialty: specialty.trim() || undefined,
              phone: phone.trim() || undefined,
              clinicAddress: clinicAddress.trim() || undefined,
            });
      setCloudDoctor({
        id: res.doctor.id,
        email: res.doctor.email,
        fullName: res.doctor.fullName,
        specialty: res.doctor.specialty,
      });
      setDataMode("cloud");
      await qc.invalidateQueries();
      notify("success", `Connecté au cloud (${res.doctor.fullName})`);
      setOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erreur de connexion");
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    setLoading(true);
    try {
      await cloudApi.logout();
    } catch {
      // ignore network error on logout
    } finally {
      setCloudDoctor(null);
      setDataMode("local");
      await qc.invalidateQueries();
      setLoading(false);
      notify("info", "Déconnecté — retour au mode local hors-ligne.");
      setOpen(false);
    }
  };

  const handleSwitchLocal = async () => {
    setDataMode("local");
    await qc.invalidateQueries();
    notify("info", "Mode local hors-ligne activé.");
    setOpen(false);
  };

  const handleSwitchCloud = async () => {
    setDataMode("cloud");
    await qc.invalidateQueries();
    notify("info", "Mode Cloud activé.");
    setOpen(false);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4">
      <div className="w-full max-w-md border border-[var(--color-border)] bg-[var(--color-surface)] shadow-xl rounded-none">
        <div className="flex items-center justify-between border-b border-[var(--color-border)] px-5 py-3.5">
          <div className="flex items-center gap-2">
            <Cloud className="h-4 w-4 text-[var(--color-primary)]" />
            <h2 className="text-sm font-semibold text-slate-900">
              Hakim Cloud Backend
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="p-1 text-slate-500 hover:bg-slate-100 hover:text-slate-900 rounded-none"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          {cloudDoctor ? (
            <div className="space-y-4">
              <div className="border border-[var(--color-border)] bg-slate-50 p-3.5 text-sm">
                <div className="font-semibold text-slate-900">{cloudDoctor.fullName}</div>
                <div className="text-xs text-slate-600">{cloudDoctor.email}</div>
                {cloudDoctor.specialty && (
                  <div className="mt-1 text-xs text-slate-500">{cloudDoctor.specialty}</div>
                )}
                <div className="mt-2 inline-block border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700">
                  Mode actuel : {dataMode === "cloud" ? "Cloud API" : "Local Hors-ligne"}
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                {dataMode === "local" ? (
                  <button
                    type="button"
                    onClick={handleSwitchCloud}
                    className="flex-1 bg-[var(--color-primary)] px-3 py-2 text-xs font-medium text-white hover:bg-[var(--color-primary-hover)] rounded-none"
                  >
                    Utiliser le Cloud
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleSwitchLocal}
                    className="flex-1 border border-[var(--color-border)] bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 rounded-none flex items-center justify-center gap-1.5"
                  >
                    <CloudOff className="h-3.5 w-3.5" />
                    Passer en mode Local
                  </button>
                )}
                <button
                  type="button"
                  disabled={loading}
                  onClick={handleLogout}
                  className="border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700 hover:bg-red-100 rounded-none flex items-center gap-1.5"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Déconnexion
                </button>
              </div>
            </div>
          ) : (
            <>
              <div className="flex border border-[var(--color-border)]">
                <button
                  type="button"
                  onClick={() => setMode("login")}
                  className={`flex-1 py-2 text-xs font-medium ${
                    mode === "login"
                      ? "bg-[var(--color-primary)] text-white"
                      : "bg-white text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  Connexion
                </button>
                <button
                  type="button"
                  onClick={() => setMode("signup")}
                  className={`flex-1 py-2 text-xs font-medium ${
                    mode === "signup"
                      ? "bg-[var(--color-primary)] text-white"
                      : "bg-white text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  Créer un compte
                </button>
              </div>

              <form onSubmit={handleSubmit} className="space-y-3">
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    URL du serveur Cloud
                  </label>
                  <input
                    type="url"
                    required
                    value={baseUrl}
                    onChange={(e) => setBaseUrl(e.target.value)}
                    className="w-full border border-[var(--color-border)] px-3 py-1.5 text-xs focus:border-[var(--color-primary)] focus:outline-none rounded-none"
                  />
                </div>

                {mode === "signup" && (
                  <>
                    <div>
                      <label className="block text-[11px] font-medium text-slate-600 mb-1">
                        Nom complet *
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="Dr. Ahmed Benali"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        className="w-full border border-[var(--color-border)] px-3 py-1.5 text-xs focus:border-[var(--color-primary)] focus:outline-none rounded-none"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-[11px] font-medium text-slate-600 mb-1">
                          Spécialité
                        </label>
                        <input
                          type="text"
                          placeholder="Gastro-entérologie"
                          value={specialty}
                          onChange={(e) => setSpecialty(e.target.value)}
                          className="w-full border border-[var(--color-border)] px-3 py-1.5 text-xs focus:border-[var(--color-primary)] focus:outline-none rounded-none"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-medium text-slate-600 mb-1">
                          Téléphone
                        </label>
                        <input
                          type="text"
                          placeholder="0550123456"
                          value={phone}
                          onChange={(e) => setPhone(e.target.value)}
                          className="w-full border border-[var(--color-border)] px-3 py-1.5 text-xs focus:border-[var(--color-primary)] focus:outline-none rounded-none"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-[11px] font-medium text-slate-600 mb-1">
                        Adresse du cabinet
                      </label>
                      <input
                        type="text"
                        placeholder="Rue Didouche Mourad, Alger"
                        value={clinicAddress}
                        onChange={(e) => setClinicAddress(e.target.value)}
                        className="w-full border border-[var(--color-border)] px-3 py-1.5 text-xs focus:border-[var(--color-primary)] focus:outline-none rounded-none"
                      />
                    </div>
                  </>
                )}

                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Email *
                  </label>
                  <input
                    type="email"
                    required
                    placeholder="doctor@clinic.dz"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full border border-[var(--color-border)] px-3 py-1.5 text-xs focus:border-[var(--color-primary)] focus:outline-none rounded-none"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Mot de passe *
                  </label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full border border-[var(--color-border)] px-3 py-1.5 text-xs focus:border-[var(--color-primary)] focus:outline-none rounded-none"
                  />
                </div>

                {error && (
                  <div className="border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                    {error}
                  </div>
                )}

                <div className="flex gap-2 pt-1">
                  <button
                    type="submit"
                    disabled={loading}
                    className="flex-1 bg-[var(--color-primary)] px-3 py-2 text-xs font-medium text-white hover:bg-[var(--color-primary-hover)] disabled:opacity-60 rounded-none"
                  >
                    {loading
                      ? "Connexion..."
                      : mode === "login"
                      ? "Se connecter"
                      : "Créer le compte"}
                  </button>
                  {dataMode === "cloud" && (
                    <button
                      type="button"
                      onClick={handleSwitchLocal}
                      className="border border-[var(--color-border)] px-3 py-2 text-xs text-slate-700 hover:bg-slate-50 rounded-none"
                    >
                      Mode Local
                    </button>
                  )}
                </div>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
