"use client";

import React, { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Calendar,
  CheckCircle2,
  Circle,
  MessageSquareText,
  Plus,
  Save,
  Sparkles,
  X,
} from "lucide-react";
import { formatShortDate } from "@/lib/format";
import type {
  ActionItem,
  OneOnOneLog,
  SentimentType,
  User,
} from "@/lib/types";

interface OneOnOnesClientProps {
  user: User;
  initialLogs: OneOnOneLog[];
  employees: User[];
}

const SENTIMENT_META: Record<
  SentimentType,
  { label: string; badgeClass: string }
> = {
  energized: {
    label: "Energized",
    badgeClass: "bg-emerald-50 text-emerald-700 border-emerald-200/80",
  },
  steady: {
    label: "Steady",
    badgeClass: "bg-sky-50 text-sky-700 border-sky-200/80",
  },
  needs_support: {
    label: "Needs Support",
    badgeClass: "bg-amber-50 text-amber-800 border-amber-200/80",
  },
};

export function OneOnOnesClient({
  user,
  initialLogs,
  employees,
}: OneOnOnesClientProps) {
  const router = useRouter();
  const [logs, setLogs] = useState<OneOnOneLog[]>(initialLogs);
  const [selectedId, setSelectedId] = useState<number | null>(
    initialLogs[0]?.id ?? null
  );
  const [employeeFilter, setEmployeeFilter] = useState<string>("all");
  const [showNewModal, setShowNewModal] = useState(false);

  const selectedLog = useMemo(
    () => logs.find((l) => l.id === selectedId) ?? logs[0] ?? null,
    [logs, selectedId]
  );

  // Editable draft fields synced to selectedLog
  const [editingId, setEditingId] = useState<number | null>(null);
  const [draftAgenda, setDraftAgenda] = useState("");
  const [draftNotes, setDraftNotes] = useState("");
  const [draftFeedback, setDraftFeedback] = useState("");
  const [draftSentiment, setDraftSentiment] = useState<SentimentType>("steady");
  const [draftStatus, setDraftStatus] = useState<"scheduled" | "completed">(
    "scheduled"
  );
  const [newActionText, setNewActionText] = useState("");
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  // New 1x1 modal state
  const directReports = useMemo(
    () => employees.filter((e) => e.id !== user.id),
    [employees, user.id]
  );
  const [newEmployeeId, setNewEmployeeId] = useState<number>(
    directReports[0]?.id ?? user.id
  );
  const [newTitle, setNewTitle] = useState("");
  const [newDate, setNewDate] = useState("2026-12-16");
  const [newAgenda, setNewAgenda] = useState("");
  const [newNotes, setNewNotes] = useState("");
  const [newFeedback, setNewFeedback] = useState("");
  const [newSentiment, setNewSentiment] = useState<SentimentType>("steady");
  const [newActionLines, setNewActionLines] = useState("");
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);

  const filteredLogs = useMemo(() => {
    if (employeeFilter === "all") return logs;
    return logs.filter((l) => String(l.employee_id) === employeeFilter);
  }, [logs, employeeFilter]);

  function startEditing(log: OneOnOneLog) {
    setEditingId(log.id);
    setDraftAgenda(log.agenda);
    setDraftNotes(log.employee_notes);
    setDraftFeedback(log.manager_feedback);
    setDraftSentiment(log.sentiment);
    setDraftStatus(log.status);
  }

  async function patchLog(
    logId: number,
    payload: Record<string, unknown>,
    closeEdit = false
  ) {
    setSaving(true);
    try {
      const res = await fetch(`/api/one-on-ones/${logId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (res.ok && data.log) {
        setLogs((prev) => prev.map((l) => (l.id === logId ? data.log : l)));
        if (closeEdit) setEditingId(null);
        setSavedNotice(true);
        setTimeout(() => setSavedNotice(false), 2000);
        router.refresh();
      }
    } finally {
      setSaving(false);
    }
  }

  async function toggleActionItem(log: OneOnOneLog, itemId: string) {
    const updated: ActionItem[] = log.action_items.map((a) =>
      a.id === itemId ? { ...a, done: !a.done } : a
    );
    // Optimistic update
    setLogs((prev) =>
      prev.map((l) => (l.id === log.id ? { ...l, action_items: updated } : l))
    );
    await patchLog(log.id, { action_items: updated });
  }

  async function addActionItem(e: React.FormEvent, log: OneOnOneLog) {
    e.preventDefault();
    const text = newActionText.trim();
    if (!text) return;
    const updated: ActionItem[] = [
      ...log.action_items,
      { id: `ai-${Date.now()}`, text, done: false },
    ];
    setNewActionText("");
    setLogs((prev) =>
      prev.map((l) => (l.id === log.id ? { ...l, action_items: updated } : l))
    );
    await patchLog(log.id, { action_items: updated });
  }

  async function handleCreateLog(e: React.FormEvent) {
    e.preventDefault();
    setCreateError(null);
    setCreating(true);
    try {
      const actionItems = newActionLines
        .split("\n")
        .map((line) => line.trim())
        .filter(Boolean);

      const res = await fetch("/api/one-on-ones", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          employee_id: user.role === "manager" ? newEmployeeId : user.id,
          title: newTitle,
          meeting_date: newDate,
          agenda: newAgenda,
          employee_notes: newNotes,
          manager_feedback: user.role === "manager" ? newFeedback : "",
          sentiment: newSentiment,
          status: newFeedback.trim() ? "completed" : "scheduled",
          action_items: actionItems,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setCreateError(data.error || "Could not create 1x1 session.");
        setCreating(false);
        return;
      }
      if (data.log) {
        setLogs((prev) => [data.log, ...prev]);
        setSelectedId(data.log.id);
      }
      setNewTitle("");
      setNewAgenda("");
      setNewNotes("");
      setNewFeedback("");
      setNewActionLines("");
      setShowNewModal(false);
      router.refresh();
    } catch {
      setCreateError("Network error while saving 1x1 log.");
    } finally {
      setCreating(false);
    }
  }

  const isEditing = selectedLog !== null && editingId === selectedLog.id;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600">
            Growth &amp; Alignment
          </p>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900 mt-1">
            1x1 Logs &amp; Feedback
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Prepare agendas, capture meeting notes, track action items, and review
            manager feedback.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          {user.role === "manager" && (
            <select
              value={employeeFilter}
              onChange={(e) => setEmployeeFilter(e.target.value)}
              className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 focus:border-indigo-600 focus:outline-none"
            >
              <option value="all">All Direct Reports ({logs.length})</option>
              {directReports.map((emp) => (
                <option key={emp.id} value={String(emp.id)}>
                  {emp.full_name}
                </option>
              ))}
            </select>
          )}
          <button
            type="button"
            onClick={() => setShowNewModal(true)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-indigo-700 transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            New 1x1 Log
          </button>
        </div>
      </div>

      {/* Master-Detail Split */}
      <div className="grid lg:grid-cols-12 gap-6 items-start">
        {/* Session List */}
        <div className="lg:col-span-4 space-y-2.5">
          {filteredLogs.map((log) => {
            const active = selectedLog?.id === log.id;
            const completedCount = log.action_items.filter((a) => a.done).length;
            return (
              <button
                key={log.id}
                type="button"
                onClick={() => {
                  setSelectedId(log.id);
                  setEditingId(null);
                }}
                className={`w-full text-left rounded-2xl border p-4 transition-all cursor-pointer ${
                  active
                    ? "bg-white border-indigo-400 ring-2 ring-indigo-600/10 shadow-xs"
                    : "bg-white border-slate-200/90 hover:border-slate-300"
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500 tabular-nums">
                    <Calendar className="w-3 h-3" />
                    {formatShortDate(log.meeting_date)}
                  </span>
                  <span
                    className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold capitalize ${
                      log.status === "completed"
                        ? "bg-slate-100 text-slate-600 border-slate-200"
                        : "bg-indigo-50 text-indigo-700 border-indigo-200"
                    }`}
                  >
                    {log.status}
                  </span>
                </div>

                <p className="text-sm font-semibold text-slate-900 line-clamp-2">
                  {log.title}
                </p>

                <div className="mt-2.5 flex items-center justify-between text-[11px] text-slate-500">
                  <span>
                    {user.role === "manager"
                      ? log.employee_name
                      : `with ${log.manager_name}`}
                  </span>
                  {log.action_items.length > 0 && (
                    <span className="tabular-nums">
                      {completedCount}/{log.action_items.length} tasks
                    </span>
                  )}
                </div>
              </button>
            );
          })}

          {filteredLogs.length === 0 && (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
              No 1x1 logs found for this filter.
            </div>
          )}
        </div>

        {/* Detail Workspace */}
        <div className="lg:col-span-8">
          {selectedLog ? (
            <div className="rounded-2xl border border-slate-200/90 bg-white overflow-hidden">
              {/* Detail Header */}
              <div className="px-6 py-5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs font-medium text-slate-500 tabular-nums">
                      {formatShortDate(selectedLog.meeting_date)}
                    </span>
                    <span className="text-slate-300">·</span>
                    <span
                      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                        SENTIMENT_META[selectedLog.sentiment].badgeClass
                      }`}
                    >
                      {SENTIMENT_META[selectedLog.sentiment].label}
                    </span>
                    <span className="text-xs text-slate-500">
                      {selectedLog.employee_name} ↔ {selectedLog.manager_name}
                    </span>
                  </div>
                  <h2 className="text-lg font-semibold text-slate-900">
                    {selectedLog.title}
                  </h2>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {savedNotice && (
                    <span className="text-xs font-medium text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg px-2.5 py-1">
                      Saved
                    </span>
                  )}
                  {isEditing ? (
                    <>
                      <button
                        type="button"
                        onClick={() => setEditingId(null)}
                        className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        disabled={saving}
                        onClick={() =>
                          patchLog(
                            selectedLog.id,
                            {
                              agenda: draftAgenda,
                              employee_notes: draftNotes,
                              manager_feedback:
                                user.role === "manager"
                                  ? draftFeedback
                                  : undefined,
                              sentiment: draftSentiment,
                              status: draftStatus,
                            },
                            true
                          )
                        }
                        className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-60 cursor-pointer"
                      >
                        <Save className="w-3.5 h-3.5" />
                        {saving ? "Saving..." : "Save Changes"}
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      onClick={() => startEditing(selectedLog)}
                      className="rounded-lg border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                    >
                      {user.role === "manager"
                        ? "Edit & Add Feedback"
                        : "Edit Notes"}
                    </button>
                  )}
                </div>
              </div>

              <div className="p-6 space-y-6">
                {/* Status & Sentiment Editors when Editing */}
                {isEditing && (
                  <div className="grid sm:grid-cols-2 gap-4 rounded-xl bg-slate-50 border border-slate-200/80 p-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                        Check-in Sentiment
                      </label>
                      <select
                        value={draftSentiment}
                        onChange={(e) =>
                          setDraftSentiment(e.target.value as SentimentType)
                        }
                        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900"
                      >
                        <option value="energized">Energized</option>
                        <option value="steady">Steady</option>
                        <option value="needs_support">Needs Support</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                        Session Status
                      </label>
                      <select
                        value={draftStatus}
                        onChange={(e) =>
                          setDraftStatus(
                            e.target.value as "scheduled" | "completed"
                          )
                        }
                        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900"
                      >
                        <option value="scheduled">Scheduled</option>
                        <option value="completed">Completed</option>
                      </select>
                    </div>
                  </div>
                )}

                {/* Agenda */}
                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
                    Meeting Agenda
                  </h3>
                  {isEditing ? (
                    <textarea
                      rows={3}
                      value={draftAgenda}
                      onChange={(e) => setDraftAgenda(e.target.value)}
                      className="w-full rounded-xl border border-slate-300 p-3 text-sm text-slate-900 focus:border-indigo-600 focus:outline-none"
                    />
                  ) : (
                    <div className="rounded-xl bg-slate-50 border border-slate-200/70 p-4 text-sm text-slate-700 whitespace-pre-line leading-relaxed">
                      {selectedLog.agenda || "No agenda topics listed."}
                    </div>
                  )}
                </div>

                {/* Employee Notes */}
                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
                    Employee Notes &amp; Reflections
                  </h3>
                  {isEditing ? (
                    <textarea
                      rows={4}
                      value={draftNotes}
                      onChange={(e) => setDraftNotes(e.target.value)}
                      className="w-full rounded-xl border border-slate-300 p-3 text-sm text-slate-900 focus:border-indigo-600 focus:outline-none"
                    />
                  ) : (
                    <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line">
                      {selectedLog.employee_notes || "No notes added yet."}
                    </p>
                  )}
                </div>

                {/* Manager Feedback Card */}
                <div className="rounded-2xl border border-indigo-200/80 bg-indigo-50/45 p-5 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-indigo-800 flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5" />
                      Manager Feedback · {selectedLog.manager_name}
                    </h3>
                    {user.role === "manager" && !isEditing && (
                      <button
                        type="button"
                        onClick={() => startEditing(selectedLog)}
                        className="text-xs font-semibold text-indigo-700 hover:underline cursor-pointer"
                      >
                        {selectedLog.manager_feedback
                          ? "Edit feedback"
                          : "+ Add feedback"}
                      </button>
                    )}
                  </div>

                  {isEditing && user.role === "manager" ? (
                    <textarea
                      rows={4}
                      value={draftFeedback}
                      onChange={(e) => setDraftFeedback(e.target.value)}
                      placeholder="Write constructive feedback, recognition, and coaching notes..."
                      className="w-full rounded-xl border border-indigo-300 bg-white p-3 text-sm text-slate-900 focus:border-indigo-600 focus:outline-none"
                    />
                  ) : selectedLog.manager_feedback ? (
                    <p className="text-sm text-slate-800 leading-relaxed whitespace-pre-line">
                      {selectedLog.manager_feedback}
                    </p>
                  ) : (
                    <p className="text-xs text-indigo-700/75 italic">
                      No manager feedback recorded yet for this session.
                    </p>
                  )}
                </div>

                {/* Interactive Action Items */}
                <div className="space-y-3 pt-2 border-t border-slate-100">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Action Items
                    </h3>
                    <span className="text-xs text-slate-400 tabular-nums">
                      {selectedLog.action_items.filter((a) => a.done).length} of{" "}
                      {selectedLog.action_items.length} completed
                    </span>
                  </div>

                  <div className="space-y-2">
                    {selectedLog.action_items.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => toggleActionItem(selectedLog, item.id)}
                        className="w-full flex items-start gap-2.5 rounded-xl border border-slate-200/80 bg-white hover:bg-slate-50 px-3.5 py-2.5 text-left transition-colors cursor-pointer"
                      >
                        {item.done ? (
                          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                        ) : (
                          <Circle className="w-4 h-4 text-slate-300 shrink-0 mt-0.5" />
                        )}
                        <span
                          className={`text-sm ${
                            item.done
                              ? "line-through text-slate-400"
                              : "text-slate-800"
                          }`}
                        >
                          {item.text}
                        </span>
                      </button>
                    ))}
                  </div>

                  <form
                    onSubmit={(e) => addActionItem(e, selectedLog)}
                    className="flex items-center gap-2 pt-1"
                  >
                    <input
                      type="text"
                      value={newActionText}
                      onChange={(e) => setNewActionText(e.target.value)}
                      placeholder="Add a follow-up action item..."
                      className="flex-1 rounded-lg border border-slate-200 bg-slate-50/70 px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-indigo-500 focus:outline-none"
                    />
                    <button
                      type="submit"
                      className="rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800 cursor-pointer"
                    >
                      Add
                    </button>
                  </form>
                </div>
              </div>
            </div>
          ) : (
            <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center space-y-3">
              <MessageSquareText className="w-8 h-8 text-slate-300 mx-auto" />
              <p className="text-sm text-slate-500">
                Select a 1x1 log or create a new session to get started.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* New 1x1 Modal */}
      {showNewModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/45 backdrop-blur-xs">
          <div className="w-full max-w-lg rounded-2xl bg-white border border-slate-200 shadow-2xl overflow-hidden max-h-[90vh] flex flex-col">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <h3 className="text-base font-semibold text-slate-900">
                New 1x1 Session Log
              </h3>
              <button
                type="button"
                onClick={() => setShowNewModal(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form
              onSubmit={handleCreateLog}
              className="p-6 space-y-4 overflow-y-auto"
            >
              {createError && (
                <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
                  {createError}
                </div>
              )}

              {user.role === "manager" && (
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Team Member
                  </label>
                  <select
                    value={newEmployeeId}
                    onChange={(e) => setNewEmployeeId(Number(e.target.value))}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
                  >
                    {directReports.map((emp) => (
                      <option key={emp.id} value={emp.id}>
                        {emp.full_name} — {emp.title}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="grid sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Session Title
                  </label>
                  <input
                    type="text"
                    required
                    value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)}
                    placeholder="e.g. Sprint 50 Check-In & Q1 Goals"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Date
                  </label>
                  <input
                    type="date"
                    required
                    value={newDate}
                    onChange={(e) => setNewDate(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Check-in Sentiment
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {(["energized", "steady", "needs_support"] as SentimentType[]).map(
                    (s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => setNewSentiment(s)}
                        className={`rounded-lg border px-3 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                          newSentiment === s
                            ? "border-indigo-600 bg-indigo-50 text-indigo-700"
                            : "border-slate-200 text-slate-600 hover:bg-slate-50"
                        }`}
                      >
                        {SENTIMENT_META[s].label}
                      </button>
                    )
                  )}
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Agenda Topics
                </label>
                <textarea
                  rows={2}
                  value={newAgenda}
                  onChange={(e) => setNewAgenda(e.target.value)}
                  placeholder="1. Project progress&#10;2. Blockers & support needed"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Notes
                </label>
                <textarea
                  rows={3}
                  value={newNotes}
                  onChange={(e) => setNewNotes(e.target.value)}
                  placeholder="Key highlights, wins, or questions to discuss..."
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
                />
              </div>

              {user.role === "manager" && (
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Manager Feedback (optional)
                  </label>
                  <textarea
                    rows={2}
                    value={newFeedback}
                    onChange={(e) => setNewFeedback(e.target.value)}
                    placeholder="Coaching feedback or recognition..."
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Action Items (one per line)
                </label>
                <textarea
                  rows={2}
                  value={newActionLines}
                  onChange={(e) => setNewActionLines(e.target.value)}
                  placeholder="Finalize Q1 design spec&#10;Schedule cross-team review"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowNewModal(false)}
                  className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creating}
                  className="rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-60 cursor-pointer"
                >
                  {creating ? "Saving..." : "Create 1x1 Log"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
