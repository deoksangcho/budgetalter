import { redirect } from "next/navigation";
import { verifyRole } from "@/lib/auth";
import LoginForm from "./LoginForm";

export default async function Home() {
  if (await verifyRole("staff")) redirect("/budget");
  return <LoginForm />;
}
