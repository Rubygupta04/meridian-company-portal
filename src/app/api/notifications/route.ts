import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { getNotificationsForUser } from "@/lib/queries";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const notifications = getNotificationsForUser(user.id);
  return NextResponse.json({ notifications });
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (user.role !== "manager") {
    return NextResponse.json(
      { error: "Only managers can publish company announcements." },
      { status: 403 }
    );
  }

  try {
    const body = await request.json();
    const title = String(body.title || "").trim();
    const content = String(body.body || "").trim();
    const category = [
      "announcement",
      "hr",
      "payroll",
      "policy",
      "team",
    ].includes(body.category)
      ? body.category
      : "announcement";
    const priority = body.priority === "important" ? "important" : "normal";
    const pinned = body.pinned ? 1 : 0;

    if (!title || !content) {
      return NextResponse.json(
        { error: "Title and message body are required." },
        { status: 400 }
      );
    }

    const db = getDb();
    const res = db
      .prepare(
        `INSERT INTO notifications (title, body, category, priority, author_id, target_user_id, pinned)
         VALUES (?, ?, ?, ?, ?, NULL, ?)`
      )
      .run(title, content, category, priority, user.id, pinned);

    // Mark as read for the author immediately
    db.prepare(
      `INSERT OR IGNORE INTO notification_reads (notification_id, user_id) VALUES (?, ?)`
    ).run(Number(res.lastInsertRowid), user.id);

    const notifications = getNotificationsForUser(user.id);
    return NextResponse.json({ notifications }, { status: 201 });
  } catch (err) {
    console.error("Create notification error:", err);
    return NextResponse.json(
      { error: "Failed to publish notification." },
      { status: 500 }
    );
  }
}

export async function PATCH() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const db = getDb();
  const visible = db
    .prepare(
      `SELECT id FROM notifications WHERE target_user_id IS NULL OR target_user_id = ?`
    )
    .all(user.id) as unknown as Array<{ id: number }>;

  const insert = db.prepare(
    `INSERT OR IGNORE INTO notification_reads (notification_id, user_id) VALUES (?, ?)`
  );
  for (const row of visible) {
    insert.run(row.id, user.id);
  }

  const notifications = getNotificationsForUser(user.id);
  return NextResponse.json({ notifications });
}
