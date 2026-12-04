import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { getReceiptsForUser } from "@/lib/queries";

export async function GET(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { searchParams } = new URL(request.url);
  const scope = searchParams.get("scope") === "team" ? "team" : "mine";
  const receipts = getReceiptsForUser(user, scope);
  return NextResponse.json({ receipts });
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (user.role !== "manager") {
    return NextResponse.json(
      { error: "Only managers can issue payment receipts." },
      { status: 403 }
    );
  }

  try {
    const body = await request.json();
    const targetUserId = Number(body.user_id);
    const payPeriodStart = String(body.pay_period_start || "").trim();
    const payPeriodEnd = String(body.pay_period_end || "").trim();
    const payDate = String(body.pay_date || "").trim();
    const grossDollars = Number(body.gross_dollars || 0);
    const bonusDollars = Number(body.bonus_dollars || 0);
    const taxDollars = Number(body.tax_dollars || 0);
    const benefitsDollars = Number(body.benefits_dollars || 0);
    const paymentMethod = String(
      body.payment_method || "Direct Deposit •••• 4821"
    ).trim();
    const notes = String(body.notes || "").trim();

    if (!targetUserId || !payPeriodStart || !payPeriodEnd || !payDate) {
      return NextResponse.json(
        { error: "Employee and pay dates are required." },
        { status: 400 }
      );
    }
    if (grossDollars <= 0) {
      return NextResponse.json(
        { error: "Gross amount must be greater than 0." },
        { status: 400 }
      );
    }

    const grossCents = Math.round(grossDollars * 100);
    const bonusCents = Math.round(Math.max(0, bonusDollars) * 100);
    const taxCents = Math.round(Math.max(0, taxDollars) * 100);
    const benefitsCents = Math.round(Math.max(0, benefitsDollars) * 100);
    const netCents = grossCents + bonusCents - taxCents - benefitsCents;

    if (netCents < 0) {
      return NextResponse.json(
        { error: "Deductions cannot exceed total earnings." },
        { status: 400 }
      );
    }

    const receiptNumber = `PAY-${payDate.slice(0, 4)}-${Math.floor(
      1000 + Math.random() * 9000
    )}`;

    const db = getDb();
    const result = db
      .prepare(
        `INSERT INTO payment_receipts (
          user_id, receipt_number, pay_period_start, pay_period_end, pay_date,
          gross_amount, bonus_amount, tax_withheld, benefits_deduction, net_amount,
          status, payment_method, notes
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'paid', ?, ?)`
      )
      .run(
        targetUserId,
        receiptNumber,
        payPeriodStart,
        payPeriodEnd,
        payDate,
        grossCents,
        bonusCents,
        taxCents,
        benefitsCents,
        netCents,
        paymentMethod,
        notes || null
      );

    // Notify employee that a new receipt was published
    db.prepare(
      `INSERT INTO notifications (title, body, category, priority, author_id, target_user_id, pinned)
       VALUES (?, ?, 'payroll', 'normal', ?, ?, 0)`
    ).run(
      `New Payment Receipt Issued (${receiptNumber})`,
      `Your pay statement for ${payPeriodStart} to ${payPeriodEnd} is now available in Payment Receipts.`,
      user.id,
      targetUserId
    );

    const created = db
      .prepare(
        `SELECT r.*, u.full_name as employee_name, u.employee_code, u.title as employee_title, u.department as employee_department
         FROM payment_receipts r
         JOIN users u ON u.id = r.user_id
         WHERE r.id = ?`
      )
      .get(Number(result.lastInsertRowid));

    return NextResponse.json({ receipt: created }, { status: 201 });
  } catch (err) {
    console.error("Create receipt error:", err);
    return NextResponse.json(
      { error: "Failed to issue payment receipt." },
      { status: 500 }
    );
  }
}
