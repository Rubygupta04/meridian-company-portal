export type UserRole = "employee" | "manager";

export interface User {
  id: number;
  email: string;
  full_name: string;
  role: UserRole;
  title: string;
  department: string;
  manager_id: number | null;
  avatar_initials: string;
  annual_pto_days: number;
  hire_date: string;
  employee_code: string;
}

export interface PaymentReceipt {
  id: number;
  user_id: number;
  employee_name?: string;
  employee_code?: string;
  employee_title?: string;
  employee_department?: string;
  receipt_number: string;
  pay_period_start: string;
  pay_period_end: string;
  pay_date: string;
  gross_amount: number; // cents
  bonus_amount: number; // cents
  tax_withheld: number; // cents
  benefits_deduction: number; // cents
  net_amount: number; // cents
  status: "paid" | "processing";
  payment_method: string;
  notes: string | null;
  created_at: string;
}

export interface ActionItem {
  id: string;
  text: string;
  done: boolean;
}

export type SentimentType = "energized" | "steady" | "needs_support";

export interface OneOnOneLog {
  id: number;
  employee_id: number;
  manager_id: number;
  employee_name?: string;
  employee_title?: string;
  employee_initials?: string;
  manager_name?: string;
  manager_initials?: string;
  meeting_date: string;
  title: string;
  agenda: string;
  employee_notes: string;
  manager_feedback: string;
  action_items: ActionItem[];
  sentiment: SentimentType;
  status: "scheduled" | "completed";
  created_at: string;
  updated_at: string;
}

export type VacationType = "vacation" | "sick" | "personal" | "remote";
export type VacationStatus = "pending" | "approved" | "rejected";

export interface VacationRequest {
  id: number;
  user_id: number;
  employee_name?: string;
  employee_title?: string;
  employee_department?: string;
  employee_initials?: string;
  type: VacationType;
  start_date: string;
  end_date: string;
  days_count: number;
  reason: string;
  status: VacationStatus;
  reviewer_id: number | null;
  reviewer_name?: string | null;
  reviewer_note: string | null;
  created_at: string;
  reviewed_at: string | null;
}

export type NotificationCategory =
  | "announcement"
  | "hr"
  | "payroll"
  | "policy"
  | "team";

export interface NotificationItem {
  id: number;
  title: string;
  body: string;
  category: NotificationCategory;
  priority: "normal" | "important";
  author_id: number;
  author_name?: string;
  author_title?: string;
  target_user_id: number | null;
  pinned: boolean;
  is_read: boolean;
  created_at: string;
}

export interface PtoBalance {
  annual: number;
  used: number;
  pending: number;
  remaining: number;
}
