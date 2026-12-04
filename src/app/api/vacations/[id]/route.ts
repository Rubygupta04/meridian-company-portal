import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { getPtoBalance, getVacations } from "@/lib/queries";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (user.role !== "manager") {
    return NextResponse.json(
      { error: "Only managers can approve or decline requests." },
      { status: 403 }
    );
  }

  const { id } = await context.params;
  const reqId = Number(id);
  const db = getDb();

  const existing = db
    .prepare(`SELECT * FROM vacation_requests WHERE id = ?`)
    .get(reqId) as
    | {
        id: number;
        user_id: number;
        start_date: string;
        end_date: string;
        days_count: number;
        type: string;
      }
    | undefined;

  if (!existing) {
    return NextResponse.json({ error: "Request not found." }, { status: 404 });
  }

  try {
    const body = await request.json();
    const status = body.status;
    if (status !== "approved" && status !== "rejected") {
      return NextResponse.json({ error: "Invalid status." }, { status: 400 });
    }
    const note = String(body.reviewer_note || "").trim();

    db.prepare(
      `UPDATE vacation_requests
       SET status = ?, reviewer_id = ?, reviewer_note = ?, reviewed_at = datetime('now')
       WHERE id = ?`
    ).run(status, user.id, note || null, reqId);

    // Send automatic personal notification to the employee
    db.prepare(
      `INSERT INTO notifications (title, body, category, priority, author_id, target_user_id, pinned)
       VALUES (?, ?, 'hr', ?, ?, ?, 0)`
    ).run(
      `Time-Off Request ${status === "approved" ? "Approved" : "Declined"}`,
      `Your ${existing.type} request (${existing.start_date} to ${existing.end_date}, ${existing.days_count}d) was ${status} by ${user.full_name}.${note ? ` Note: "${note}"` : ""}`,
      status === "approved" ? "normal" : "important",
      user.id,
      existing.user_id
    );

    const data = getVacations(user);
    const balance = getPtoBalance(user.id, user.annual_pto_days);
    return NextResponse.json({ ...data, balance });
  } catch (err) {
    console.error("Review vacation error:", err);
    return NextResponse.json(
      { error: "Failed to review request." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const reqId = Number(id);
  const db = getDb();

  const existing = db
    .prepare(`SELECT user_id, status FROM vacation_requests WHERE id = ?`)
    .get(reqId) as { user_id: number; status: string } | undefined;

  if (!existing) {
    return NextResponse.json({ error: "Request not found." }, { status: 404 });
  }
  if (existing.user_id !== user.id) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  if (existing.status !== "pending") {
    return NextResponse.json(
      { error: "Only pending requests can be cancelled." },
      { status: 400 }
    );
  }

  db.prepare(`DELETE FROM vacation_requests WHERE id = ?`).run(reqId);

  const data = getVacations(user);
  const balance = getPtoBalance(user.id, user.annual_pto_days);
  return NextResponse.json({ ...data, balance });
}
