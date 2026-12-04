import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft, CheckCircle2 } from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";
import { PrintReceiptButton } from "@/components/PrintReceiptButton";
import { getCurrentUser } from "@/lib/auth";
import {
  formatCurrency,
  formatDateRange,
  formatShortDate,
} from "@/lib/format";
import { getReceiptById } from "@/lib/queries";

export default async function PrintableReceiptPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const { id } = await params;
  const receipt = getReceiptById(Number(id), user);
  if (!receipt) notFound();

  const totalEarnings = receipt.gross_amount + receipt.bonus_amount;
  const totalDeductions = receipt.tax_withheld + receipt.benefits_deduction;

  return (
    <div className="max-w-3xl mx-auto space-y-5">
      <div className="flex items-center justify-between no-print">
        <Link
          href="/dashboard/receipts"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to Payment Receipts
        </Link>
        <PrintReceiptButton />
      </div>

      {/* Printable Statement Sheet */}
      <article className="bg-white rounded-2xl border border-slate-200 p-8 sm:p-10 shadow-xs space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 border-b border-slate-200 pb-6">
          <div>
            <BrandLogo subtitle="Meridian Technologies, Inc." />
            <p className="text-xs text-slate-500 mt-3 leading-relaxed">
              548 Market Street, Suite 4100
              <br />
              San Francisco, CA 94104 · EIN 84-2910482
            </p>
          </div>
          <div className="sm:text-right">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Earnings &amp; Payment Statement
            </p>
            <p className="text-xl font-semibold text-slate-900 tabular-nums mt-1">
              {receipt.receipt_number}
            </p>
            <span className="inline-flex items-center gap-1 mt-2 rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 uppercase">
              <CheckCircle2 className="w-3.5 h-3.5" />
              {receipt.status}
            </span>
          </div>
        </div>

        {/* Metadata Grid */}
        <div className="grid sm:grid-cols-2 gap-6 text-sm">
          <div className="space-y-1">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Employee Details
            </p>
            <p className="font-semibold text-slate-900">
              {receipt.employee_name}
            </p>
            <p className="text-slate-600">{receipt.employee_title}</p>
            <p className="text-xs text-slate-500">
              {receipt.employee_department} · ID {receipt.employee_code}
            </p>
          </div>

          <div className="space-y-1 sm:text-right">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Disbursement Details
            </p>
            <p className="text-slate-700">
              Pay Period:{" "}
              <span className="font-semibold text-slate-900">
                {formatDateRange(
                  receipt.pay_period_start,
                  receipt.pay_period_end
                )}
              </span>
            </p>
            <p className="text-slate-700">
              Pay Date:{" "}
              <span className="font-semibold text-slate-900 tabular-nums">
                {formatShortDate(receipt.pay_date)}
              </span>
            </p>
            <p className="text-xs text-slate-500">{receipt.payment_method}</p>
          </div>
        </div>

        {/* Earnings & Deductions Table */}
        <div className="border border-slate-200 rounded-xl overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase tracking-wider text-slate-500">
              <tr>
                <th className="py-3 px-4 text-left font-semibold">
                  Description
                </th>
                <th className="py-3 px-4 text-left font-semibold">Category</th>
                <th className="py-3 px-4 text-right font-semibold">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              <tr>
                <td className="py-3 px-4 font-medium text-slate-900">
                  Regular Salary
                </td>
                <td className="py-3 px-4 text-slate-500">Earnings</td>
                <td className="py-3 px-4 text-right tabular-nums font-medium text-slate-900">
                  {formatCurrency(receipt.gross_amount)}
                </td>
              </tr>
              {receipt.bonus_amount > 0 && (
                <tr>
                  <td className="py-3 px-4 font-medium text-slate-900">
                    Performance / Milestone Bonus
                  </td>
                  <td className="py-3 px-4 text-emerald-700">Bonus</td>
                  <td className="py-3 px-4 text-right tabular-nums font-medium text-emerald-700">
                    {formatCurrency(receipt.bonus_amount)}
                  </td>
                </tr>
              )}
              <tr>
                <td className="py-3 px-4 text-slate-700">
                  Federal, State &amp; FICA Tax Withholding
                </td>
                <td className="py-3 px-4 text-slate-500">Tax Deduction</td>
                <td className="py-3 px-4 text-right tabular-nums text-slate-700">
                  -{formatCurrency(receipt.tax_withheld)}
                </td>
              </tr>
              <tr>
                <td className="py-3 px-4 text-slate-700">
                  Medical, Dental, Vision &amp; 401(k) Contribution
                </td>
                <td className="py-3 px-4 text-slate-500">Benefits</td>
                <td className="py-3 px-4 text-right tabular-nums text-slate-700">
                  -{formatCurrency(receipt.benefits_deduction)}
                </td>
              </tr>
            </tbody>
            <tfoot className="bg-slate-50/80 border-t border-slate-200">
              <tr>
                <td colSpan={2} className="py-2.5 px-4 text-xs text-slate-500">
                  Total Gross Earnings: {formatCurrency(totalEarnings)} · Total
                  Deductions: -{formatCurrency(totalDeductions)}
                </td>
                <td className="py-2.5 px-4 text-right text-xs text-slate-500" />
              </tr>
              <tr className="border-t border-slate-200">
                <td
                  colSpan={2}
                  className="py-4 px-4 text-base font-semibold text-slate-900"
                >
                  Net Pay Deposited
                </td>
                <td className="py-4 px-4 text-right text-xl font-semibold text-indigo-700 tabular-nums">
                  {formatCurrency(receipt.net_amount)}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>

        {receipt.notes && (
          <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-4 text-xs text-slate-600">
            <span className="font-semibold text-slate-800">Statement Note: </span>
            {receipt.notes}
          </div>
        )}

        <footer className="pt-4 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-400">
          <span>Generated by Meridian Employee Portal</span>
          <span>Confidential — Employee Copy</span>
        </footer>
      </article>
    </div>
  );
}
