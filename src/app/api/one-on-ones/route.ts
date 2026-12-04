import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { getOneOnOnesForUser } from "@/lib/queries";
import type { ActionItem } from "@/lib/types";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const logs = getOneOnOnesForUser(user);
  return NextResponse.json({ logs });
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const title = String(body.title || "").trim();
    const meetingDate = String(body.meeting_date || "").trim();
    const agenda = String(body.agenda || "").trim();
    const employeeNotes = String(body.employee_notes || "").trim();
    const managerFeedback =
      user.role === "manager" ? String(body.manager_feedback || "").trim() : "";
    const sentiment = ["energized", "steady", "needs_support"].includes(
      body.sentiment
    )
      ? body.sentiment
      : "steady";
    const status = body.status === "completed" ? "completed" : "scheduled";

    const rawActions: string[] = Array.isArray(body.action_items)
      ? body.action_items
      : [];
    const actionItems: ActionItem[] = rawActions
      .map((item, idx) => {
        if (typeof item === "string") {
          const text = item.trim();
          return text ? { id: `ai-${Date.now()}-${idx}`, text, done: false } : null;
        }
        return item;
      })
      .filter(Boolean) as ActionItem[];

    if (!title || !meetingDate) {
      return NextResponse.json(
        { error: "Title and meeting date are required." },
        { status: 400 }
      );
    }

    const db = getDb();
    let employeeId = user.id;
    let managerId = user.manager_id;

    if (user.role === "manager") {
      employeeId = Number(body.employee_id);
      if (!employeeId) {
        return NextResponse.json(
          { error: "Please select an employee for this 1x1." },
          { status: 400 }
        );
      }
      managerId = user.id;
    } else if (!managerId) {
      // Fallback to first manager if user has no explicit manager_id
      const mgr = db
        .prepare(`SELECT id FROM users WHERE role = 'manager' LIMIT 1`)
        .get() as { id: number } | undefined;
      managerId = mgr?.id ?? user.id;
    }

    const res = db
      .prepare(
        `INSERT INTO one_on_one_logs (
          employee_id, manager_id, meeting_date, title, agenda, employee_notes,
          manager_feedback, action_items, sentiment, status
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        employeeId,
        managerId,
        meetingDate,
        title,
        agenda,
        employeeNotes,
        managerFeedback,
        JSON.stringify(actionItems),
        sentiment,
        status
      );

    const createdId = Number(res.lastInsertRowid);
    const allLogs = getOneOnOnesForUser(user);
    const created = allLogs.find((l) => l.id === createdId);

    return NextResponse.json({ log: created }, { status: 201 });
  } catch (err) {
    console.error("Create 1x1 error:", err);
    return NextResponse.json(
      { error: "Failed to save 1x1 log." },
      { status: 500 }
    );
  }
}
