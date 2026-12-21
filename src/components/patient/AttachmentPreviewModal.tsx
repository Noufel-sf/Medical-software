import React from "react";
import type { Attachment } from "../../types";

interface AttachmentPreviewModalProps {
  preview: { att: Attachment; dataUrl: string } | null;
  onClose: () => void;
}

export const AttachmentPreviewModal: React.FC<AttachmentPreviewModalProps> = ({
  preview,
  onClose,
}) => {
  if (!preview) return null;

  return (
    <div
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4"
    >
      <div className="animate-modal-in bg-surface border border-border w-full max-w-3xl max-h-[88vh] flex flex-col overflow-hidden">
        <div className="flex items-center justify-between px-5 py-3 border-b border-border">
          <span className="text-sm font-bold text-foreground">{preview.att.fileName}</span>
          <button
            onClick={onClose}
            className="px-3 py-1 text-xs font-semibold bg-surface-subtle hover:bg-slate-200 cursor-pointer"
          >
            Fermer
          </button>
        </div>
        <div className="p-4 overflow-auto flex-1 flex items-center justify-center bg-surface-subtle">
          {preview.att.mimeType.includes("pdf") ? (
            <iframe src={preview.dataUrl} className="w-full h-[70vh]" title="PDF" />
          ) : (
            <img src={preview.dataUrl} alt={preview.att.fileName} className="max-h-[70vh]" />
          )}
        </div>
      </div>
    </div>
  );
};
