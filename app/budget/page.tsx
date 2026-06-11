import { redirect } from "next/navigation";
import { verifyRole, getRequesterName } from "@/lib/auth";
import { budgetItems, bizList } from "@/lib/budget";
import BudgetClient from "./BudgetClient";

export default async function BudgetPage() {
  if (!(await verifyRole("staff"))) redirect("/");
  const name = (await getRequesterName()) ?? "";
  return <BudgetClient items={budgetItems} bizList={bizList} name={name} />;
}
