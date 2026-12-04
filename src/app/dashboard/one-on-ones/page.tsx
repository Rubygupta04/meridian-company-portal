import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { getAllUsers, getOneOnOnesForUser } from "@/lib/queries";
import { OneOnOnesClient } from "@/components/OneOnOnesClient";

export default async function OneOnOnesPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const logs = getOneOnOnesForUser(user);
  const employees = user.role === "manager" ? getAllUsers() : [user];

  return (
    <OneOnOnesClient
      user={user}
      initialLogs={logs}
      employees={employees}
    />
  );
}
