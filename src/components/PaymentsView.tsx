import React, { useMemo, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { DollarSign, Plus, Trash2, TrendingDown, TrendingUp, Wallet } from "lucide-react";
import { useCreatePayment } from "../hooks/useTbibQueries";
import { useAppStore } from "../store/useAppStore";
import type { Payment, PaymentKind } from "../types";
import { DataTableShell } from "./DataTableShell";

interface Props {
  payments: Payment[];
  t: Record<string, string>;
  onDeletePayment: (pay: Payment) => void;
}

export const PaymentsView: React.FC<Props> = ({ payments, t, onDeletePayment }) => {
  const notify = useAppStore((s) => s.notify);
  const createPayment = useCreatePayment();

  const [daysRange, setDaysRange] = useState<7 | 30 | 90>(30);
  const [showAddPayment, setShowAddPayment] = useState(false);
  const [payTitle, setPayTitle] = useState("");
  const [payAmount, setPayAmount] = useState("");
  const [payKind, setPayKind] = useState<PaymentKind>("income");
  const [payMethod, setPayMethod] = useState("Espèces");
  const [payError, setPayError] = useState("");

  const { totalIncome, totalOutflow, netBalance, chartSeries } = useMemo(() => {
    const start = new Date(Date.now() - daysRange * 86400000).toISOString().slice(0, 10);
    const inRange = payments.filter((p) => p.paymentDate >= start);

    let income = 0;
    let outflow = 0;
    const byDate = new Map<string, { date: string; income: number; outflow: number }>();

    for (const p of inRange) {
      if (p.amountDa >= 0) income += p.amountDa;
      else outflow += Math.abs(p.amountDa);

      const entry = byDate.get(p.paymentDate) ?? {
        date: p.paymentDate,
        income: 0,
        outflow: 0,
      };
      if (p.amountDa >= 0) entry.income += p.amountDa;
      else entry.outflow += Math.abs(p.amountDa);
      byDate.set(p.paymentDate, entry);
    }

    const series = Array.from(byDate.values()).sort((a, b) => a.date.localeCompare(b.date));
    return {
      totalIncome: income,
      totalOutflow: outflow,
      netBalance: income - outflow,
      chartSeries: series,
    };
  }, [payments, daysRange]);

  const handleAddPaymentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const num = Number(payAmount);
    if (!payTitle.trim() || !payAmount.trim() || Number.isNaN(num) || num <= 0) {
      setPayError("Renseignez un libellé et un montant valide (> 0 DA).");
      return;
    }
    setPayError("");
    const signed = payKind === "income" ? Math.round(num) : -Math.round(num);
    await createPayment.mutateAsync({
      title: payTitle.trim(),
      amountDa: signed,
      kind: payKind,
      method: payMethod,
    });
    setPayTitle("");
    setPayAmount("");
    setShowAddPayment(false);
    notify("success", "Paiement enregistré.");
  };

  return (
    <div className="space-y-5">
      {/* KPI Summary Row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-surface border border-border p-4 flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-muted">Encaissements</p>
            <p className="text-xl font-extrabold text-emerald-600 mt-1 tabular-nums">
              +{totalIncome} DA
            </p>
          </div>
          <div className="w-9 h-9 bg-success-soft border border-success-border text-success flex items-center justify-center">
            <TrendingUp className="w-4 h-4" />
          </div>
        </div>

        <div className="bg-surface border border-border p-4 flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-muted">Dépenses & Remboursements</p>
            <p className="text-xl font-extrabold text-rose-600 mt-1 tabular-nums">
              -{totalOutflow} DA
            </p>
          </div>
          <div className="w-9 h-9 bg-danger-soft border border-danger-border text-danger flex items-center justify-center">
            <TrendingDown className="w-4 h-4" />
          </div>
        </div>

        <div className="bg-surface border border-border p-4 flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-muted">Solde Net</p>
            <p
              className={`text-xl font-extrabold mt-1 tabular-nums ${
                netBalance >= 0 ? "text-primary" : "text-rose-600"
              }`}
            >
              {netBalance >= 0 ? "+" : ""}
              {netBalance} DA
            </p>
          </div>
          <div className="w-9 h-9 bg-primary-soft border border-primary-border text-primary flex items-center justify-center">
            <Wallet className="w-4 h-4" />
          </div>
        </div>
      </div>

      {/* Payments Bar Chart */}
      <div className="bg-surface border border-border p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div>
            <h3 className="text-sm font-bold text-foreground">
              Flux financiers (Encaissements vs Dépenses)
            </h3>
            <p className="text-xs text-muted mt-0.5">Montants en Dinars Algériens (DA)</p>
          </div>
          <div className="flex items-center gap-2">
            <div className="inline-flex border border-border bg-canvas text-xs font-semibold">
              {[
                { d: 7 as const, label: "7 jours" },
                { d: 30 as const, label: "1 mois" },
                { d: 90 as const, label: "3 mois" },
              ].map((opt) => (
                <button
                  key={opt.d}
                  type="button"
                  onClick={() => setDaysRange(opt.d)}
                  className={`px-3 py-1.5 cursor-pointer border-e border-border last:border-e-0 ${
                    daysRange === opt.d
                      ? "bg-primary text-primary-foreground"
                      : "text-slate-600 hover:bg-surface"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => setShowAddPayment((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-primary text-primary-foreground text-xs font-semibold hover:bg-primary-hover cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Nouveau paiement
            </button>
          </div>
        </div>

        <div className="h-56 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={chartSeries}
              margin={{ top: 8, right: 8, left: -10, bottom: 0 }}
              barGap={4}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
              <XAxis
                dataKey="date"
                tick={{ fontSize: 11, fill: "#64748b" }}
                tickFormatter={(v: string) => v.slice(5)}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                tick={{ fontSize: 11, fill: "#64748b" }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                cursor={{ fill: "#f1f5f9" }}
                formatter={(val: number) => `${val} DA`}
                contentStyle={{
                  borderRadius: "0px",
                  border: "1px solid #e2e8f0",
                  boxShadow: "0 4px 12px rgb(0 0 0 / 0.06)",
                  fontSize: "12px",
                }}
              />
              <Legend
                iconType="square"
                iconSize={10}
                wrapperStyle={{ fontSize: "11px", paddingTop: "6px" }}
              />
              <Bar
                dataKey="income"
                name="Encaissements (DA)"
                fill="var(--color-success)"
                radius={[0, 0, 0, 0]}
                maxBarSize={24}
              />
              <Bar
                dataKey="outflow"
                name="Dépenses / Remb. (DA)"
                fill="var(--color-danger)"
                radius={[0, 0, 0, 0]}
                maxBarSize={24}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Add Payment Inline Form */}
      {showAddPayment && (
        <form
          onSubmit={handleAddPaymentSubmit}
          className="animate-view-in bg-surface border border-border p-5 space-y-3"
        >
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <input
              type="text"
              value={payTitle}
              onChange={(e) => {
                setPayTitle(e.target.value);
                if (payError) setPayError("");
              }}
              placeholder="Libellé (ex: Fournitures, Consultation...)"
              className={`sm:col-span-2 px-3 py-2 border text-xs ${
                payError ? "border-rose-500 bg-rose-50/40" : "border-border"
              }`}
            />
            <input
              type="number"
              min={1}
              value={payAmount}
              onChange={(e) => {
                setPayAmount(e.target.value);
                if (payError) setPayError("");
              }}
              placeholder="Montant (DA)"
              className={`px-3 py-2 border text-xs ${
                payError ? "border-rose-500 bg-rose-50/40" : "border-border"
              }`}
            />
            <div className="flex gap-2">
              <select
                value={payKind}
                onChange={(e) => setPayKind(e.target.value as PaymentKind)}
                className="flex-1 px-2 py-2 border border-border text-xs bg-surface"
              >
                <option value="income">Encaissement (+)</option>
                <option value="expense">Dépense (-)</option>
                <option value="refund">Remboursement (-)</option>
              </select>
              <select
                value={payMethod}
                onChange={(e) => setPayMethod(e.target.value)}
                className="flex-1 px-2 py-2 border border-border text-xs bg-surface"
              >
                <option value="Espèces">Espèces</option>
                <option value="Carte De Crédit">Carte</option>
              </select>
            </div>
          </div>
          {payError && <p className="text-[11px] font-medium text-rose-600">{payError}</p>}
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowAddPayment(false)}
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
      )}

      {/* Payments Table */}
      <DataTableShell
        title={t.payments}
        icon={<DollarSign className="w-4 h-4 text-primary" />}
        items={payments}
        exportFileName="tbib-payments"
        filterOptions={[
          { value: "all", label: "Tous les paiements" },
          { value: "income", label: "Encaissements (+)" },
          { value: "expense", label: "Dépenses (-)" },
          { value: "refund", label: "Remboursements (-)" },
        ]}
        onFilter={(pay, f) => pay.kind === f}
        sortOptions={[
          {
            value: "newest",
            label: "Plus récent",
            compare: (a, b) => b.paymentDate.localeCompare(a.paymentDate),
          },
          {
            value: "oldest",
            label: "Plus ancien",
            compare: (a, b) => a.paymentDate.localeCompare(b.paymentDate),
          },
        ]}
        exportColumns={[
          { header: "Libellé", value: (p) => p.title },
          { header: "Type", value: (p) => p.kind },
          { header: "Mode", value: (p) => p.method },
          { header: "Montant (DA)", value: (p) => p.amountDa },
          { header: "Date", value: (p) => p.paymentDate },
        ]}
      >
        {(visiblePayments) => (
          <table className="w-full text-start border-collapse">
            <thead>
              <tr className="border-b border-border bg-slate-50/70 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <th className="py-3 px-4 text-start">Libellé</th>
                <th className="py-3 px-4 text-start">Mode</th>
                <th className="py-3 px-4 text-start">Date</th>
                <th className="py-3 px-4 text-start">Montant</th>
                <th className="py-3 px-4 text-end">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border text-xs">
              {visiblePayments.map((pay) => (
                <tr key={pay.id} className="hover:bg-slate-50 transition">
                  <td className="py-3.5 px-4 font-bold text-foreground">{pay.title}</td>
                  <td className="py-3.5 px-4 text-slate-600">{pay.method}</td>
                  <td className="py-3.5 px-4 text-slate-600">{pay.paymentDate}</td>
                  <td className="py-3.5 px-4">
                    <span
                      className={`font-bold tabular-nums ${
                        pay.kind === "expense"
                          ? "text-rose-600"
                          : pay.kind === "refund"
                          ? "text-amber-600"
                          : "text-emerald-600"
                      }`}
                    >
                      {pay.amountDa >= 0 ? "+" : ""}
                      {pay.amountDa} DA
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-end">
                    <button
                      type="button"
                      onClick={() => onDeletePayment(pay)}
                      className="p-1.5 border border-border bg-surface text-danger hover:bg-danger-soft hover:border-danger-border cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </DataTableShell>
    </div>
  );
};
