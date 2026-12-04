import { getDb } from "./db";
import type {
  ActionItem,
  NotificationItem,
  OneOnOneLog,
  PaymentReceipt,
  PtoBalance,
  User,
  VacationRequest,
} from "./types";

function toPlain<T extends object>(row: T): T {
  return { ...row };
}

function toPlainList<T extends object>(rows: unknown[]): T[] {
  return (rows as T[]).map((r) => ({ ...r }));
}

export function getAllUsers(): User[] {
  const db = getDb();
  const rows = db
    .prepare(
      `SELECT id, email, full_name, role, title, department, manager_id, avatar_initials, annual_pto_days, hire_date, employee_code
       FROM users ORDER BY role DESC, full_name ASC`
    )
    .all();
  return toPlainList<User>(rows);
}

export function getPtoBalance(userId: number, annualPtoDays: number): PtoBalance {
  const db = getDb();
  const rows = db
    .prepare(
      `SELECT status, COALESCE(SUM(days_count), 0) as total
       FROM vacation_requests
       WHERE user_id = ? AND type != 'remote' AND status IN ('approved', 'pending')
       GROUP BY status`
    )
    .all(userId) as unknown as Array<{ status: string; total: number }>;

  let used = 0;
  let pending = 0;
  for (const r of rows) {
    if (r.status === "approved") used = Number(r.total);
    if (r.status === "pending") pending = Number(r.total);
  }
  const remaining = Math.max(0, annualPtoDays - used - pending);
  return { annual: annualPtoDays, used, pending, remaining };
}

export function getReceiptsForUser(
  user: User,
  scope: "mine" | "team" = "mine"
): PaymentReceipt[] {
  const db = getDb();
  if (scope === "team" && user.role === "manager") {
    const rows = db
      .prepare(
        `SELECT r.*, u.full_name as employee_name, u.employee_code, u.title as employee_title, u.department as employee_department
         FROM payment_receipts r
         JOIN users u ON u.id = r.user_id
         ORDER BY r.pay_date DESC, r.id DESC`
      )
      .all();
    return toPlainList<PaymentReceipt>(rows);
  }
  const rows = db
    .prepare(
      `SELECT r.*, u.full_name as employee_name, u.employee_code, u.title as employee_title, u.department as employee_department
       FROM payment_receipts r
       JOIN users u ON u.id = r.user_id
       WHERE r.user_id = ?
       ORDER BY r.pay_date DESC, r.id DESC`
    )
    .all(user.id);
  return toPlainList<PaymentReceipt>(rows);
}

export function getReceiptById(
  id: number,
  user: User
): PaymentReceipt | null {
  const db = getDb();
  const row = db
    .prepare(
      `SELECT r.*, u.full_name as employee_name, u.employee_code, u.title as employee_title, u.department as employee_department
       FROM payment_receipts r
       JOIN users u ON u.id = r.user_id
       WHERE r.id = ?`
    )
    .get(id) as unknown as PaymentReceipt | undefined;

  if (!row) return null;
  if (row.user_id !== user.id && user.role !== "manager") return null;
  return toPlain(row);
}

export function getOneOnOnesForUser(user: User): OneOnOneLog[] {
  const db = getDb();
  const sql =
    user.role === "manager"
      ? `SELECT l.*,
          e.full_name as employee_name, e.title as employee_title, e.avatar_initials as employee_initials,
          m.full_name as manager_name, m.avatar_initials as manager_initials
         FROM one_on_one_logs l
         JOIN users e ON e.id = l.employee_id
         JOIN users m ON m.id = l.manager_id
         WHERE l.manager_id = ? OR l.employee_id = ?
         ORDER BY l.meeting_date DESC, l.id DESC`
      : `SELECT l.*,
          e.full_name as employee_name, e.title as employee_title, e.avatar_initials as employee_initials,
          m.full_name as manager_name, m.avatar_initials as manager_initials
         FROM one_on_one_logs l
         JOIN users e ON e.id = l.employee_id
         JOIN users m ON m.id = l.manager_id
         WHERE l.employee_id = ?
         ORDER BY l.meeting_date DESC, l.id DESC`;

  const rows = (
    user.role === "manager"
      ? db.prepare(sql).all(user.id, user.id)
      : db.prepare(sql).all(user.id)
  ) as unknown as Array<Omit<OneOnOneLog, "action_items"> & { action_items: string }>;

  return rows.map((r) => {
    let parsed: ActionItem[] = [];
    try {
      parsed = JSON.parse(r.action_items || "[]");
    } catch {
      parsed = [];
    }
    return {
      ...r,
      action_items: parsed,
    };
  });
}

export function getVacations(user: User): {
  mine: VacationRequest[];
  team: VacationRequest[];
  pendingApprovals: VacationRequest[];
} {
  const db = getDb();
  const baseSql = `
    SELECT v.*,
      u.full_name as employee_name, u.title as employee_title, u.department as employee_department, u.avatar_initials as employee_initials,
      rev.full_name as reviewer_name
    FROM vacation_requests v
    JOIN users u ON u.id = v.user_id
    LEFT JOIN users rev ON rev.id = v.reviewer_id
  `;

  const mine = toPlainList<VacationRequest>(
    db
      .prepare(`${baseSql} WHERE v.user_id = ? ORDER BY v.start_date DESC, v.id DESC`)
      .all(user.id)
  );

  const team = toPlainList<VacationRequest>(
    db
      .prepare(
        `${baseSql} WHERE v.status IN ('approved', 'pending') ORDER BY v.start_date ASC`
      )
      .all()
  );

  const pendingApprovals =
    user.role === "manager"
      ? toPlainList<VacationRequest>(
          db
            .prepare(
              `${baseSql} WHERE v.status = 'pending' ORDER BY v.created_at ASC`
            )
            .all()
        )
      : [];

  return { mine, team, pendingApprovals };
}

export function getNotificationsForUser(userId: number): NotificationItem[] {
  const db = getDb();
  const rows = db
    .prepare(
      `SELECT n.*,
        a.full_name as author_name, a.title as author_title,
        CASE WHEN nr.user_id IS NOT NULL THEN 1 ELSE 0 END as is_read
       FROM notifications n
       JOIN users a ON a.id = n.author_id
       LEFT JOIN notification_reads nr
         ON nr.notification_id = n.id AND nr.user_id = ?
       WHERE n.target_user_id IS NULL OR n.target_user_id = ?
       ORDER BY n.pinned DESC, n.created_at DESC, n.id DESC`
    )
    .all(userId, userId) as unknown as Array<
    Omit<NotificationItem, "pinned" | "is_read"> & {
      pinned: number;
      is_read: number;
    }
  >;

  return rows.map((r) => ({
    ...r,
    pinned: Boolean(r.pinned),
    is_read: Boolean(r.is_read),
  }));
}

export function getUnreadNotificationCount(userId: number): number {
  const db = getDb();
  const row = db
    .prepare(
      `SELECT COUNT(*) as count
       FROM notifications n
       LEFT JOIN notification_reads nr
         ON nr.notification_id = n.id AND nr.user_id = ?
       WHERE (n.target_user_id IS NULL OR n.target_user_id = ?)
         AND nr.user_id IS NULL`
    )
    .get(userId, userId) as { count: number };
  return Number(row.count);
}

export function getPendingApprovalCount(user: User): number {
  if (user.role !== "manager") return 0;
  const db = getDb();
  const row = db
    .prepare(`SELECT COUNT(*) as count FROM vacation_requests WHERE status = 'pending'`)
    .get() as { count: number };
  return Number(row.count);
}
