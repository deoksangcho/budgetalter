import { NextRequest, NextResponse } from "next/server";
import { verifyRole } from "@/lib/auth";
import { supabase } from "@/lib/supabase";

/** 전체 변경요청 목록 (관리자) */
export async function GET() {
  if (!(await verifyRole("admin"))) {
    return NextResponse.json({ error: "관리자 권한이 필요합니다." }, { status: 401 });
  }
  const { data, error } = await supabase()
    .from("change_requests")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ requests: data });
}

/** 상태 변경 / 관리자 의견 (관리자) */
export async function PATCH(req: NextRequest) {
  if (!(await verifyRole("admin"))) {
    return NextResponse.json({ error: "관리자 권한이 필요합니다." }, { status: 401 });
  }
  const body = await req.json().catch(() => null);
  const id = Number(body?.id);
  const status = String(body?.status ?? "");
  if (!Number.isFinite(id) || !["pending", "approved", "rejected"].includes(status)) {
    return NextResponse.json({ error: "잘못된 요청입니다." }, { status: 400 });
  }

  const { data, error } = await supabase()
    .from("change_requests")
    .update({
      status,
      admin_comment: body?.admin_comment != null ? String(body.admin_comment) : null,
      decided_at: status === "pending" ? null : new Date().toISOString(),
    })
    .eq("id", id)
    .select()
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ request: data });
}
