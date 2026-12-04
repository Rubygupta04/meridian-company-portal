"use client";

import React, { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  Bell,
  CheckCheck,
  MailOpen,
  Megaphone,
  Pin,
  Plus,
  X,
} from "lucide-react";
import { formatShortDate } from "@/lib/format";
import type {
  NotificationCategory,
  NotificationItem,
  User,
} from "@/lib/types";

interface NotificationsClientProps {
  user: User;
  initialNotifications: NotificationItem[];
}

const CATEGORY_STYLES: Record<
  NotificationCategory,
  { label: string; className: string }
> = {
  announcement: {
    label: "Announcement",
    className: "bg-indigo-50 text-indigo-700 border-indigo-200/80",
  },
  hr: {
    label: "People & HR",
    className: "bg-violet-50 text-violet-700 border-violet-200/80",
  },
  payroll: {
    label: "Payroll",
    className: "bg-emerald-50 text-emerald-700 border-emerald-200/80",
  },
  policy: {
    label: "Policy",
    className: "bg-amber-50 text-amber-800 border-amber-200/80",
  },
  team: {
    label: "Team",
    className: "bg-sky-50 text-sky-700 border-sky-200/80",
  },
};

export function NotificationsClient({
  user,
  initialNotifications,
}: NotificationsClientProps) {
  const router = useRouter();
  const [items, setItems] = useState<NotificationItem[]>(initialNotifications);
  const [filter, setFilter] = useState<string>("all");
  const [showPublishModal, setShowPublishModal] = useState(false);

  // Publish modal state
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [category, setCategory] =
    useState<NotificationCategory>("announcement");
  const [priority, setPriority] = useState<"normal" | "important">("normal");
  const [pinned, setPinned] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const unreadCount = useMemo(
    () => items.filter((i) => !i.is_read).length,
    [items]
  );

  const filtered = useMemo(() => {
    if (filter === "all") return items;
    if (filter === "unread") return items.filter((i) => !i.is_read);
    if (filter === "pinned") return items.filter((i) => i.pinned);
    return items.filter((i) => i.category === filter);
  }, [items, filter]);

  async function toggleRead(item: NotificationItem) {
    const nextRead = !item.is_read;
    setItems((prev) =>
      prev.map((n) => (n.id === item.id ? { ...n, is_read: nextRead } : n))
    );
    await fetch(`/api/notifications/${item.id}/read`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ read: nextRead }),
    });
    router.refresh();
  }

  async function handleMarkAllRead() {
    setItems((prev) => prev.map((n) => ({ ...n, is_read: true })));
    const res = await fetch("/api/notifications", { method: "PATCH" });
    if (res.ok) {
      const data = await res.json();
      setItems(data.notifications);
      router.refresh();
    }
  }

  async function handlePublish(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);
    setPublishing(true);
    try {
      const res = await fetch("/api/notifications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, body, category, priority, pinned }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFormError(data.error || "Could not publish announcement.");
        setPublishing(false);
        return;
      }
      setItems(data.notifications);
      setTitle("");
      setBody("");
      setPinned(false);
      setPriority("normal");
      setShowPublishModal(false);
      router.refresh();
    } catch {
      setFormError("Network error while publishing announcement.");
    } finally {
      setPublishing(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600">
            Internal Communications
          </p>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900 mt-1">
            Company Notifications
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Company announcements, policy updates, payroll notices, and personal
            workflow alerts.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          {unreadCount > 0 && (
            <button
              type="button"
              onClick={handleMarkAllRead}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              <CheckCheck className="w-4 h-4 text-indigo-600" />
              Mark all read ({unreadCount})
            </button>
          )}
          {user.role === "manager" && (
            <button
              type="button"
              onClick={() => setShowPublishModal(true)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-indigo-700 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Publish Announcement
            </button>
          )}
        </div>
      </div>

      {/* Filter Pills */}
      <div className="flex items-center gap-2 flex-wrap">
        {[
          { key: "all", label: `All (${items.length})` },
          { key: "unread", label: `Unread (${unreadCount})` },
          { key: "pinned", label: "Pinned" },
          { key: "announcement", label: "Announcements" },
          { key: "hr", label: "People & HR" },
          { key: "payroll", label: "Payroll" },
          { key: "policy", label: "Policy" },
          { key: "team", label: "Team" },
        ].map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setFilter(tab.key)}
            className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
              filter === tab.key
                ? "bg-slate-900 text-white"
                : "bg-white border border-slate-200 text-slate-600 hover:border-slate-300 hover:text-slate-900"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Notification Feed */}
      <div className="space-y-3">
        {filtered.map((item) => {
          const cat = CATEGORY_STYLES[item.category];
          return (
            <article
              key={item.id}
              className={`rounded-2xl border p-5 sm:p-6 transition-all ${
                item.is_read
                  ? "bg-white border-slate-200/90"
                  : "bg-white border-indigo-200 ring-1 ring-indigo-600/10 shadow-xs"
              }`}
            >
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                <div className="space-y-2 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    {!item.is_read && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-indigo-600 px-2 py-0.5 text-[10px] font-semibold text-white">
                        New
                      </span>
                    )}
                    {item.pinned && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 border border-amber-200 px-2 py-0.5 text-[10px] font-semibold text-amber-800">
                        <Pin className="w-2.5 h-2.5" />
                        Pinned
                      </span>
                    )}
                    {item.priority === "important" && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 border border-rose-200 px-2 py-0.5 text-[10px] font-semibold text-rose-700">
                        <AlertCircle className="w-2.5 h-2.5" />
                        Important
                      </span>
                    )}
                    <span
                      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[10px] font-semibold ${cat.className}`}
                    >
                      {cat.label}
                    </span>
                    {item.target_user_id !== null && (
                      <span className="text-[10px] font-semibold text-slate-500 bg-slate-100 rounded-full px-2 py-0.5">
                        Direct to you
                      </span>
                    )}
                  </div>

                  <h2 className="text-base font-semibold text-slate-900">
                    {item.title}
                  </h2>

                  <p className="text-sm text-slate-600 leading-relaxed whitespace-pre-line">
                    {item.body}
                  </p>

                  <div className="pt-2 flex items-center gap-2 text-xs text-slate-400">
                    <span className="font-medium text-slate-600">
                      {item.author_name}
                    </span>
                    <span>·</span>
                    <span>{item.author_title}</span>
                    <span>·</span>
                    <span className="tabular-nums">
                      {formatShortDate(item.created_at)}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => toggleRead(item)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50/70 hover:bg-slate-100 px-3 py-1.5 text-xs font-medium text-slate-700 shrink-0 self-start cursor-pointer"
                >
                  <MailOpen className="w-3.5 h-3.5" />
                  {item.is_read ? "Mark unread" : "Mark read"}
                </button>
              </div>
            </article>
          );
        })}

        {filtered.length === 0 && (
          <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center space-y-2">
            <Bell className="w-8 h-8 text-slate-300 mx-auto" />
            <p className="text-sm font-semibold text-slate-900">
              No notifications in this view
            </p>
            <p className="text-xs text-slate-500">
              Try switching filters to view all company updates.
            </p>
          </div>
        )}
      </div>

      {/* Publish Announcement Modal (Manager Only) */}
      {showPublishModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/45 backdrop-blur-xs">
          <div className="w-full max-w-lg rounded-2xl bg-white border border-slate-200 shadow-2xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Megaphone className="w-4 h-4 text-indigo-600" />
                <h3 className="text-base font-semibold text-slate-900">
                  Publish Company Announcement
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowPublishModal(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handlePublish} className="p-6 space-y-4">
              {formError && (
                <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
                  {formError}
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Headline
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Q1 All-Hands Meeting & Town Hall"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Category
                  </label>
                  <select
                    value={category}
                    onChange={(e) =>
                      setCategory(e.target.value as NotificationCategory)
                    }
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
                  >
                    <option value="announcement">Announcement</option>
                    <option value="hr">People &amp; HR</option>
                    <option value="payroll">Payroll</option>
                    <option value="policy">Policy</option>
                    <option value="team">Team</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Priority
                  </label>
                  <select
                    value={priority}
                    onChange={(e) =>
                      setPriority(e.target.value as "normal" | "important")
                    }
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
                  >
                    <option value="normal">Normal</option>
                    <option value="important">Important</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Message Details
                </label>
                <textarea
                  rows={4}
                  required
                  value={body}
                  onChange={(e) => setBody(e.target.value)}
                  placeholder="Share clear context, key dates, and any actions employees should take..."
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
                />
              </div>

              <label className="flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={pinned}
                  onChange={(e) => setPinned(e.target.checked)}
                  className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                />
                Pin this announcement to the top of every employee&apos;s feed
              </label>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowPublishModal(false)}
                  className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={publishing}
                  className="rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-60 cursor-pointer"
                >
                  {publishing ? "Publishing..." : "Publish to Company"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
