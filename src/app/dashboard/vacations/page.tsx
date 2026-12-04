import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { getPtoBalance, getVacations } from "@/lib/queries";
import { VacationsClient } from "@/components/VacationsClient";

export default async function VacationsPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const resolvedParams = await searchParams;
  const defaultTab =
    resolvedParams.tab === "approvals" ? "approvals" : "schedule";

  const vacations = getVacations(user);
  const balance = getPtoBalance(user.id, user.annual_pto_days);

  return (
    <VacationsClient
      user={user}
      initialMine={vacations.mine}
      initialTeam={vacations.team}
      initialPending={vacations.pendingApprovals}
      initialBalance={balance}
      defaultTab={defaultTab}
    />
  );
}
