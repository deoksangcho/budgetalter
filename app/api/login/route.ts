import { NextRequest, NextResponse } from "next/server";
import { checkPassword, tokenFor, Role } from "@/lib/auth";

const COOKIE_OPTS = {
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  path: "/",
  maxAge: 60 * 60 * 24 * 30, // 30일
};

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const role: Role = body?.role === "admin" ? "admin" : "staff";
  const pw = String(body?.password ?? "");
  const name = String(body?.name ?? "").trim();

  if (!checkPassword(role, pw)) {
    return NextResponse.json({ error: "비밀번호가 올바르지 않습니다." }, { status: 401 });
  }
  if (role === "staff" && !name) {
    return NextResponse.json({ error: "이름을 입력해 주세요." }, { status: 400 });
  }

  const res = NextResponse.json({ ok: true });
  res.cookies.set(`bt_${role}`, tokenFor(role), COOKIE_OPTS);
  if (role === "staff") {
    res.cookies.set("bt_name", encodeURIComponent(name), COOKIE_OPTS);
  }
  return res;
}
