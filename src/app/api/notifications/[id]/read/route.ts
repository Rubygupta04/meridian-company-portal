import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getDb } from "@/lib/db";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const notificationId = Number(id);
  if (!Number.isFinite(notificationId)) {
    return NextResponse.json({ error: "Invalid ID" }, { status: 400 });
  }

  let read = true;
  try {
    const body = await request.json();
    if (typeof body.read === "boolean") read = body.read;
  } catch {
    // default to marking read
  }

  const db = getDb();
  if (read) {
    db.prepare(
      `INSERT OR IGNORE INTO notification_reads (notification_id, user_id) VALUES (?, ?)`
    ).run(notificationId, user.id);
  } else {
    db.prepare(
      `DELETE FROM notification_reads WHERE notification_id = ? AND user_id = ?`
    ).run(notificationId, user.id);
  }

  return NextResponse.json({ ok: true, read });
}
