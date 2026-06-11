import { NextResponse } from "next/server";

export async function POST() {
  const res = NextResponse.json({ ok: true });
  for (const name of ["bt_staff", "bt_admin", "bt_name"]) {
    res.cookies.set(name, "", { path: "/", maxAge: 0 });
  }
  return res;
}
