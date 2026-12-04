import Link from "next/link";
import {
  ArrowRight,
  Bell,
  CalendarDays,
  CheckCircle2,
  FileText,
  Lock,
  MessageSquareText,
  Printer,
  ShieldCheck,
  Sparkles,
  Users,
} from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";
import { getCurrentUser } from "@/lib/auth";

export default async function LandingPage() {
  const user = await getCurrentUser();

  return (
    <div className="min-h-screen bg-white text-slate-900 flex flex-col">
      {/* Navigation */}
      <header className="sticky top-0 z-30 bg-white/85 backdrop-blur-md border-b border-slate-200/80">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
          <Link href="/" className="focus:outline-none">
            <BrandLogo subtitle="Employee Portal" />
          </Link>

          <nav className="hidden md:flex items-center gap-8 text-sm font-medium text-slate-600">
            <a href="#modules" className="hover:text-slate-900 transition-colors">
              Core Modules
            </a>
            <a href="#workflows" className="hover:text-slate-900 transition-colors">
              Roles &amp; Workflows
            </a>
            <a href="#security" className="hover:text-slate-900 transition-colors">
              Trust &amp; Access
            </a>
          </nav>

          <div className="flex items-center gap-3">
            {user ? (
              <Link
                href="/dashboard"
                className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-indigo-700 transition-colors"
              >
                Open Dashboard
                <ArrowRight className="w-4 h-4" />
              </Link>
            ) : (
              <>
                <Link
                  href="/login"
                  className="text-sm font-medium text-slate-700 hover:text-slate-900 px-3 py-2 transition-colors"
                >
                  Sign in
                </Link>
                <Link
                  href="/login"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-slate-800 transition-colors"
                >
                  Launch Portal
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero Section */}
        <section className="relative overflow-hidden bg-gradient-to-b from-slate-50 via-white to-white pt-16 pb-20 lg:pt-24 lg:pb-28 border-b border-slate-100">
          <div className="max-w-6xl mx-auto px-6">
            <div className="grid lg:grid-cols-12 gap-12 items-center">
              <div className="lg:col-span-6 space-y-6">
                <div className="inline-flex items-center gap-2 rounded-full border border-indigo-200 bg-indigo-50/70 px-3 py-1 text-xs font-medium text-indigo-700">
                  <Sparkles className="w-3.5 h-3.5" />
                  Meridian Internal Workspace · 2026 Release
                </div>

                <h1 className="text-4xl sm:text-5xl font-semibold tracking-tight text-slate-900 leading-[1.12]">
                  One calm hub for every employee workflow.
                </h1>

                <p className="text-lg text-slate-600 leading-relaxed max-w-xl">
                  Access itemized payment receipts, prepare structured 1x1 check-ins
                  with manager feedback, schedule time off with team visibility, and
                  stay aligned with company announcements—without digging through
                  scattered tools.
                </p>

                <div className="flex flex-wrap items-center gap-3 pt-2">
                  <Link
                    href={user ? "/dashboard" : "/login"}
                    className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-5 py-3 text-sm font-semibold text-white shadow-sm shadow-indigo-600/20 hover:bg-indigo-700 transition-colors"
                  >
                    {user ? "Go to My Dashboard" : "Sign in to Portal"}
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                  <Link
                    href="/login"
                    className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50 hover:border-slate-300 transition-colors"
                  >
                    Try Demo Accounts
                  </Link>
                </div>

                <div className="pt-4 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs font-medium text-slate-500">
                  <span className="inline-flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    Printable PDF Pay Stubs
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    Employee &amp; Manager Roles
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    Real-Time PTO Balances
                  </span>
                </div>
              </div>

              {/* Product UI Preview Card */}
              <div className="lg:col-span-6">
                <div className="rounded-2xl border border-slate-200/90 bg-white shadow-xl shadow-slate-200/60 overflow-hidden">
                  {/* Mock browser bar */}
                  <div className="bg-slate-50 border-b border-slate-200 px-4 py-3 flex items-center justify-between">
                    <div className="flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-full bg-slate-300" />
                      <span className="w-2.5 h-2.5 rounded-full bg-slate-300" />
                      <span className="w-2.5 h-2.5 rounded-full bg-slate-300" />
                    </div>
                    <span className="text-[11px] font-medium text-slate-500 bg-white border border-slate-200 rounded-md px-3 py-0.5">
                      portal.meridian.co/dashboard
                    </span>
                    <span className="w-6" />
                  </div>

                  {/* Preview Content */}
                  <div className="p-5 bg-slate-50/50 space-y-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-xs font-medium text-slate-500">
                          Good morning, Elena
                        </p>
                        <p className="text-sm font-semibold text-slate-900">
                          Senior Product Designer · MRD-1042
                        </p>
                      </div>
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 border border-indigo-200 px-2.5 py-1 text-[11px] font-medium text-indigo-700">
                        <Bell className="w-3 h-3" />3 unread
                      </span>
                    </div>

                    {/* Mini KPI row */}
                    <div className="grid grid-cols-2 gap-3">
                      <div className="rounded-xl border border-slate-200 bg-white p-3.5">
                        <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
                          <span>Latest Net Pay</span>
                          <FileText className="w-3.5 h-3.5 text-indigo-600" />
                        </div>
                        <p className="text-lg font-semibold text-slate-900 tabular-nums">
                          $7,840.00
                        </p>
                        <p className="text-[11px] text-emerald-700 font-medium mt-0.5">
                          Paid Nov 30 · PAY-2026-1142
                        </p>
                      </div>

                      <div className="rounded-xl border border-slate-200 bg-white p-3.5">
                        <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
                          <span>PTO Remaining</span>
                          <CalendarDays className="w-3.5 h-3.5 text-indigo-600" />
                        </div>
                        <p className="text-lg font-semibold text-slate-900 tabular-nums">
                          9 days
                        </p>
                        <div className="w-full h-1.5 bg-slate-100 rounded-full mt-1.5 overflow-hidden">
                          <div className="h-full bg-indigo-600 rounded-full w-[55%]" />
                        </div>
                      </div>
                    </div>

                    {/* Mini 1x1 Feedback Preview */}
                    <div className="rounded-xl border border-slate-200 bg-white p-3.5 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold text-slate-900 flex items-center gap-1.5">
                          <MessageSquareText className="w-3.5 h-3.5 text-indigo-600" />
                          Recent 1x1 Feedback · Marcus Vance
                        </span>
                        <span className="text-[11px] text-slate-400">Nov 25</span>
                      </div>
                      <p className="text-xs text-slate-600 leading-relaxed">
                        &ldquo;Outstanding execution on Design System v3. Your migration
                        docs set a new bar for cross-functional communication.&rdquo;
                      </p>
                    </div>

                    {/* Mini Company Notice */}
                    <div className="rounded-xl border border-amber-200/80 bg-amber-50/70 px-3.5 py-2.5 flex items-start gap-2.5">
                      <Bell className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                      <div>
                        <p className="text-xs font-semibold text-amber-950">
                          Pinned: Winter Holiday Schedule &amp; Office Closures
                        </p>
                        <p className="text-[11px] text-amber-800/90 mt-0.5">
                          Submit year-end PTO requests by Dec 11 for coverage planning.
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Core Modules Section */}
        <section id="modules" className="py-20 lg:py-24 bg-white">
          <div className="max-w-6xl mx-auto px-6">
            <div className="max-w-2xl mb-14">
              <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600 mb-2">
                Core Modules
              </p>
              <h2 className="text-3xl font-semibold tracking-tight text-slate-900">
                Everything employees need, designed for clarity.
              </h2>
              <p className="text-slate-600 mt-3 text-base leading-relaxed">
                Four purpose-built modules connected to a single employee profile and
                notification stream.
              </p>
            </div>

            <div className="grid md:grid-cols-2 gap-6">
              {[
                {
                  icon: FileText,
                  title: "Payment Receipts & Statements",
                  description:
                    "Review complete pay history with itemized gross earnings, bonuses, taxes withheld, and benefits deductions. Open any statement in a clean printable receipt format for PDF export.",
                  highlights: [
                    "YTD gross, deductions, and net pay rollup",
                    "Print-optimized official receipt sheet",
                    "Managers can issue new statements with instant notice",
                  ],
                },
                {
                  icon: MessageSquareText,
                  title: "1x1 Logs & Structured Feedback",
                  description:
                    "Keep a continuous record of every 1x1 meeting with shared agendas, personal notes, sentiment check-ins, dedicated manager feedback, and interactive action items.",
                  highlights: [
                    "Trackable follow-up checklists persisted in real time",
                    "Clear separation between employee notes and feedback",
                    "Full history ready for quarterly performance reviews",
                  ],
                },
                {
                  icon: CalendarDays,
                  title: "Vacation & Time-Off Scheduling",
                  description:
                    "Submit vacation, sick, personal, or remote requests with automatic business-day calculation and balance checks alongside a shared team calendar.",
                  highlights: [
                    "Live PTO balance: annual, used, pending, and remaining",
                    "Interactive monthly team calendar to prevent overlaps",
                    "One-click manager approval workflow with notes",
                  ],
                },
                {
                  icon: Bell,
                  title: "Company Notifications & Feed",
                  description:
                    "Never miss payroll updates, policy changes, or holiday schedules. Pinned announcements, category filters, and unread counters keep everyone aligned.",
                  highlights: [
                    "Pinned priority announcements and category filtering",
                    "Automatic alerts for PTO decisions and new receipts",
                    "Manager publishing tools for company-wide updates",
                  ],
                },
              ].map((mod) => (
                <div
                  key={mod.title}
                  className="rounded-2xl border border-slate-200 bg-white p-7 hover:border-slate-300 hover:shadow-md hover:shadow-slate-200/50 transition-all"
                >
                  <div className="w-10 h-10 rounded-xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-600 mb-5">
                    <mod.icon className="w-5 h-5" />
                  </div>
                  <h3 className="text-lg font-semibold text-slate-900">
                    {mod.title}
                  </h3>
                  <p className="text-sm text-slate-600 leading-relaxed mt-2">
                    {mod.description}
                  </p>
                  <ul className="mt-5 space-y-2 border-t border-slate-100 pt-4">
                    {mod.highlights.map((item) => (
                      <li
                        key={item}
                        className="flex items-start gap-2 text-xs font-medium text-slate-700"
                      >
                        <CheckCircle2 className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Roles & Workflows */}
        <section
          id="workflows"
          className="py-20 bg-slate-50 border-y border-slate-200/80"
        >
          <div className="max-w-6xl mx-auto px-6">
            <div className="max-w-2xl mb-12">
              <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600 mb-2">
                Role-Based Experience
              </p>
              <h2 className="text-3xl font-semibold tracking-tight text-slate-900">
                Tailored for both employees and people managers.
              </h2>
            </div>

            <div className="grid md:grid-cols-2 gap-6">
              <div className="rounded-2xl bg-white border border-slate-200 p-7">
                <div className="inline-flex items-center gap-2 rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700 mb-4">
                  <Users className="w-3.5 h-3.5" />
                  Employee Self-Service
                </div>
                <h3 className="text-xl font-semibold text-slate-900">
                  Clear answers without filing HR tickets
                </h3>
                <p className="text-sm text-slate-600 mt-2 leading-relaxed">
                  Employees sign in to see their latest pay receipt, check remaining
                  PTO, prepare 1x1 agendas, and catch up on unread announcements in
                  seconds.
                </p>
                <div className="mt-6 grid grid-cols-2 gap-3 text-xs text-slate-700">
                  <div className="rounded-lg bg-slate-50 border border-slate-200/70 p-3 font-medium">
                    Print / save pay stubs
                  </div>
                  <div className="rounded-lg bg-slate-50 border border-slate-200/70 p-3 font-medium">
                    Submit &amp; cancel PTO
                  </div>
                  <div className="rounded-lg bg-slate-50 border border-slate-200/70 p-3 font-medium">
                    Log 1x1 notes &amp; tasks
                  </div>
                  <div className="rounded-lg bg-slate-50 border border-slate-200/70 p-3 font-medium">
                    Track unread notices
                  </div>
                </div>
              </div>

              <div className="rounded-2xl bg-slate-900 text-white p-7 border border-slate-800">
                <div className="inline-flex items-center gap-2 rounded-full bg-indigo-500/20 border border-indigo-400/30 px-3 py-1 text-xs font-semibold text-indigo-200 mb-4">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  Manager &amp; People Ops
                </div>
                <h3 className="text-xl font-semibold text-white">
                  Fast approvals and transparent communication
                </h3>
                <p className="text-sm text-slate-300 mt-2 leading-relaxed">
                  Managers unlock a dedicated approvals queue, direct-report 1x1
                  feedback tools, payroll receipt issuance, and company-wide
                  announcement publishing.
                </p>
                <div className="mt-6 grid grid-cols-2 gap-3 text-xs text-slate-200">
                  <div className="rounded-lg bg-white/5 border border-white/10 p-3 font-medium">
                    Approve or decline PTO
                  </div>
                  <div className="rounded-lg bg-white/5 border border-white/10 p-3 font-medium">
                    Write 1x1 feedback
                  </div>
                  <div className="rounded-lg bg-white/5 border border-white/10 p-3 font-medium">
                    Issue payment receipts
                  </div>
                  <div className="rounded-lg bg-white/5 border border-white/10 p-3 font-medium">
                    Pin company notices
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Security / Trust Strip */}
        <section id="security" className="py-16 bg-white">
          <div className="max-w-6xl mx-auto px-6">
            <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-8 md:p-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-8">
              <div className="space-y-2 max-w-xl">
                <div className="flex items-center gap-2 text-indigo-600 text-xs font-semibold uppercase tracking-wider">
                  <Lock className="w-4 h-4" />
                  Secure Session Architecture
                </div>
                <h3 className="text-2xl font-semibold text-slate-900">
                  Ready to explore the Meridian Portal?
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed">
                  Protected with scrypt password hashing, HTTP-only session cookies,
                  role-based API enforcement, and persistent SQLite storage. Sign in
                  with either the Employee or Manager demo account to test every
                  workflow.
                </p>
              </div>
              <div className="flex items-center gap-3 shrink-0">
                <Link
                  href={user ? "/dashboard" : "/login"}
                  className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-5 py-3 text-sm font-semibold text-white hover:bg-indigo-700 transition-colors shadow-sm"
                >
                  {user ? "Return to Dashboard" : "Sign in Now"}
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-200 bg-white py-8">
        <div className="max-w-6xl mx-auto px-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <div className="flex items-center gap-3">
            <BrandLogo size="sm" />
            <span className="text-slate-300">|</span>
            <span>Internal Company Portal</span>
          </div>
          <div className="flex items-center gap-5">
            <span className="inline-flex items-center gap-1">
              <Printer className="w-3.5 h-3.5" /> Printable Pay Statements
            </span>
            <span>© 2026 Meridian Technologies, Inc.</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
