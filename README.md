# Meridian Company Portal

A full-stack company portal with a landing page, role-based authentication, and employee/manager dashboard built with **Next.js (App Router)**, **TypeScript**, **Tailwind CSS**, and **SQLite** (`node:sqlite`).

## Features

- **Landing Page & Role-Based Login**: Public portal overview, `scrypt`-hashed credentials, HTTP-only SQLite sessions, and one-click demo logins for Employee and Manager accounts.
- **Employee & Manager Dashboard**: KPI cards for latest net pay, remaining PTO balance, 1x1 sessions, and unread company notices.
- **Payment Receipts**: YTD gross/deductions/net rollups, searchable statement history, itemized receipt detail view, printable/PDF pay stubs, and manager receipt issuance.
- **1x1 Logs & Feedback**: Master-detail meeting workspace with agendas, employee notes, check-in sentiment, manager feedback, and persistent interactive action item checklists.
- **Vacation Scheduling**: Live PTO balance tracker, interactive monthly team calendar, business-day request calculator, pending request cancellation, and a manager approvals queue.
- **Company Notifications**: Pinned announcements, category and unread filters, read/unread tracking, automatic workflow notifications, and manager publishing tools.

## Getting Started

Requires **Node.js 22.13+ / 24+** (uses built-in `node:sqlite`).

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). The SQLite database (`data/portal.db`) is automatically initialized and seeded on first run.

### Demo Accounts

| Role | Name | Email | Password |
| --- | --- | --- | --- |
| Employee | Elena Morales | `elena@meridian.co` | `password123` |
| Manager | Marcus Vance | `marcus@meridian.co` | `password123` |

## Scripts

- `npm run dev` — Start the development server
- `npm run build` — Build the production bundle
- `npm run start` — Start the production server
- `npm run typecheck` — Run TypeScript type checking
