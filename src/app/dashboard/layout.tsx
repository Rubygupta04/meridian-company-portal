import React from "react";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import {
  getPendingApprovalCount,
  getUnreadNotificationCount,
} from "@/lib/queries";
import { DashboardShell } from "@/components/DashboardShell";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }

  const unreadNotifications = getUnreadNotificationCount(user.id);
  const pendingApprovals = getPendingApprovalCount(user);

  return (
    <DashboardShell
      user={user}
      unreadNotifications={unreadNotifications}
      pendingApprovals={pendingApprovals}
    >
      {children}
    </DashboardShell>
  );
}
