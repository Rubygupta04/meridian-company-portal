import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { getNotificationsForUser } from "@/lib/queries";
import { NotificationsClient } from "@/components/NotificationsClient";

export default async function NotificationsPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const notifications = getNotificationsForUser(user.id);

  return (
    <NotificationsClient
      user={user}
      initialNotifications={notifications}
    />
  );
}
