import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { getOneOnOnesForUser } from "@/lib/queries";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const logId = Number(id);
  if (!Number.isFinite(logId)) {
    return NextResponse.json({ error: "Invalid log ID." }, { status: 400 });
  }

  const db = getDb();
  const existing = db
    .prepare(`SELECT * FROM one_on_one_logs WHERE id = ?`)
    .get(logId) as
    | {
        id: number;
        employee_id: number;
        manager_id: number;
        agenda: string;
        employee_notes: string;
        manager_feedback: string;
        action_items: string;
        sentiment: string;
        status: string;
        title: string;
      }
    | undefined;

  if (!existing) {
    return NextResponse.json({ error: "1x1 log not found." }, { status: 404 });
  }

  const isOwner = existing.employee_id === user.id;
  const isManager =
    user.role === "manager" || existing.manager_id === user.id;

  if (!isOwner && !isManager) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const body = await request.json();

    const nextAgenda =
      typeof body.agenda === "string" ? body.agenda : existing.agenda;
    const nextNotes =
      typeof body.employee_notes === "string"
        ? body.employee_notes
        : existing.employee_notes;
    const nextFeedback =
      typeof body.manager_feedback === "string" && isManager
        ? body.manager_feedback
        : existing.manager_feedback;
    const nextSentiment = ["energized", "steady", "needs_support"].includes(
      body.sentiment
    )
      ? body.sentiment
      : existing.sentiment;
    const nextStatus = ["scheduled", "completed"].includes(body.status)
      ? body.status
      : existing.status;
    const nextActionItems = Array.isArray(body.action_items)
      ? JSON.stringify(body.action_items)
      : existing.action_items;

    db.prepare(
      `UPDATE one_on_one_logs
       SET agenda = ?, employee_notes = ?, manager_feedback = ?,
           action_items = ?, sentiment = ?, status = ?,
           updated_at = datetime('now')
       WHERE id = ?`
    ).run(
      nextAgenda,
      nextNotes,
      nextFeedback,
      nextActionItems,
      nextSentiment,
      nextStatus,
      logId
    );

    // If manager just added new feedback where none existed before, notify the employee
    if (
      isManager &&
      typeof body.manager_feedback === "string" &&
      body.manager_feedback.trim() &&
      body.manager_feedback.trim() !== existing.manager_feedback.trim() &&
      existing.employee_id !== user.id
    ) {
      db.prepare(
        `INSERT INTO notifications (title, body, category, priority, author_id, target_user_id, pinned)
         VALUES (?, ?, 'team', 'normal', ?, ?, 0)`
      ).run(
        `New 1x1 Feedback: ${existing.title}`,
        `${user.full_name} added feedback to your 1x1 log. Open 1x1 Logs & Feedback to review notes and action items.`,
        user.id,
        existing.employee_id
      );
    }

    const updated = getOneOnOnesForUser(user).find((l) => l.id === logId);
    return NextResponse.json({ log: updated });
  } catch (err) {
    console.error("Update 1x1 error:", err);
    return NextResponse.json(
      { error: "Failed to update 1x1 log." },
      { status: 500 }
    );
  }
}
