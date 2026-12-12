import React from "react";
import { AlertCircle, CheckCircle2, Info, X } from "lucide-react";

export type ToastKind = "success" | "error" | "info";

export interface ToastItem {
  id: string;
  kind: ToastKind;
  message: string;
}

interface Props {
  toasts: ToastItem[];
  onDismiss: (id: string) => void;
}

export const ToastContainer: React.FC<Props> = ({ toasts, onDismiss }) => {
  if (toasts.length === 0) return null;

  return (
    <div className="no-print fixed bottom-5 end-5 z-[60] flex flex-col gap-2 max-w-sm w-full pointer-events-none">
      {toasts.map((item) => {
        const styles =
          item.kind === "success"
            ? "border-s-4 border-s-emerald-600 text-emerald-900"
            : item.kind === "error"
            ? "border-s-4 border-s-rose-600 text-rose-900"
            : "border-s-4 border-s-blue-600 text-slate-900";
        const Icon =
          item.kind === "success"
            ? CheckCircle2
            : item.kind === "error"
            ? AlertCircle
            : Info;
        const iconColor =
          item.kind === "success"
            ? "text-emerald-600"
            : item.kind === "error"
            ? "text-rose-600"
            : "text-blue-600";

        return (
          <div
            key={item.id}
            className={`pointer-events-auto animate-toast-in bg-white border border-slate-200 shadow-lg px-4 py-3 flex items-start justify-between gap-3 ${styles}`}
          >
            <div className="flex items-start gap-2.5 min-w-0">
              <Icon className={`w-4 h-4 mt-0.5 shrink-0 ${iconColor}`} />
              <p className="text-xs font-semibold leading-snug">{item.message}</p>
            </div>
            <button
              type="button"
              onClick={() => onDismiss(item.id)}
              className="text-slate-400 hover:text-slate-700 cursor-pointer shrink-0"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
};
