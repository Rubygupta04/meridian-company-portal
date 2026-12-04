import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { countBusinessDays } from "@/lib/format";
import { getPtoBalance, getVacations } from "@/lib/queries";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const data = getVacations(user);
  const balance = getPtoBalance(user.id, user.annual_pto_days);
  return NextResponse.json({ ...data, balance });
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const type = ["vacation", "sick", "personal", "remote"].includes(body.type)
      ? body.type
      : "vacation";
    const startDate = String(body.start_date || "").trim();
    const endDate = String(body.end_date || "").trim();
    const reason = String(body.reason || "").trim();

    if (!startDate || !endDate) {
      return NextResponse.json(
        { error: "Start and end dates are required." },
        { status: 400 }
      );
    }

    const daysCount = countBusinessDays(startDate, endDate);
    if (daysCount <= 0) {
      return NextResponse.json(
        { error: "Selected range must include at least one business day." },
        { status: 400 }
      );
    }

    if (type !== "remote") {
      const balance = getPtoBalance(user.id, user.annual_pto_days);
      if (daysCount > balance.remaining) {
        return NextResponse.json(
          {
            error: `Request exceeds your remaining balance (${balance.remaining} business days available).`,
          },
          { status: 400 }
        );
      }
    }

    const db = getDb();
    const result = db
      .prepare(
        `INSERT INTO vacation_requests (user_id, type, start_date, end_date, days_count, reason, status)
         VALUES (?, ?, ?, ?, ?, ?, 'pending')`
      )
      .run(user.id, type, startDate, endDate, daysCount, reason);

    // Notify manager if employee has one
    if (user.manager_id) {
      db.prepare(
        `INSERT INTO notifications (title, body, category, priority, author_id, target_user_id, pinned)
         VALUES (?, ?, 'hr', 'normal', ?, ?, 0)`
      ).run(
        `Time-Off Request from ${user.full_name}`,
        `${user.full_name} requested ${daysCount} business day${daysCount === 1 ? "" : "s"} (${type}) from ${startDate} to ${endDate}.`,
        user.id,
        user.manager_id
      );
    }

    const data = getVacations(user);
    const balance = getPtoBalance(user.id, user.annual_pto_days);
    return NextResponse.json(
      { id: Number(result.lastInsertRowid), ...data, balance },
      { status: 201 }
    );
  } catch (err) {
    console.error("Create vacation request error:", err);
    return NextResponse.json(
      { error: "Failed to submit time-off request." },
      { status: 500 }
    );
  }
}
