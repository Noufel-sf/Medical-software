import React, { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { CloudUpload, HardDriveDownload, Lock, RotateCcw, ShieldCheck } from "lucide-react";
import { tbibApi } from "../api/tbibApi";
import { tbibKeys, useBackups, useUpdateDoctorProfile } from "../hooks/useTbibQueries";
import { useAppStore } from "../store/useAppStore";
import type { DoctorProfile } from "../types";

interface Props {
  profile: DoctorProfile;
  t: Record<string, string>;
}

export const BackupSettingsView: React.FC<Props> = ({ profile, t }) => {
  const qc = useQueryClient();
  const notify = useAppStore((s) => s.notify);
  const { data: backups = [] } = useBackups();
  const updateProfile = useUpdateDoctorProfile();

  const [autoEnabled, setAutoEnabled] = useState(profile.autoBackupEnabled);
  const [backupPath, setBackupPath] = useState(profile.autoBackupPath);
  const [keepCount, setKeepCount] = useState(profile.autoBackupKeepCount);
  const [passphrase, setPassphrase] = useState("");
  const [restorePath, setRestorePath] = useState("");
  const [restorePass, setRestorePass] = useState("");
  const [statusMsg, setStatusMsg] = useState("");
  const [passError, setPassError] = useState("");
  const [restoreError, setRestoreError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setAutoEnabled(profile.autoBackupEnabled);
    setBackupPath(profile.autoBackupPath);
    setKeepCount(profile.autoBackupKeepCount);
  }, [profile]);

  const handleSaveBackupConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setStatusMsg("");
    try {
      await updateProfile.mutateAsync({
        ...profile,
        autoBackupEnabled: autoEnabled,
        autoBackupPath: backupPath.trim(),
        autoBackupKeepCount: Math.max(1, keepCount),
      });
      setStatusMsg("Paramètres de sauvegarde locale enregistrés.");
      notify("success", "Configuration de sauvegarde enregistrée.");
    } catch (err) {
      setStatusMsg(String(err));
      notify("error", String(err));
    } finally {
      setBusy(false);
    }
  };

  const handleLocalBackup = async () => {
    setBusy(true);
    setStatusMsg("");
    try {
      const rec = await tbibApi.createLocalBackup(profile.autoBackupPath);
      setStatusMsg(`Sauvegarde locale créée : ${rec.filePath}`);
      qc.invalidateQueries({ queryKey: tbibKeys.backups });
      notify("success", "Sauvegarde locale créée.");
    } catch (e) {
      setStatusMsg(String(e));
      notify("error", String(e));
    } finally {
      setBusy(false);
    }
  };

  const handleEncryptedBackup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (passphrase.trim().length < 6) {
      setPassError("La phrase secrète doit contenir au moins 6 caractères.");
      return;
    }
    setPassError("");
    setBusy(true);
    setStatusMsg("");
    try {
      const rec = await tbibApi.createEncryptedCloudBackup(passphrase, profile.autoBackupPath);
      setStatusMsg(`Archive chiffrée AES-256-GCM prête : ${rec.filePath}`);
      setPassphrase("");
      qc.invalidateQueries({ queryKey: tbibKeys.backups });
      notify("success", "Archive chiffrée AES-256-GCM prête.");
    } catch (err) {
      setStatusMsg(String(err));
      notify("error", String(err));
    } finally {
      setBusy(false);
    }
  };

  const handleRestore = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!restorePath.trim()) {
      setRestoreError("Veuillez saisir le chemin du fichier .zip ou .tbib.enc.");
      return;
    }
    setRestoreError("");
    setBusy(true);
    setStatusMsg("");
    try {
      await tbibApi.restoreFromBackup(restorePath.trim(), restorePass || undefined);
      setStatusMsg("Restauration effectuée avec succès. Rechargez la vue si nécessaire.");
    } catch (err) {
      setStatusMsg(String(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      {statusMsg && (
        <div className="p-4 rounded-none bg-primary-soft border border-primary-border text-xs font-semibold text-primary">
          {statusMsg}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Plan 1: Local Backup */}
        <div className="bg-white rounded-none border border-slate-200/90 p-6  space-y-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-none bg-primary-soft text-primary flex items-center justify-center">
              <HardDriveDownload className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">{t.offlineReady}</h3>
              <p className="text-xs text-slate-500">
                Snapshot SQLite à chaud (`VACUUM INTO`) + pièces jointes (.zip)
              </p>
            </div>
          </div>

          <form onSubmit={handleSaveBackupConfig} className="space-y-3 bg-slate-50 rounded-none p-3.5 border border-slate-200/70">
            <label className="flex items-center gap-2 text-xs font-semibold text-slate-800 cursor-pointer">
              <input
                type="checkbox"
                checked={autoEnabled}
                onChange={(e) => setAutoEnabled(e.target.checked)}
                className="rounded border-slate-300 text-primary"
              />
              Activer la sauvegarde automatique locale
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
              <input
                type="text"
                value={backupPath}
                onChange={(e) => setBackupPath(e.target.value)}
                placeholder="Dossier de sauvegarde"
                className="sm:col-span-3 px-3 py-1.5 rounded-none border border-slate-200 bg-white text-xs"
              />
              <input
                type="number"
                min={1}
                max={50}
                value={keepCount}
                onChange={(e) => setKeepCount(parseInt(e.target.value, 10) || 7)}
                title="Nombre de copies à conserver"
                className="px-3 py-1.5 rounded-none border border-slate-200 bg-white text-xs"
              />
            </div>
            <button
              type="submit"
              disabled={busy}
              className="px-3 py-1.5 rounded-none border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
            >
              Enregistrer la configuration
            </button>
          </form>

          <button
            onClick={handleLocalBackup}
            disabled={busy}
            className="w-full py-2.5 rounded-none bg-primary text-white text-sm font-semibold hover:bg-primary-hover disabled:opacity-50 transition cursor-pointer"
          >
            {t.localBackupNow}
          </button>
        </div>

        {/* Plan 2: Encrypted Backup Now */}
        <form
          onSubmit={handleEncryptedBackup}
          className="bg-white rounded-none border border-slate-200/90 p-6  space-y-4"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-none bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <CloudUpload className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">{t.cloudBackupReady}</h3>
              <p className="text-xs text-slate-500">
                Chiffrement local Argon2id + AES-256-GCM avant envoi (ANPDP)
              </p>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Phrase secrète de chiffrement (min. 6 caractères)
            </label>
            <input
              type="password"
              value={passphrase}
              onChange={(e) => {
                setPassphrase(e.target.value);
                if (passError) setPassError("");
              }}
              placeholder="••••••••"
              className={`w-full px-3.5 py-2.5 rounded-none border text-sm ${
                passError ? "border-rose-500 bg-rose-50/40" : "border-slate-200"
              }`}
            />
            {passError && <p className="text-[11px] font-medium text-rose-600 mt-1">{passError}</p>}
          </div>

          <button
            type="submit"
            disabled={busy}
            className="w-full py-2.5 rounded-none bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700 disabled:opacity-50 transition cursor-pointer inline-flex items-center justify-center gap-2"
          >
            <Lock className="w-4 h-4" />
            {t.backupNow}
          </button>
        </form>
      </div>

      {/* Restore */}
      <form
        onSubmit={handleRestore}
        className="bg-white rounded-none border border-slate-200/90 p-6  space-y-4"
      >
        <div className="flex items-center gap-2">
          <RotateCcw className="w-4 h-4 text-slate-700" />
          <h3 className="text-sm font-bold text-slate-900">{t.restoreBackup}</h3>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div className="md:col-span-2">
            <input
              type="text"
              value={restorePath}
              onChange={(e) => {
                setRestorePath(e.target.value);
                if (restoreError) setRestoreError("");
              }}
              placeholder="Chemin du fichier .zip ou .tbib.enc"
              className={`w-full px-3.5 py-2 rounded-none border text-sm ${
                restoreError ? "border-rose-500 bg-rose-50/40" : "border-slate-200"
              }`}
            />
            {restoreError && (
              <p className="text-[11px] font-medium text-rose-600 mt-1">{restoreError}</p>
            )}
          </div>
          <input
            type="password"
            value={restorePass}
            onChange={(e) => setRestorePass(e.target.value)}
            placeholder="Phrase secrète (si .tbib.enc)"
            className="px-3.5 py-2 rounded-none border border-slate-200 text-sm h-fit"
          />
        </div>
        <button
          type="submit"
          disabled={busy}
          className="px-5 py-2 rounded-none border border-slate-300 text-xs font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-50 cursor-pointer"
        >
          {t.restoreBackup}
        </button>
      </form>

      {/* History */}
      <div className="bg-white rounded-none border border-slate-200/90 p-6  space-y-3">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-primary" />
          <h3 className="text-sm font-bold text-slate-900">Historique des sauvegardes</h3>
        </div>
        {backups.length === 0 ? (
          <p className="text-xs text-slate-400">Aucune sauvegarde enregistrée.</p>
        ) : (
          <div className="divide-y divide-slate-100">
            {backups.map((b) => (
              <div key={b.id} className="py-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                <div>
                  <span className="font-bold text-slate-800">
                    {b.isEncrypted ? "🔒 Chiffrée (Plan 2)" : "💾 Locale (Plan 1)"}
                  </span>
                  <p className="text-slate-500 truncate max-w-xl">{b.filePath}</p>
                </div>
                <div className="text-end text-slate-500">
                  <p>{(b.sizeBytes / 1024).toFixed(1)} KB</p>
                  <p>{b.createdAt.slice(0, 16).replace("T", " ")}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
