import Link from "next/link";
import { redirect } from "next/navigation";
import {
  ArrowRight,
  Bell,
  CalendarDays,
  CheckCircle2,
  Clock,
  FileText,
  MessageSquareText,
  Pin,
  Plus,
} from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
import {
  formatCurrency,
  formatDateRange,
  formatShortDate,
} from "@/lib/format";
import {
  getNotificationsForUser,
  getOneOnOnesForUser,
  getPtoBalance,
  getReceiptsForUser,
  getVacations,
} from "@/lib/queries";

export default async function DashboardOverviewPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const receipts = getReceiptsForUser(user, "mine");
  const latestReceipt = receipts[0] ?? null;
  const oneOnOnes = getOneOnOnesForUser(user);
  const nextOneOnOne =
    oneOnOnes.find((l) => l.status === "scheduled") ?? oneOnOnes[0] ?? null;
  const openActionItems = oneOnOnes.reduce(
    (sum, log) => sum + log.action_items.filter((a) => !a.done).length,
    0
  );

  const ptoBalance = getPtoBalance(user.id, user.annual_pto_days);
  const vacations = getVacations(user);
  const notifications = getNotificationsForUser(user.id);
  const unreadCount = notifications.filter((n) => !n.is_read).length;

  const firstName = user.full_name.split(" ")[0];
  const ptoPercentUsed = Math.min(
    100,
    Math.round(((ptoBalance.used + ptoBalance.pending) / ptoBalance.annual) * 100)
  );

  return (
    <div className="space-y-8">
      {/* Greeting & Quick Actions */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600">
            Employee Dashboard
          </p>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-slate-900 mt-1">
            Welcome back, {firstName}
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Here&apos;s your latest payroll, 1x1 check-ins, time off, and company
            updates.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            href="/dashboard/vacations"
            className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white shadow-sm hover:bg-indigo-700 transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            Request Time Off
          </Link>
          <Link
            href="/dashboard/one-on-ones"
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
          >
            <MessageSquareText className="w-3.5 h-3.5" />
            Log 1x1 Notes
          </Link>
        </div>
      </div>

      {/* Manager Pending Approvals Alert */}
      {user.role === "manager" && vacations.pendingApprovals.length > 0 && (
        <div className="rounded-xl border border-amber-200 bg-amber-50/80 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-lg bg-amber-100 text-amber-800 flex items-center justify-center shrink-0">
              <Clock className="w-4 h-4" />
            </div>
            <div>
              <p className="text-sm font-semibold text-amber-950">
                {vacations.pendingApprovals.length} team time-off request
                {vacations.pendingApprovals.length === 1 ? "" : "s"} waiting for
                your review
              </p>
              <p className="text-xs text-amber-800 mt-0.5">
                {vacations.pendingApprovals
                  .map((r) => `${r.employee_name} (${formatDateRange(r.start_date, r.end_date)})`)
                  .join(" · ")}
              </p>
            </div>
          </div>
          <Link
            href="/dashboard/vacations?tab=approvals"
            className="inline-flex items-center gap-1.5 rounded-lg bg-amber-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-amber-800 transition-colors shrink-0"
          >
            Review Queue
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      )}

      {/* 4 KPI Summary Cards */}
      <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <Link
          href="/dashboard/receipts"
          className="group rounded-2xl border border-slate-200/90 bg-white p-5 hover:border-indigo-200 hover:shadow-sm transition-all"
        >
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Latest Net Pay</span>
            <div className="w-8 h-8 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center">
              <FileText className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-semibold text-slate-900 tabular-nums mt-3">
            {latestReceipt ? formatCurrency(latestReceipt.net_amount) : "$0.00"}
          </p>
          <p className="text-xs text-slate-500 mt-1.5 flex items-center justify-between">
            <span>
              {latestReceipt
                ? `Paid ${formatShortDate(latestReceipt.pay_date)}`
                : "No receipts yet"}
            </span>
            <span className="text-indigo-600 font-medium group-hover:underline">
              Receipts →
            </span>
          </p>
        </Link>

        <Link
          href="/dashboard/vacations"
          className="group rounded-2xl border border-slate-200/90 bg-white p-5 hover:border-indigo-200 hover:shadow-sm transition-all"
        >
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Remaining PTO</span>
            <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <CalendarDays className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline gap-1.5 mt-3">
            <p className="text-2xl font-semibold text-slate-900 tabular-nums">
              {ptoBalance.remaining}
            </p>
            <span className="text-xs text-slate-500">
              of {ptoBalance.annual} days
            </span>
          </div>
          <div className="w-full h-1.5 bg-slate-100 rounded-full mt-2.5 overflow-hidden">
            <div
              className="h-full bg-emerald-500 rounded-full"
              style={{ width: `${100 - ptoPercentUsed}%` }}
            />
          </div>
          <p className="text-[11px] text-slate-500 mt-1.5">
            {ptoBalance.used} used · {ptoBalance.pending} pending
          </p>
        </Link>

        <Link
          href="/dashboard/one-on-ones"
          className="group rounded-2xl border border-slate-200/90 bg-white p-5 hover:border-indigo-200 hover:shadow-sm transition-all"
        >
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>1x1 Sessions</span>
            <div className="w-8 h-8 rounded-lg bg-violet-50 text-violet-600 flex items-center justify-center">
              <MessageSquareText className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-semibold text-slate-900 tabular-nums mt-3">
            {oneOnOnes.length}
          </p>
          <p className="text-xs text-slate-500 mt-1.5 flex items-center justify-between">
            <span>
              {openActionItems} open action item{openActionItems === 1 ? "" : "s"}
            </span>
            <span className="text-indigo-600 font-medium group-hover:underline">
              Open logs →
            </span>
          </p>
        </Link>

        <Link
          href="/dashboard/notifications"
          className="group rounded-2xl border border-slate-200/90 bg-white p-5 hover:border-indigo-200 hover:shadow-sm transition-all"
        >
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Unread Notices</span>
            <div className="w-8 h-8 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center">
              <Bell className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-semibold text-slate-900 tabular-nums mt-3">
            {unreadCount}
          </p>
          <p className="text-xs text-slate-500 mt-1.5 flex items-center justify-between">
            <span>{notifications.length} total updates</span>
            <span className="text-indigo-600 font-medium group-hover:underline">
              View feed →
            </span>
          </p>
        </Link>
      </div>

      {/* Main 2-Column Content */}
      <div className="grid lg:grid-cols-12 gap-6">
        {/* Left: Company Notifications */}
        <section className="lg:col-span-7 rounded-2xl border border-slate-200/90 bg-white overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Company Notifications
              </h2>
              <p className="text-xs text-slate-500">
                Pinned updates and recent announcements
              </p>
            </div>
            <Link
              href="/dashboard/notifications"
              className="text-xs font-semibold text-indigo-600 hover:text-indigo-700"
            >
              View all →
            </Link>
          </div>

          <div className="divide-y divide-slate-100">
            {notifications.slice(0, 4).map((item) => (
              <Link
                key={item.id}
                href="/dashboard/notifications"
                className="block px-6 py-4 hover:bg-slate-50/80 transition-colors"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      {!item.is_read && (
                        <span className="w-2 h-2 rounded-full bg-indigo-600 shrink-0" />
                      )}
                      {item.pinned && (
                        <span className="inline-flex items-center gap-1 rounded-md bg-amber-50 border border-amber-200/80 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800">
                          <Pin className="w-2.5 h-2.5" />
                          Pinned
                        </span>
                      )}
                      <span className="text-[11px] font-medium uppercase tracking-wide text-slate-400">
                        {item.category}
                      </span>
                    </div>
                    <p
                      className={`text-sm ${
                        item.is_read
                          ? "font-medium text-slate-700"
                          : "font-semibold text-slate-900"
                      }`}
                    >
                      {item.title}
                    </p>
                    <p className="text-xs text-slate-500 line-clamp-2 leading-relaxed">
                      {item.body}
                    </p>
                  </div>
                  <span className="text-[11px] text-slate-400 shrink-0 tabular-nums">
                    {formatShortDate(item.created_at)}
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </section>

        {/* Right: Next 1x1 + Recent Time Off */}
        <div className="lg:col-span-5 space-y-6">
          {/* Next / Latest 1x1 Card */}
          <section className="rounded-2xl border border-slate-200/90 bg-white p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-slate-900">
                {nextOneOnOne?.status === "scheduled"
                  ? "Upcoming 1x1 Check-In"
                  : "Latest 1x1 Log"}
              </h2>
              <Link
                href="/dashboard/one-on-ones"
                className="text-xs font-semibold text-indigo-600 hover:text-indigo-700"
              >
                All logs →
              </Link>
            </div>

            {nextOneOnOne ? (
              <div className="space-y-3">
                <div className="rounded-xl bg-slate-50 border border-slate-200/70 p-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-indigo-700 bg-indigo-50 border border-indigo-200/70 rounded-full px-2.5 py-0.5">
                      {formatShortDate(nextOneOnOne.meeting_date)}
                    </span>
                    <span className="text-xs text-slate-500">
                      with{" "}
                      {user.role === "manager"
                        ? nextOneOnOne.employee_name
                        : nextOneOnOne.manager_name}
                    </span>
                  </div>
                  <p className="text-sm font-semibold text-slate-900 mt-2.5">
                    {nextOneOnOne.title}
                  </p>
                  <p className="text-xs text-slate-600 mt-1 line-clamp-3 whitespace-pre-line">
                    {nextOneOnOne.agenda || nextOneOnOne.employee_notes}
                  </p>
                </div>

                {nextOneOnOne.action_items.length > 0 && (
                  <div className="space-y-1.5">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                      Action Items
                    </p>
                    {nextOneOnOne.action_items.slice(0, 3).map((ai) => (
                      <div
                        key={ai.id}
                        className="flex items-center gap-2 text-xs text-slate-700"
                      >
                        <CheckCircle2
                          className={`w-3.5 h-3.5 shrink-0 ${
                            ai.done ? "text-emerald-600" : "text-slate-300"
                          }`}
                        />
                        <span className={ai.done ? "line-through text-slate-400" : ""}>
                          {ai.text}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <p className="text-sm text-slate-500">No 1x1 logs recorded yet.</p>
            )}
          </section>

          {/* Upcoming Team & Personal Time Off */}
          <section className="rounded-2xl border border-slate-200/90 bg-white p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-slate-900">
                Upcoming Time Off
              </h2>
              <Link
                href="/dashboard/vacations"
                className="text-xs font-semibold text-indigo-600 hover:text-indigo-700"
              >
                Calendar →
              </Link>
            </div>

            <div className="space-y-2.5">
              {vacations.team
                .filter((v) => v.end_date >= "2026-12-01")
                .slice(0, 4)
                .map((v) => (
                  <div
                    key={v.id}
                    className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50/70 px-3.5 py-2.5"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-8 h-8 rounded-lg bg-white border border-slate-200 flex items-center justify-center text-[11px] font-semibold text-slate-700 shrink-0">
                        {v.employee_initials}
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-slate-900 truncate">
                          {v.employee_name}
                          {v.user_id === user.id ? " (You)" : ""}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          {formatDateRange(v.start_date, v.end_date)} · {v.days_count}d
                        </p>
                      </div>
                    </div>
                    <span
                      className={`text-[11px] font-semibold rounded-full px-2 py-0.5 capitalize shrink-0 ${
                        v.status === "approved"
                          ? "bg-emerald-50 text-emerald-700 border border-emerald-200/70"
                          : "bg-amber-50 text-amber-700 border border-amber-200/70"
                      }`}
                    >
                      {v.status}
                    </span>
                  </div>
                ))}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
