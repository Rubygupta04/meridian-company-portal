"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  Download,
  FileText,
  Plus,
  Printer,
  Search,
  X,
} from "lucide-react";
import {
  formatCurrency,
  formatDateRange,
  formatShortDate,
} from "@/lib/format";
import type { PaymentReceipt, User } from "@/lib/types";

interface ReceiptsClientProps {
  user: User;
  initialMine: PaymentReceipt[];
  initialTeam: PaymentReceipt[];
  employees: User[];
}

export function ReceiptsClient({
  user,
  initialMine,
  initialTeam,
  employees,
}: ReceiptsClientProps) {
  const router = useRouter();
  const [scope, setScope] = useState<"mine" | "team">("mine");
  const [mineReceipts, setMineReceipts] = useState(initialMine);
  const [teamReceipts, setTeamReceipts] = useState(initialTeam);
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<PaymentReceipt | null>(null);
  const [showIssueModal, setShowIssueModal] = useState(false);

  // Issue Receipt form state (Manager)
  const [targetUserId, setTargetUserId] = useState<number>(
    employees.find((e) => e.role === "employee")?.id ?? user.id
  );
  const [payPeriodStart, setPayPeriodStart] = useState("2026-12-01");
  const [payPeriodEnd, setPayPeriodEnd] = useState("2026-12-31");
  const [payDate, setPayDate] = useState("2026-12-31");
  const [grossDollars, setGrossDollars] = useState("11250");
  const [bonusDollars, setBonusDollars] = useState("0");
  const [taxDollars, setTaxDollars] = useState("2925");
  const [benefitsDollars, setBenefitsDollars] = useState("485");
  const [paymentMethod, setPaymentMethod] = useState("Direct Deposit •••• 4821");
  const [notes, setNotes] = useState("December 2026 monthly payroll");
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const activeList = scope === "team" ? teamReceipts : mineReceipts;

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return activeList;
    return activeList.filter(
      (r) =>
        r.receipt_number.toLowerCase().includes(q) ||
        (r.employee_name || "").toLowerCase().includes(q) ||
        (r.notes || "").toLowerCase().includes(q) ||
        r.pay_date.includes(q)
    );
  }, [activeList, search]);

  const ytdTotals = useMemo(() => {
    return mineReceipts.reduce(
      (acc, r) => {
        acc.gross += r.gross_amount + r.bonus_amount;
        acc.deductions += r.tax_withheld + r.benefits_deduction;
        acc.net += r.net_amount;
        return acc;
      },
      { gross: 0, deductions: 0, net: 0 }
    );
  }, [mineReceipts]);

  const previewNet = useMemo(() => {
    const g = Number(grossDollars || 0);
    const b = Number(bonusDollars || 0);
    const t = Number(taxDollars || 0);
    const ben = Number(benefitsDollars || 0);
    return Math.round((g + b - t - ben) * 100);
  }, [grossDollars, bonusDollars, taxDollars, benefitsDollars]);

  async function handleIssueReceipt(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/receipts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          user_id: targetUserId,
          pay_period_start: payPeriodStart,
          pay_period_end: payPeriodEnd,
          pay_date: payDate,
          gross_dollars: Number(grossDollars),
          bonus_dollars: Number(bonusDollars),
          tax_dollars: Number(taxDollars),
          benefits_dollars: Number(benefitsDollars),
          payment_method: paymentMethod,
          notes,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFormError(data.error || "Could not issue receipt.");
        setSubmitting(false);
        return;
      }
      const created: PaymentReceipt = data.receipt;
      setTeamReceipts((prev) => [created, ...prev]);
      if (created.user_id === user.id) {
        setMineReceipts((prev) => [created, ...prev]);
      }
      setShowIssueModal(false);
      setScope("team");
      setSelected(created);
      router.refresh();
    } catch {
      setFormError("Network error while issuing receipt.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600">
            Payroll &amp; Compensation
          </p>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900 mt-1">
            Payment Receipts
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            View itemized pay stubs, tax withholdings, and print official PDF
            receipts.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          {user.role === "manager" && (
            <button
              type="button"
              onClick={() => setShowIssueModal(true)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2.5 text-xs font-semibold text-white shadow-sm hover:bg-indigo-700 transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Issue Receipt
            </button>
          )}
        </div>
      </div>

      {/* YTD Summary Cards */}
      <div className="grid sm:grid-cols-3 gap-4">
        <div className="rounded-2xl border border-slate-200/90 bg-white p-5">
          <p className="text-xs font-medium text-slate-500">
            2026 Total Gross Earnings
          </p>
          <p className="text-2xl font-semibold text-slate-900 tabular-nums mt-2">
            {formatCurrency(ytdTotals.gross)}
          </p>
          <p className="text-xs text-slate-500 mt-1">
            Across {mineReceipts.length} pay statements
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200/90 bg-white p-5">
          <p className="text-xs font-medium text-slate-500">
            Taxes &amp; Benefits Withheld
          </p>
          <p className="text-2xl font-semibold text-slate-900 tabular-nums mt-2">
            {formatCurrency(ytdTotals.deductions)}
          </p>
          <p className="text-xs text-slate-500 mt-1">
            Federal, state, health &amp; 401(k)
          </p>
        </div>

        <div className="rounded-2xl border border-indigo-200/70 bg-indigo-50/40 p-5">
          <p className="text-xs font-medium text-indigo-700">
            2026 Total Net Take-Home
          </p>
          <p className="text-2xl font-semibold text-indigo-950 tabular-nums mt-2">
            {formatCurrency(ytdTotals.net)}
          </p>
          <p className="text-xs text-indigo-700/80 mt-1">
            Deposited via Direct Deposit
          </p>
        </div>
      </div>

      {/* Filter & Table Card */}
      <div className="rounded-2xl border border-slate-200/90 bg-white overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          {user.role === "manager" ? (
            <div className="inline-flex rounded-lg bg-slate-100 p-1 self-start">
              <button
                type="button"
                onClick={() => setScope("mine")}
                className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                  scope === "mine"
                    ? "bg-white text-slate-900 shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                My Receipts ({mineReceipts.length})
              </button>
              <button
                type="button"
                onClick={() => setScope("team")}
                className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                  scope === "team"
                    ? "bg-white text-slate-900 shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                Team Payroll ({teamReceipts.length})
              </button>
            </div>
          ) : (
            <h2 className="text-sm font-semibold text-slate-900">
              Statement History
            </h2>
          )}

          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search receipt # or note..."
              className="w-full rounded-lg border border-slate-200 bg-slate-50/70 pl-9 pr-3 py-1.5 text-xs text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-indigo-500 focus:outline-none"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-100 text-[11px] font-semibold uppercase tracking-wider text-slate-500 bg-slate-50/60">
                <th className="py-3 px-5">Receipt #</th>
                {scope === "team" && <th className="py-3 px-4">Employee</th>}
                <th className="py-3 px-4">Pay Period</th>
                <th className="py-3 px-4">Pay Date</th>
                <th className="py-3 px-4 text-right">Gross</th>
                <th className="py-3 px-4 text-right">Net Pay</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {filtered.map((r) => (
                <tr
                  key={r.id}
                  onClick={() => setSelected(r)}
                  className="hover:bg-slate-50/90 transition-colors cursor-pointer"
                >
                  <td className="py-3.5 px-5 font-medium text-slate-900 tabular-nums whitespace-nowrap">
                    <div className="flex items-center gap-2">
                      <FileText className="w-4 h-4 text-indigo-600 shrink-0" />
                      {r.receipt_number}
                    </div>
                  </td>
                  {scope === "team" && (
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <p className="font-medium text-slate-900">
                        {r.employee_name}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        {r.employee_code}
                      </p>
                    </td>
                  )}
                  <td className="py-3.5 px-4 text-slate-600 whitespace-nowrap">
                    {formatDateRange(r.pay_period_start, r.pay_period_end)}
                  </td>
                  <td className="py-3.5 px-4 text-slate-600 tabular-nums whitespace-nowrap">
                    {formatShortDate(r.pay_date)}
                  </td>
                  <td className="py-3.5 px-4 text-right text-slate-600 tabular-nums whitespace-nowrap">
                    {formatCurrency(r.gross_amount + r.bonus_amount)}
                  </td>
                  <td className="py-3.5 px-4 text-right font-semibold text-slate-900 tabular-nums whitespace-nowrap">
                    {formatCurrency(r.net_amount)}
                  </td>
                  <td className="py-3.5 px-4 whitespace-nowrap">
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200/70 px-2.5 py-0.5 text-xs font-medium text-emerald-700 capitalize">
                      <CheckCircle2 className="w-3 h-3" />
                      {r.status}
                    </span>
                  </td>
                  <td
                    className="py-3.5 px-5 text-right whitespace-nowrap"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <div className="inline-flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setSelected(r)}
                        className="text-xs font-semibold text-indigo-600 hover:text-indigo-800 cursor-pointer"
                      >
                        Details
                      </button>
                      <Link
                        href={`/dashboard/receipts/${r.id}/print`}
                        target="_blank"
                        className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                      >
                        <Printer className="w-3 h-3" />
                        Print
                      </Link>
                    </div>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td
                    colSpan={scope === "team" ? 8 : 7}
                    className="py-10 text-center text-sm text-slate-500"
                  >
                    No payment receipts match your filter.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Receipt Detail Modal */}
      {selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/45 backdrop-blur-xs">
          <div className="w-full max-w-lg rounded-2xl bg-white border border-slate-200 shadow-2xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600">
                  Official Payment Receipt
                </p>
                <h3 className="text-lg font-semibold text-slate-900 tabular-nums">
                  {selected.receipt_number}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-5">
              <div className="grid grid-cols-2 gap-4 text-xs bg-slate-50 rounded-xl p-4 border border-slate-200/70">
                <div>
                  <p className="text-slate-500">Employee</p>
                  <p className="font-semibold text-slate-900 mt-0.5">
                    {selected.employee_name}
                  </p>
                  <p className="text-slate-500">{selected.employee_code}</p>
                </div>
                <div>
                  <p className="text-slate-500">Pay Date</p>
                  <p className="font-semibold text-slate-900 mt-0.5">
                    {formatShortDate(selected.pay_date)}
                  </p>
                  <p className="text-slate-500">{selected.payment_method}</p>
                </div>
                <div className="col-span-2 pt-2 border-t border-slate-200/70">
                  <p className="text-slate-500">Pay Period</p>
                  <p className="font-medium text-slate-900 mt-0.5">
                    {formatDateRange(
                      selected.pay_period_start,
                      selected.pay_period_end
                    )}
                  </p>
                </div>
              </div>

              {/* Line Items */}
              <div className="space-y-2.5 text-sm">
                <div className="flex justify-between text-slate-700">
                  <span>Base Salary Earnings</span>
                  <span className="tabular-nums font-medium">
                    {formatCurrency(selected.gross_amount)}
                  </span>
                </div>
                {selected.bonus_amount > 0 && (
                  <div className="flex justify-between text-emerald-700">
                    <span>Performance / Milestone Bonus</span>
                    <span className="tabular-nums font-medium">
                      +{formatCurrency(selected.bonus_amount)}
                    </span>
                  </div>
                )}
                <div className="flex justify-between text-slate-600">
                  <span>Federal &amp; State Taxes Withheld</span>
                  <span className="tabular-nums">
                    -{formatCurrency(selected.tax_withheld)}
                  </span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Health, Dental &amp; 401(k) Benefits</span>
                  <span className="tabular-nums">
                    -{formatCurrency(selected.benefits_deduction)}
                  </span>
                </div>
                <div className="flex justify-between items-baseline pt-3 border-t border-slate-200 text-base font-semibold text-slate-900">
                  <span>Net Pay Deposited</span>
                  <span className="tabular-nums text-indigo-700 text-lg">
                    {formatCurrency(selected.net_amount)}
                  </span>
                </div>
              </div>

              {selected.notes && (
                <div className="rounded-lg bg-slate-50 border border-slate-200/70 px-3.5 py-2.5 text-xs text-slate-600">
                  <span className="font-semibold text-slate-800">Note: </span>
                  {selected.notes}
                </div>
              )}
            </div>

            <div className="px-6 py-4 bg-slate-50 border-t border-slate-100 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Close
              </button>
              <Link
                href={`/dashboard/receipts/${selected.id}/print`}
                target="_blank"
                className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
              >
                <Download className="w-3.5 h-3.5" />
                Open Printable / PDF Receipt
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* Manager Issue New Receipt Modal */}
      {showIssueModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/45 backdrop-blur-xs">
          <div className="w-full max-w-lg rounded-2xl bg-white border border-slate-200 shadow-2xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <h3 className="text-base font-semibold text-slate-900">
                Issue Payment Receipt
              </h3>
              <button
                type="button"
                onClick={() => setShowIssueModal(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleIssueReceipt} className="p-6 space-y-4">
              {formError && (
                <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
                  {formError}
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Employee
                </label>
                <select
                  value={targetUserId}
                  onChange={(e) => setTargetUserId(Number(e.target.value))}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-600 focus:outline-none"
                >
                  {employees.map((emp) => (
                    <option key={emp.id} value={emp.id}>
                      {emp.full_name} ({emp.employee_code} · {emp.title})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Period Start
                  </label>
                  <input
                    type="date"
                    required
                    value={payPeriodStart}
                    onChange={(e) => setPayPeriodStart(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-2.5 py-2 text-xs text-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Period End
                  </label>
                  <input
                    type="date"
                    required
                    value={payPeriodEnd}
                    onChange={(e) => setPayPeriodEnd(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-2.5 py-2 text-xs text-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Pay Date
                  </label>
                  <input
                    type="date"
                    required
                    value={payDate}
                    onChange={(e) => setPayDate(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-2.5 py-2 text-xs text-slate-900"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Base Gross ($)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    required
                    value={grossDollars}
                    onChange={(e) => setGrossDollars(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Bonus ($)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={bonusDollars}
                    onChange={(e) => setBonusDollars(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Taxes Withheld ($)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={taxDollars}
                    onChange={(e) => setTaxDollars(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Benefits Deduction ($)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={benefitsDollars}
                    onChange={(e) => setBenefitsDollars(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm tabular-nums"
                  />
                </div>
              </div>

              <div className="rounded-xl bg-indigo-50/60 border border-indigo-200/70 px-4 py-3 flex items-center justify-between">
                <span className="text-xs font-semibold text-indigo-900">
                  Calculated Net Pay
                </span>
                <span className="text-base font-semibold text-indigo-700 tabular-nums">
                  {formatCurrency(Math.max(0, previewNet))}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Payment Method
                  </label>
                  <input
                    type="text"
                    value={paymentMethod}
                    onChange={(e) => setPaymentMethod(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Memo / Notes
                  </label>
                  <input
                    type="text"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowIssueModal(false)}
                  className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-60 cursor-pointer"
                >
                  {submitting ? "Issuing..." : "Publish Payment Receipt"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
