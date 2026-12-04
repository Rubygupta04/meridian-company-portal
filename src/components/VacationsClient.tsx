"use client";

import React, { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  CalendarDays,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Plus,
  Trash2,
  X,
  XCircle,
} from "lucide-react";
import {
  countBusinessDays,
  formatDateRange,
  formatShortDate,
} from "@/lib/format";
import type {
  PtoBalance,
  User,
  VacationRequest,
  VacationType,
} from "@/lib/types";

interface VacationsClientProps {
  user: User;
  initialMine: VacationRequest[];
  initialTeam: VacationRequest[];
  initialPending: VacationRequest[];
  initialBalance: PtoBalance;
  defaultTab: "schedule" | "approvals";
}

const TYPE_LABELS: Record<VacationType, string> = {
  vacation: "Vacation",
  sick: "Sick Leave",
  personal: "Personal Day",
  remote: "Work Remote",
};

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function toIsoDate(year: number, monthIndex: number, day: number): string {
  const m = String(monthIndex + 1).padStart(2, "0");
  const d = String(day).padStart(2, "0");
  return `${year}-${m}-${d}`;
}

export function VacationsClient({
  user,
  initialMine,
  initialTeam,
  initialPending,
  initialBalance,
  defaultTab,
}: VacationsClientProps) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<"schedule" | "approvals">(
    user.role === "manager" ? defaultTab : "schedule"
  );
  const [mine, setMine] = useState<VacationRequest[]>(initialMine);
  const [team, setTeam] = useState<VacationRequest[]>(initialTeam);
  const [pendingApprovals, setPendingApprovals] =
    useState<VacationRequest[]>(initialPending);
  const [balance, setBalance] = useState<PtoBalance>(initialBalance);

  // Calendar state (default December 2026)
  const [calYear, setCalYear] = useState(2026);
  const [calMonth, setCalMonth] = useState(11); // 0-indexed (11 = December)

  // Request modal state
  const [showModal, setShowModal] = useState(false);
  const [reqType, setReqType] = useState<VacationType>("vacation");
  const [startDate, setStartDate] = useState("2026-12-28");
  const [endDate, setEndDate] = useState("2026-12-30");
  const [reason, setReason] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Manager reviewer notes keyed by request id
  const [reviewNotes, setReviewNotes] = useState<Record<number, string>>({});
  const [reviewingId, setReviewingId] = useState<number | null>(null);

  const calculatedDays = useMemo(
    () => countBusinessDays(startDate, endDate),
    [startDate, endDate]
  );

  // Build calendar cells
  const calendarCells = useMemo(() => {
    const firstDayOfMonth = new Date(calYear, calMonth, 1).getDay();
    const daysInMonth = new Date(calYear, calMonth + 1, 0).getDate();
    const cells: Array<{ day: number | null; iso: string | null }> = [];
    for (let i = 0; i < firstDayOfMonth; i++) {
      cells.push({ day: null, iso: null });
    }
    for (let d = 1; d <= daysInMonth; d++) {
      cells.push({ day: d, iso: toIsoDate(calYear, calMonth, d) });
    }
    return cells;
  }, [calYear, calMonth]);

  const monthLabel = useMemo(() => {
    return new Intl.DateTimeFormat("en-US", {
      month: "long",
      year: "numeric",
    }).format(new Date(calYear, calMonth, 1));
  }, [calYear, calMonth]);

  function changeMonth(delta: number) {
    const d = new Date(calYear, calMonth + delta, 1);
    setCalYear(d.getFullYear());
    setCalMonth(d.getMonth());
  }

  async function handleSubmitRequest(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/vacations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: reqType,
          start_date: startDate,
          end_date: endDate,
          reason,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFormError(data.error || "Could not submit time-off request.");
        setSubmitting(false);
        return;
      }
      setMine(data.mine);
      setTeam(data.team);
      setPendingApprovals(data.pendingApprovals);
      setBalance(data.balance);
      setReason("");
      setShowModal(false);
      router.refresh();
    } catch {
      setFormError("Network error while submitting request.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleCancelRequest(id: number) {
    const res = await fetch(`/api/vacations/${id}`, { method: "DELETE" });
    if (res.ok) {
      const data = await res.json();
      setMine(data.mine);
      setTeam(data.team);
      setPendingApprovals(data.pendingApprovals);
      setBalance(data.balance);
      router.refresh();
    }
  }

  async function handleReview(id: number, status: "approved" | "rejected") {
    setReviewingId(id);
    try {
      const res = await fetch(`/api/vacations/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status,
          reviewer_note: reviewNotes[id] || "",
        }),
      });
      if (res.ok) {
        const data = await res.json();
        setMine(data.mine);
        setTeam(data.team);
        setPendingApprovals(data.pendingApprovals);
        setBalance(data.balance);
        router.refresh();
      }
    } finally {
      setReviewingId(null);
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600">
            Time Off &amp; Coverage
          </p>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900 mt-1">
            Vacation Scheduling
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Check your PTO balance, coordinate dates on the team calendar, and
            submit requests.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowModal(true)}
          className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2.5 text-xs font-semibold text-white shadow-sm hover:bg-indigo-700 transition-colors cursor-pointer self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          Request Time Off
        </button>
      </div>

      {/* Balance Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-slate-200/90 bg-white p-5">
          <p className="text-xs font-medium text-slate-500">Annual Allowance</p>
          <p className="text-2xl font-semibold text-slate-900 tabular-nums mt-2">
            {balance.annual} <span className="text-xs font-normal text-slate-500">days</span>
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200/90 bg-white p-5">
          <p className="text-xs font-medium text-slate-500">Approved Used</p>
          <p className="text-2xl font-semibold text-slate-900 tabular-nums mt-2">
            {balance.used} <span className="text-xs font-normal text-slate-500">days</span>
          </p>
        </div>
        <div className="rounded-2xl border border-amber-200/70 bg-amber-50/40 p-5">
          <p className="text-xs font-medium text-amber-800">Pending Review</p>
          <p className="text-2xl font-semibold text-amber-950 tabular-nums mt-2">
            {balance.pending} <span className="text-xs font-normal text-amber-800">days</span>
          </p>
        </div>
        <div className="rounded-2xl border border-emerald-200/70 bg-emerald-50/40 p-5">
          <p className="text-xs font-medium text-emerald-800">Available Balance</p>
          <p className="text-2xl font-semibold text-emerald-950 tabular-nums mt-2">
            {balance.remaining} <span className="text-xs font-normal text-emerald-800">days</span>
          </p>
        </div>
      </div>

      {/* Manager Tabs */}
      {user.role === "manager" && (
        <div className="inline-flex rounded-xl bg-slate-200/70 p-1">
          <button
            type="button"
            onClick={() => setActiveTab("schedule")}
            className={`rounded-lg px-4 py-2 text-xs font-semibold transition-colors cursor-pointer ${
              activeTab === "schedule"
                ? "bg-white text-slate-900 shadow-xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            Team Calendar &amp; My Requests
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("approvals")}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition-colors cursor-pointer ${
              activeTab === "approvals"
                ? "bg-white text-slate-900 shadow-xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            Team Approvals Queue
            {pendingApprovals.length > 0 && (
              <span className="inline-flex items-center justify-center min-w-[18px] h-4.5 px-1.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-bold">
                {pendingApprovals.length}
              </span>
            )}
          </button>
        </div>
      )}

      {activeTab === "approvals" && user.role === "manager" ? (
        /* Manager Approval Queue */
        <div className="space-y-4">
          {pendingApprovals.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center space-y-2">
              <Check className="w-8 h-8 text-emerald-500 mx-auto" />
              <p className="text-sm font-semibold text-slate-900">
                All caught up!
              </p>
              <p className="text-xs text-slate-500">
                There are no pending team time-off requests right now.
              </p>
            </div>
          ) : (
            pendingApprovals.map((req) => (
              <div
                key={req.id}
                className="rounded-2xl border border-slate-200/90 bg-white p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-5"
              >
                <div className="space-y-2">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-700 font-semibold text-xs flex items-center justify-center">
                      {req.employee_initials}
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-slate-900">
                        {req.employee_name}{" "}
                        <span className="text-xs font-normal text-slate-500">
                          · {req.employee_title}
                        </span>
                      </p>
                      <p className="text-xs text-slate-600">
                        <span className="font-semibold text-indigo-700">
                          {TYPE_LABELS[req.type]}
                        </span>{" "}
                        · {formatDateRange(req.start_date, req.end_date)} (
                        {req.days_count} business day
                        {req.days_count === 1 ? "" : "s"})
                      </p>
                    </div>
                  </div>
                  {req.reason && (
                    <p className="text-xs text-slate-600 bg-slate-50 border border-slate-200/70 rounded-lg px-3 py-2 max-w-2xl">
                      {req.reason}
                    </p>
                  )}
                </div>

                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 lg:w-[400px] shrink-0">
                  <input
                    type="text"
                    value={reviewNotes[req.id] || ""}
                    onChange={(e) =>
                      setReviewNotes((prev) => ({
                        ...prev,
                        [req.id]: e.target.value,
                      }))
                    }
                    placeholder="Optional note to employee..."
                    className="flex-1 rounded-lg border border-slate-200 px-3 py-2 text-xs text-slate-900 focus:border-indigo-500 focus:outline-none"
                  />
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={reviewingId === req.id}
                      onClick={() => handleReview(req.id, "rejected")}
                      className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100 disabled:opacity-50 cursor-pointer"
                    >
                      <XCircle className="w-3.5 h-3.5" />
                      Decline
                    </button>
                    <button
                      type="button"
                      disabled={reviewingId === req.id}
                      onClick={() => handleReview(req.id, "approved")}
                      className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50 cursor-pointer"
                    >
                      <Check className="w-3.5 h-3.5" />
                      Approve
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      ) : (
        /* Schedule & Team Calendar View */
        <div className="grid lg:grid-cols-12 gap-6 items-start">
          {/* Interactive Monthly Team Calendar */}
          <section className="lg:col-span-7 rounded-2xl border border-slate-200/90 bg-white overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h2 className="text-sm font-semibold text-slate-900">
                  Team Time-Off Calendar
                </h2>
                <p className="text-xs text-slate-500">
                  See approved and pending absences across the team
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => changeMonth(-1)}
                  className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 cursor-pointer"
                  aria-label="Previous month"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <span className="text-xs font-semibold text-slate-900 min-w-[116px] text-center">
                  {monthLabel}
                </span>
                <button
                  type="button"
                  onClick={() => changeMonth(1)}
                  className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 cursor-pointer"
                  aria-label="Next month"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="p-4">
              <div className="grid grid-cols-7 gap-1 mb-2">
                {WEEKDAYS.map((day) => (
                  <div
                    key={day}
                    className="text-center text-[11px] font-semibold text-slate-400 py-1"
                  >
                    {day}
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-7 gap-1">
                {calendarCells.map((cell, idx) => {
                  if (!cell.day || !cell.iso) {
                    return <div key={`empty-${idx}`} className="h-20 rounded-lg bg-slate-50/40" />;
                  }
                  const dayEvents = team.filter(
                    (ev) => cell.iso! >= ev.start_date && cell.iso! <= ev.end_date
                  );
                  const isToday = cell.iso === "2026-12-04";
                  return (
                    <div
                      key={cell.iso}
                      className={`min-h-[82px] rounded-lg border p-1.5 flex flex-col gap-1 ${
                        isToday
                          ? "border-indigo-400 bg-indigo-50/40"
                          : "border-slate-100 bg-white"
                      }`}
                    >
                      <span
                        className={`text-[11px] font-semibold tabular-nums ${
                          isToday ? "text-indigo-700" : "text-slate-600"
                        }`}
                      >
                        {cell.day}
                      </span>
                      <div className="space-y-0.5 overflow-hidden">
                        {dayEvents.slice(0, 2).map((ev) => (
                          <div
                            key={`${cell.iso}-${ev.id}`}
                            title={`${ev.employee_name}: ${TYPE_LABELS[ev.type]} (${ev.status})`}
                            className={`truncate rounded px-1 py-0.5 text-[10px] font-medium ${
                              ev.status === "approved"
                                ? "bg-emerald-100 text-emerald-800"
                                : "bg-amber-100 text-amber-800"
                            }`}
                          >
                            {ev.employee_name?.split(" ")[0]}
                          </div>
                        ))}
                        {dayEvents.length > 2 && (
                          <span className="text-[9px] text-slate-400 font-medium pl-1">
                            +{dayEvents.length - 2} more
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="flex items-center gap-4 pt-4 mt-2 border-t border-slate-100 text-[11px] text-slate-500">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-xs bg-emerald-200 border border-emerald-300" />
                  Approved
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-xs bg-amber-200 border border-amber-300" />
                  Pending Approval
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-xs bg-indigo-100 border border-indigo-400" />
                  Today (Dec 4)
                </span>
              </div>
            </div>
          </section>

          {/* My Requests List */}
          <section className="lg:col-span-5 rounded-2xl border border-slate-200/90 bg-white overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-slate-900">
                My Time-Off Requests
              </h2>
              <span className="text-xs text-slate-400 tabular-nums">
                {mine.length} total
              </span>
            </div>

            <div className="divide-y divide-slate-100">
              {mine.map((req) => (
                <div key={req.id} className="p-5 space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold text-slate-900">
                          {TYPE_LABELS[req.type]}
                        </span>
                        <span
                          className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold capitalize ${
                            req.status === "approved"
                              ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                              : req.status === "rejected"
                              ? "bg-rose-50 text-rose-700 border-rose-200"
                              : "bg-amber-50 text-amber-800 border-amber-200"
                          }`}
                        >
                          {req.status}
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 mt-1 flex items-center gap-1.5">
                        <CalendarDays className="w-3.5 h-3.5 text-slate-400" />
                        {formatDateRange(req.start_date, req.end_date)} ·{" "}
                        <span className="font-medium text-slate-800">
                          {req.days_count} day{req.days_count === 1 ? "" : "s"}
                        </span>
                      </p>
                    </div>

                    {req.status === "pending" && (
                      <button
                        type="button"
                        onClick={() => handleCancelRequest(req.id)}
                        className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2 py-1 text-[11px] font-medium text-slate-600 hover:bg-rose-50 hover:text-rose-700 hover:border-rose-200 transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" />
                        Cancel
                      </button>
                    )}
                  </div>

                  {req.reason && (
                    <p className="text-xs text-slate-600 leading-relaxed">
                      {req.reason}
                    </p>
                  )}

                  {req.reviewer_note && (
                    <div className="rounded-lg bg-slate-50 border border-slate-200/70 px-3 py-2 text-xs text-slate-600">
                      <span className="font-semibold text-slate-800">
                        {req.reviewer_name}:{" "}
                      </span>
                      {req.reviewer_note}
                    </div>
                  )}

                  {req.reviewed_at && (
                    <p className="text-[11px] text-slate-400 flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      Reviewed {formatShortDate(req.reviewed_at)}
                    </p>
                  )}
                </div>
              ))}

              {mine.length === 0 && (
                <div className="p-8 text-center text-sm text-slate-500">
                  You haven&apos;t submitted any time-off requests yet.
                </div>
              )}
            </div>
          </section>
        </div>
      )}

      {/* Request Time Off Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/45 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl bg-white border border-slate-200 shadow-2xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <h3 className="text-base font-semibold text-slate-900">
                Request Time Off
              </h3>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmitRequest} className="p-6 space-y-4">
              {formError && (
                <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
                  {formError}
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Leave Type
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {(
                    ["vacation", "personal", "sick", "remote"] as VacationType[]
                  ).map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setReqType(t)}
                      className={`rounded-lg border px-3 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                        reqType === t
                          ? "border-indigo-600 bg-indigo-50 text-indigo-700"
                          : "border-slate-200 text-slate-600 hover:bg-slate-50"
                      }`}
                    >
                      {TYPE_LABELS[t]}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Start Date
                  </label>
                  <input
                    type="date"
                    required
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    End Date
                  </label>
                  <input
                    type="date"
                    required
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
                  />
                </div>
              </div>

              <div className="rounded-xl bg-slate-50 border border-slate-200/80 px-4 py-3 flex items-center justify-between text-xs">
                <span className="text-slate-600">
                  Business days requested (weekends excluded)
                </span>
                <span className="font-semibold text-indigo-700 tabular-nums text-sm">
                  {calculatedDays} day{calculatedDays === 1 ? "" : "s"}
                </span>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Coverage Notes / Reason
                </label>
                <textarea
                  rows={3}
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="Share handoff details or coverage contacts..."
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting || calculatedDays <= 0}
                  className="rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-60 cursor-pointer"
                >
                  {submitting ? "Submitting..." : "Submit Request"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
