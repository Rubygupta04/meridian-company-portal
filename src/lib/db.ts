import fs from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { hashPassword } from "./password";

const globalForDb = globalThis as unknown as {
  meridianDb?: DatabaseSync;
};

function getDbPath(): string {
  const dataDir = path.join(process.cwd(), "data");
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
  }
  return path.join(dataDir, "portal.db");
}

function initSchema(db: DatabaseSync): void {
  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      full_name TEXT NOT NULL,
      role TEXT NOT NULL CHECK (role IN ('employee', 'manager')),
      title TEXT NOT NULL,
      department TEXT NOT NULL,
      manager_id INTEGER REFERENCES users(id),
      avatar_initials TEXT NOT NULL,
      annual_pto_days INTEGER NOT NULL DEFAULT 20,
      hire_date TEXT NOT NULL,
      employee_code TEXT NOT NULL UNIQUE
    );

    CREATE TABLE IF NOT EXISTS sessions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      token TEXT NOT NULL UNIQUE,
      expires_at TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS payment_receipts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      receipt_number TEXT NOT NULL UNIQUE,
      pay_period_start TEXT NOT NULL,
      pay_period_end TEXT NOT NULL,
      pay_date TEXT NOT NULL,
      gross_amount INTEGER NOT NULL,
      bonus_amount INTEGER NOT NULL DEFAULT 0,
      tax_withheld INTEGER NOT NULL,
      benefits_deduction INTEGER NOT NULL,
      net_amount INTEGER NOT NULL,
      status TEXT NOT NULL CHECK (status IN ('paid', 'processing')) DEFAULT 'paid',
      payment_method TEXT NOT NULL,
      notes TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS one_on_one_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      employee_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      manager_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      meeting_date TEXT NOT NULL,
      title TEXT NOT NULL,
      agenda TEXT NOT NULL DEFAULT '',
      employee_notes TEXT NOT NULL DEFAULT '',
      manager_feedback TEXT NOT NULL DEFAULT '',
      action_items TEXT NOT NULL DEFAULT '[]',
      sentiment TEXT NOT NULL CHECK (sentiment IN ('energized', 'steady', 'needs_support')) DEFAULT 'steady',
      status TEXT NOT NULL CHECK (status IN ('scheduled', 'completed')) DEFAULT 'scheduled',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS vacation_requests (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      type TEXT NOT NULL CHECK (type IN ('vacation', 'sick', 'personal', 'remote')),
      start_date TEXT NOT NULL,
      end_date TEXT NOT NULL,
      days_count INTEGER NOT NULL,
      reason TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL CHECK (status IN ('pending', 'approved', 'rejected')) DEFAULT 'pending',
      reviewer_id INTEGER REFERENCES users(id),
      reviewer_note TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      reviewed_at TEXT
    );

    CREATE TABLE IF NOT EXISTS notifications (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      body TEXT NOT NULL,
      category TEXT NOT NULL CHECK (category IN ('announcement', 'hr', 'payroll', 'policy', 'team')),
      priority TEXT NOT NULL CHECK (priority IN ('normal', 'important')) DEFAULT 'normal',
      author_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      target_user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
      pinned INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS notification_reads (
      notification_id INTEGER NOT NULL REFERENCES notifications(id) ON DELETE CASCADE,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      read_at TEXT NOT NULL DEFAULT (datetime('now')),
      PRIMARY KEY (notification_id, user_id)
    );

    CREATE INDEX IF NOT EXISTS idx_sessions_token ON sessions(token);
    CREATE INDEX IF NOT EXISTS idx_receipts_user ON payment_receipts(user_id, pay_date DESC);
    CREATE INDEX IF NOT EXISTS idx_1on1_emp ON one_on_one_logs(employee_id, meeting_date DESC);
    CREATE INDEX IF NOT EXISTS idx_vacations_user ON vacation_requests(user_id, start_date DESC);
    CREATE INDEX IF NOT EXISTS idx_notifications_created ON notifications(created_at DESC);
  `);
}

function seedDatabase(db: DatabaseSync): void {
  const row = db.prepare("SELECT COUNT(*) as count FROM users").get() as {
    count: number;
  };
  if (row.count > 0) return;

  const defaultPasswordHash = hashPassword("password123");

  const insertUser = db.prepare(`
    INSERT INTO users (email, password_hash, full_name, role, title, department, manager_id, avatar_initials, annual_pto_days, hire_date, employee_code)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const marcus = insertUser.run(
    "marcus@meridian.co",
    defaultPasswordHash,
    "Marcus Vance",
    "manager",
    "VP of Engineering & People",
    "Operations & Engineering",
    null,
    "MV",
    25,
    "2021-03-15",
    "MRD-1001"
  );
  const marcusId = Number(marcus.lastInsertRowid);

  const elena = insertUser.run(
    "elena@meridian.co",
    defaultPasswordHash,
    "Elena Morales",
    "employee",
    "Senior Product Designer",
    "Product Design",
    marcusId,
    "EM",
    20,
    "2023-06-05",
    "MRD-1042"
  );
  const elenaId = Number(elena.lastInsertRowid);

  const david = insertUser.run(
    "david@meridian.co",
    defaultPasswordHash,
    "David Kim",
    "employee",
    "Staff Software Engineer",
    "Platform Engineering",
    marcusId,
    "DK",
    20,
    "2022-09-12",
    "MRD-1028"
  );
  const davidId = Number(david.lastInsertRowid);

  const priya = insertUser.run(
    "priya@meridian.co",
    defaultPasswordHash,
    "Priya Patel",
    "employee",
    "Lead Product Manager",
    "Product Strategy",
    marcusId,
    "PP",
    20,
    "2022-11-01",
    "MRD-1035"
  );
  const priyaId = Number(priya.lastInsertRowid);

  // Seed Payment Receipts
  const insertReceipt = db.prepare(`
    INSERT INTO payment_receipts (
      user_id, receipt_number, pay_period_start, pay_period_end, pay_date,
      gross_amount, bonus_amount, tax_withheld, benefits_deduction, net_amount,
      status, payment_method, notes
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const elenaReceipts = [
    ["PAY-2026-1142", "2026-11-01", "2026-11-30", "2026-11-30", 1125000, 0, 292500, 48500, 784000, "paid", "Direct Deposit •••• 4821", "November regular monthly payroll"],
    ["PAY-2026-1042", "2026-10-01", "2026-10-31", "2026-10-30", 1125000, 150000, 336500, 48500, 890000, "paid", "Direct Deposit •••• 4821", "Includes Q3 Design System launch bonus ($1,500)"],
    ["PAY-2026-0942", "2026-09-01", "2026-09-30", "2026-09-30", 1125000, 0, 292500, 48500, 784000, "paid", "Direct Deposit •••• 4821", "September regular monthly payroll"],
    ["PAY-2026-0842", "2026-08-01", "2026-08-31", "2026-08-31", 1125000, 0, 292500, 48500, 784000, "paid", "Direct Deposit •••• 4821", "August regular monthly payroll"],
    ["PAY-2026-0742", "2026-07-01", "2026-07-31", "2026-07-31", 1083333, 0, 281667, 48500, 753166, "paid", "Direct Deposit •••• 4821", "July payroll prior to annual merit adjustment"],
    ["PAY-2026-0642", "2026-06-01", "2026-06-30", "2026-06-30", 1083333, 0, 281667, 48500, 753166, "paid", "Direct Deposit •••• 4821", "June regular monthly payroll"],
  ] as const;

  for (const r of elenaReceipts) {
    insertReceipt.run(elenaId, ...r);
  }

  // Marcus receipts
  insertReceipt.run(
    marcusId,
    "PAY-2026-1101",
    "2026-11-01",
    "2026-11-30",
    "2026-11-30",
    1650000,
    0,
    462000,
    62000,
    1126000,
    "paid",
    "Direct Deposit •••• 9104",
    "November executive payroll"
  );
  insertReceipt.run(
    marcusId,
    "PAY-2026-1001",
    "2026-10-01",
    "2026-10-31",
    "2026-10-30",
    1650000,
    250000,
    532000,
    62000,
    1306000,
    "paid",
    "Direct Deposit •••• 9104",
    "Includes Q3 leadership milestone bonus"
  );

  // David & Priya recent receipts
  insertReceipt.run(
    davidId,
    "PAY-2026-1128",
    "2026-11-01",
    "2026-11-30",
    "2026-11-30",
    1375000,
    0,
    371250,
    52000,
    951750,
    "paid",
    "Direct Deposit •••• 3319",
    "November regular monthly payroll"
  );
  insertReceipt.run(
    priyaId,
    "PAY-2026-1135",
    "2026-11-01",
    "2026-11-30",
    "2026-11-30",
    1291667,
    0,
    348750,
    49500,
    893417,
    "paid",
    "Direct Deposit •••• 7742",
    "November regular monthly payroll"
  );

  // Seed 1x1 Logs & Feedback
  const insertOneOnOne = db.prepare(`
    INSERT INTO one_on_one_logs (
      employee_id, manager_id, meeting_date, title, agenda, employee_notes,
      manager_feedback, action_items, sentiment, status
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  insertOneOnOne.run(
    elenaId,
    marcusId,
    "2026-12-09",
    "Q1 Design Roadmap & Staff Designer Scope",
    "1. Review Q1 onboarding redesign priorities\n2. Discuss mentoring incoming product designer\n3. Align on holiday handoff coverage",
    "Prepared draft milestones for the onboarding redesign and listed two key usability metrics we want to move in Q1. Excited to pair with the new hire in January.",
    "",
    JSON.stringify([
      { id: "a1", text: "Share Q1 onboarding prototype deck before Tuesday", done: true },
      { id: "a2", text: "Draft 30-60-90 mentoring plan for new designer", done: false },
      { id: "a3", text: "Confirm holiday design review coverage with Priya", done: false },
    ]),
    "energized",
    "scheduled"
  );

  insertOneOnOne.run(
    elenaId,
    marcusId,
    "2026-11-25",
    "Design System v3 Retrospective & Career Growth",
    "1. Design System v3 adoption metrics\n2. Cross-team critique cadence\n3. Promotion readiness check-in",
    "Adoption hit 88% across web surfaces within 3 weeks of launch. Frontend engineers reported significantly fewer token inconsistencies. Would love more visibility into product strategy planning.",
    "Outstanding execution on Design System v3, Elena. Your Loom walkthroughs and clear migration docs set a new bar for cross-functional communication. For Q1, let's get you into the monthly product leadership review so you can shape roadmap direction earlier.",
    JSON.stringify([
      { id: "b1", text: "Add Elena to monthly Product Leadership Review invite", done: true },
      { id: "b2", text: "Publish accessibility contrast checklist in Notion", done: true },
      { id: "b3", text: "Write short case study for All-Hands demo", done: true },
    ]),
    "energized",
    "completed"
  );

  insertOneOnOne.run(
    elenaId,
    marcusId,
    "2026-11-11",
    "Sprint Workload Balance & Mobile Navigation",
    "1. Balancing billing redesign with mobile navigation fixes\n2. Research participant recruitment turnaround",
    "Felt slightly stretched juggling user interviews alongside the billing UI polish. Pausing exploratory work on settings helped keep delivery steady.",
    "Great call flagging scope early instead of burning late nights. Let's keep billing as the single P0 through Nov 20 and defer the secondary settings refresh to December. I'll also approve a research ops budget bump so recruiting doesn't sit on your plate.",
    JSON.stringify([
      { id: "c1", text: "Approve $1,200 user testing panel credit", done: true },
      { id: "c2", text: "Defer settings IA exploration to Sprint 49", done: true },
    ]),
    "steady",
    "completed"
  );

  insertOneOnOne.run(
    davidId,
    marcusId,
    "2026-11-26",
    "API Latency Reduction & On-Call Health",
    "1. p99 latency drop after query caching rollout\n2. Q4 on-call rotation fatigue check",
    "p99 dropped from 420ms to 115ms across core endpoints. On-call was much quieter this week—only one non-paging alert.",
    "Huge impact on customer reliability, David. Your methodical rollout and observability dashboards made the cutover seamless. Make sure to take a full disconnect during your December PTO.",
    JSON.stringify([
      { id: "d1", text: "Document runbook for cache invalidation edge cases", done: true },
      { id: "d2", text: "Hand off primary on-call shadow before Dec 14", done: false },
    ]),
    "energized",
    "completed"
  );

  insertOneOnOne.run(
    priyaId,
    marcusId,
    "2026-12-02",
    "Enterprise Launch Readiness & Customer Feedback",
    "1. Top 3 requests from design partners\n2. Alignment with Sales on Q1 packaging",
    "Design partners love the audit log export, but SSO setup documentation still causes friction during trials. Need engineering capacity for self-serve SAML setup.",
    "Sharp synthesis of partner feedback, Priya. Let's carve out 2 weeks in early January for self-serve SAML and partner with Elena on the setup wizard UX.",
    JSON.stringify([
      { id: "e1", text: "Write 1-pager spec for self-serve SAML wizard", done: false },
      { id: "e2", text: "Sync with David on identity provider testing sandbox", done: true },
    ]),
    "steady",
    "completed"
  );

  // Seed Vacation Requests
  const insertVacation = db.prepare(`
    INSERT INTO vacation_requests (
      user_id, type, start_date, end_date, days_count, reason, status, reviewer_id, reviewer_note, reviewed_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  // Elena's requests (7 days used, 4 days pending => 9 remaining out of 20)
  insertVacation.run(
    elenaId,
    "vacation",
    "2026-08-10",
    "2026-08-14",
    5,
    "Summer family trip to Oregon coast",
    "approved",
    marcusId,
    "Enjoy the coast, Elena! Coverage looks great.",
    "2026-07-22 14:15:00"
  );
  insertVacation.run(
    elenaId,
    "personal",
    "2026-10-12",
    "2026-10-13",
    2,
    "Home renovation inspection & personal errands",
    "approved",
    marcusId,
    "Approved—thanks for the heads up.",
    "2026-10-02 10:05:00"
  );
  insertVacation.run(
    elenaId,
    "vacation",
    "2026-12-21",
    "2026-12-24",
    4,
    "Year-end family holiday travel; Q1 onboarding docs will be handed off by Dec 18.",
    "pending",
    null,
    null,
    null
  );

  // Team members' requests for calendar visibility & manager approval queue
  insertVacation.run(
    davidId,
    "vacation",
    "2026-12-14",
    "2026-12-18",
    5,
    "Ski trip in Tahoe—on-call coverage confirmed with platform team",
    "approved",
    marcusId,
    "Approved! Have a great time on the slopes.",
    "2026-11-19 16:30:00"
  );
  insertVacation.run(
    priyaId,
    "personal",
    "2026-12-10",
    "2026-12-11",
    2,
    "Attending sister's graduation ceremony out of state",
    "pending",
    null,
    null,
    null
  );
  insertVacation.run(
    priyaId,
    "vacation",
    "2026-12-28",
    "2026-12-31",
    4,
    "New Year break with family",
    "approved",
    marcusId,
    "Approved—happy holidays!",
    "2026-11-28 09:45:00"
  );
  insertVacation.run(
    marcusId,
    "vacation",
    "2026-12-29",
    "2026-12-31",
    3,
    "Year-end recharge",
    "approved",
    marcusId,
    "Self-scheduled executive coverage",
    "2026-11-20 11:00:00"
  );

  // Seed Notifications
  const insertNotification = db.prepare(`
    INSERT INTO notifications (
      title, body, category, priority, author_id, target_user_id, pinned, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const n1 = insertNotification.run(
    "Winter Holiday Schedule & Office Closure Dates",
    "Meridian offices will close at 2:00 PM on Thursday, December 24 and remain closed on Friday, December 25 and Friday, January 1. Please submit any additional year-end PTO requests by December 11 so teams can finalize coverage plans.",
    "announcement",
    "important",
    marcusId,
    null,
    1,
    "2026-12-03 16:00:00"
  );

  insertNotification.run(
    "Q4 Performance Reflections & 2027 Goal Planning",
    "Self-reflections open Monday, December 7 and close Friday, December 18. Use your recent 1x1 logs to highlight key wins, cross-functional impact, and skills you want to build in 2027. Managers will hold calibration and feedback sessions in early January.",
    "hr",
    "important",
    marcusId,
    null,
    0,
    "2026-12-02 10:30:00"
  );

  insertNotification.run(
    "November Payment Receipts Are Now Available",
    "Your November 2026 pay statement and itemized tax/benefits receipt have been published under Payment Receipts. Direct deposits settled on November 30. Reach out to People Ops if you need an employment verification letter or W-2 address update.",
    "payroll",
    "normal",
    marcusId,
    null,
    0,
    "2026-11-30 13:00:00"
  );

  const n4 = insertNotification.run(
    "2027 Learning & Wellness Stipend Increased to $2,000",
    "Starting January 1, every full-time team member receives an increased $2,000 annual Learning & Wellness stipend (up from $1,500) covering courses, conferences, books, ergonomic gear, and fitness memberships.",
    "policy",
    "normal",
    marcusId,
    null,
    0,
    "2026-11-24 15:20:00"
  );

  const n5 = insertNotification.run(
    "Shoutout: Design System v3 Reaches 88% Production Adoption",
    "Big applause for Elena Morales and the Platform Engineering team for shipping Design System v3 ahead of schedule—cutting UI QA defects by 41% across our customer-facing apps.",
    "team",
    "normal",
    marcusId,
    null,
    0,
    "2026-11-21 17:10:00"
  );

  // Mark older notifications as read for Elena so unread badge shows realistic count (3 unread)
  const insertRead = db.prepare(`
    INSERT OR IGNORE INTO notification_reads (notification_id, user_id) VALUES (?, ?)
  `);
  insertRead.run(Number(n4.lastInsertRowid), elenaId);
  insertRead.run(Number(n5.lastInsertRowid), elenaId);
  insertRead.run(Number(n1.lastInsertRowid), marcusId);
  insertRead.run(Number(n4.lastInsertRowid), marcusId);
  insertRead.run(Number(n5.lastInsertRowid), marcusId);
}

export function getDb(): DatabaseSync {
  if (!globalForDb.meridianDb) {
    const db = new DatabaseSync(getDbPath());
    initSchema(db);
    seedDatabase(db);
    globalForDb.meridianDb = db;
  }
  return globalForDb.meridianDb;
}
