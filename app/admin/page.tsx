import { verifyRole } from "@/lib/auth";
import AdminClient from "./AdminClient";
import AdminLogin from "./AdminLogin";

export default async function AdminPage() {
  if (!(await verifyRole("admin"))) return <AdminLogin />;
  return <AdminClient />;
}
