import React from "react";
import { Paperclip } from "lucide-react";

export interface ResultFileDraft {
  fileName: string;
  mimeType: string;
  dataBase64: string;
}

interface AddProcedureResultModalProps {
  open: boolean;
  resultText: string;
  resultError: string;
  resultFile: ResultFileDraft | null;
  t: Record<string, string>;
  onChangeText: (text: string) => void;
  onChangeFile: (file: ResultFileDraft | null) => void;
  onSubmit: (e: React.FormEvent) => void;
  onClose: () => void;
}

export const AddProcedureResultModal: React.FC<AddProcedureResultModalProps> = ({
  open,
  resultText,
  resultError,
  resultFile,
  t,
  onChangeText,
  onChangeFile,
  onSubmit,
  onClose,
}) => {
  if (!open) return null;

  return (
    <div
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4"
    >
      <form
        onSubmit={onSubmit}
        className="animate-modal-in bg-surface border border-border p-6 w-full max-w-md space-y-4"
      >
        <h4 className="text-base font-bold text-foreground">{t.addResult}</h4>
        <div>
          <textarea
            rows={4}
            autoFocus
            value={resultText}
            onChange={(e) => onChangeText(e.target.value)}
            placeholder="Saisir le résultat (conservé dans l'historique sans écraser les précédents)..."
            className={`w-full px-3.5 py-2.5 border text-sm ${
              resultError ? "border-rose-500 bg-rose-50/40" : "border-border"
            }`}
          />
          {resultError && (
            <p className="text-[11px] font-medium text-rose-600 mt-1">{resultError}</p>
          )}
        </div>
        <div className="flex items-center justify-between gap-2">
          <label className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-surface-subtle text-slate-700 border border-border text-xs font-semibold hover:bg-slate-200/70 cursor-pointer">
            <Paperclip className="w-3.5 h-3.5" />
            {resultFile ? resultFile.fileName : "Joindre PDF / Image (optionnel)"}
            <input
              type="file"
              accept=".pdf,image/png,image/jpeg,image/webp"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                const reader = new FileReader();
                reader.onload = () => {
                  const res = String(reader.result ?? "");
                  const dataBase64 = res.includes(",") ? res.split(",")[1] : res;
                  onChangeFile({
                    fileName: file.name,
                    mimeType: file.type || "application/octet-stream",
                    dataBase64,
                  });
                };
                reader.readAsDataURL(file);
              }}
            />
          </label>
          {resultFile && (
            <button
              type="button"
              onClick={() => onChangeFile(null)}
              className="text-xs text-rose-600 hover:underline cursor-pointer"
            >
              Retirer
            </button>
          )}
        </div>
        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-surface-subtle cursor-pointer"
          >
            {t.cancel}
          </button>
          <button
            type="submit"
            className="px-4 py-1.5 bg-primary text-primary-foreground text-xs font-semibold hover:bg-primary-hover cursor-pointer"
          >
            {t.save}
          </button>
        </div>
      </form>
    </div>
  );
};
