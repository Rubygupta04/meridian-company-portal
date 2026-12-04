import Link from "next/link";
import { redirect } from "next/navigation";
import {
  ArrowLeft,
  Bell,
  CalendarDays,
  FileText,
  MessageSquareText,
} from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";
import { LoginForm } from "@/components/LoginForm";
import { getCurrentUser } from "@/lib/auth";

export default async function LoginPage() {
  const user = await getCurrentUser();
  if (user) {
    redirect("/dashboard");
  }

  return (
    <div className="min-h-screen grid lg:grid-cols-12 bg-white">
      {/* Left Sign-in Column */}
      <div className="lg:col-span-6 flex flex-col justify-between p-6 sm:p-10 lg:p-14">
        <div className="flex items-center justify-between">
          <Link href="/">
            <BrandLogo subtitle="Employee Portal" />
          </Link>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-900 transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to home
          </Link>
        </div>

        <div className="w-full max-w-md mx-auto py-12">
          <div className="mb-7">
            <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
              Sign in to Meridian
            </h1>
            <p className="text-sm text-slate-600 mt-1.5">
              Access your payment receipts, 1x1 check-ins, time off, and company
              updates.
            </p>
          </div>

          <LoginForm />
        </div>

        <p className="text-xs text-slate-400">
          Need account help? Contact People Ops at people@meridian.co
        </p>
      </div>

      {/* Right Brand Showcase Column */}
      <div className="hidden lg:flex lg:col-span-6 bg-slate-900 text-white p-14 flex-col justify-between relative overflow-hidden">
        <div
          className="absolute inset-0 opacity-20 pointer-events-none"
          style={{
            backgroundImage:
              "radial-gradient(circle at 25% 20%, #6366f1 0%, transparent 45%), radial-gradient(circle at 80% 80%, #4f46e5 0%, transparent 40%)",
          }}
        />

        <div className="relative z-10">
          <span className="inline-flex items-center rounded-full border border-white/15 bg-white/5 px-3 py-1 text-xs font-medium text-indigo-200">
            Meridian Internal Platform
          </span>
        </div>

        <div className="relative z-10 space-y-8 max-w-lg">
          <h2 className="text-3xl font-semibold tracking-tight leading-snug">
            Transparent pay, constructive growth, and stress-free time off—in one
            place.
          </h2>

          <div className="grid gap-4">
            {[
              {
                icon: FileText,
                title: "Itemized Payment Receipts",
                desc: "View monthly pay stubs, tax withholdings, bonuses, and print official copies anytime.",
              },
              {
                icon: MessageSquareText,
                title: "1x1 Logs & Manager Feedback",
                desc: "Document agendas, track action items, and review coaching feedback across quarters.",
              },
              {
                icon: CalendarDays,
                title: "Vacation & Team Calendar",
                desc: "Check PTO balances, request time off, and spot team overlaps before booking.",
              },
              {
                icon: Bell,
                title: "Company Notifications",
                desc: "Stay up to date with pinned HR policies, payroll alerts, and team announcements.",
              },
            ].map((item) => (
              <div
                key={item.title}
                className="flex items-start gap-3.5 rounded-xl bg-white/[0.04] border border-white/10 p-4"
              >
                <div className="w-9 h-9 rounded-lg bg-indigo-500/20 border border-indigo-400/20 flex items-center justify-center text-indigo-300 shrink-0">
                  <item.icon className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-white">
                    {item.title}
                  </h3>
                  <p className="text-xs text-slate-300 mt-0.5 leading-relaxed">
                    {item.desc}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="relative z-10 text-xs text-slate-400 flex items-center justify-between border-t border-white/10 pt-6">
          <span>Meridian Technologies, Inc.</span>
          <span>SQLite Persistent Session Auth</span>
        </div>
      </div>
    </div>
  );
}
