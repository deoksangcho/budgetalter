import { createHash } from "crypto";
import { cookies } from "next/headers";

export type Role = "staff" | "admin";

function password(role: Role): string {
  const pw = role === "admin" ? process.env.ADMIN_PASSWORD : process.env.STAFF_PASSWORD;
  if (!pw) throw new Error(`${role === "admin" ? "ADMIN" : "STAFF"}_PASSWORD 환경변수가 설정되지 않았습니다.`);
  return pw;
}

export function tokenFor(role: Role): string {
  return createHash("sha256").update(`${role}:${password(role)}`).digest("hex");
}

export function checkPassword(role: Role, input: string): boolean {
  return input === password(role);
}

export async function verifyRole(role: Role): Promise<boolean> {
  const store = await cookies();
  const token = store.get(`bt_${role}`)?.value;
  return !!token && token === tokenFor(role);
}

export async function getRequesterName(): Promise<string | null> {
  const store = await cookies();
  const raw = store.get("bt_name")?.value;
  return raw ? decodeURIComponent(raw) : null;
}
