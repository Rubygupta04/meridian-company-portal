import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { getAllUsers, getReceiptsForUser } from "@/lib/queries";
import { ReceiptsClient } from "@/components/ReceiptsClient";

export default async function ReceiptsPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const mine = getReceiptsForUser(user, "mine");
  const team =
    user.role === "manager" ? getReceiptsForUser(user, "team") : [];
  const employees = user.role === "manager" ? getAllUsers() : [user];

  return (
    <ReceiptsClient
      user={user}
      initialMine={mine}
      initialTeam={team}
      employees={employees}
    />
  );
}
