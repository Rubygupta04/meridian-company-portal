import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import {
  getPendingApprovalCount,
  getUnreadNotificationCount,
} from "@/lib/queries";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ user: null }, { status: 401 });
  }
  return NextResponse.json({
    user,
    unreadNotifications: getUnreadNotificationCount(user.id),
    pendingApprovals: getPendingApprovalCount(user),
  });
}
