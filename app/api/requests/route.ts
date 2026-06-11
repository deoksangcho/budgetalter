import { NextRequest, NextResponse } from "next/server";
import { verifyRole, getRequesterName } from "@/lib/auth";
import { supabase } from "@/lib/supabase";
import { getItem } from "@/lib/budget";

async function requireStaff() {
  if (!(await verifyRole("staff")) && !(await verifyRole("admin"))) return null;
  return (await getRequesterName()) ?? "";
}

/** 내 변경요청 목록 */
export async function GET() {
  const name = await requireStaff();
  if (name === null) return NextResponse.json({ error: "로그인이 필요합니다." }, { status: 401 });

  const { data, error } = await supabase()
    .from("change_requests")
    .select("*")
    .eq("requester", name)
    .order("created_at", { ascending: false });

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ requests: data });
}

/** 변경요청 등록 */
export async function POST(req: NextRequest) {
  const name = await requireStaff();
  if (name === null) return NextResponse.json({ error: "로그인이 필요합니다." }, { status: 401 });
  if (!name) return NextResponse.json({ error: "이름 정보가 없습니다. 다시 로그인해 주세요." }, { status: 400 });

  const body = await req.json().catch(() => null);
  if (!body) return NextResponse.json({ error: "잘못된 요청입니다." }, { status: 400 });

  const requestType = String(body.request_type ?? "");
  const amount = Math.floor(Number(body.amount));
  const reason = String(body.reason ?? "").trim();

  if (!["increase", "decrease", "new"].includes(requestType)) {
    return NextResponse.json({ error: "요청 구분이 올바르지 않습니다." }, { status: 400 });
  }
  if (!Number.isFinite(amount) || amount <= 0) {
    return NextResponse.json({ error: "금액은 1원 이상이어야 합니다." }, { status: 400 });
  }
  if (!reason) {
    return NextResponse.json({ error: "사유를 입력해 주세요." }, { status: 400 });
  }

  let row;
  if (requestType === "new") {
    const biz = String(body.biz ?? "").trim();
    const sub = String(body.sub ?? "").trim();
    const detail = String(body.detail ?? "").trim();
    if (!biz || !sub || !detail) {
      return NextResponse.json({ error: "세부사업, 세부항목, 산출내역을 모두 입력해 주세요." }, { status: 400 });
    }
    row = {
      item_id: null,
      biz,
      sub,
      cost: String(body.cost ?? "").trim() || null,
      detail,
      current_amount: 0,
      request_type: requestType,
      amount,
      reason,
      requester: name,
    };
  } else {
    const item = getItem(Number(body.item_id));
    if (!item) return NextResponse.json({ error: "예산 항목을 찾을 수 없습니다." }, { status: 400 });
    if (requestType === "decrease" && amount > item.current) {
      return NextResponse.json({ error: "감액 금액이 예산현액을 초과합니다." }, { status: 400 });
    }
    row = {
      item_id: item.id,
      biz: item.biz,
      sub: item.sub,
      cost: item.cost,
      detail: item.detail,
      current_amount: item.current,
      request_type: requestType,
      amount,
      reason,
      requester: name,
    };
  }

  const { data, error } = await supabase().from("change_requests").insert(row).select().single();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ request: data });
}

/** 본인 요청 삭제 (대기 상태만) */
export async function DELETE(req: NextRequest) {
  const name = await requireStaff();
  if (name === null) return NextResponse.json({ error: "로그인이 필요합니다." }, { status: 401 });

  const id = Number(new URL(req.url).searchParams.get("id"));
  if (!Number.isFinite(id)) return NextResponse.json({ error: "잘못된 요청입니다." }, { status: 400 });

  const { data, error } = await supabase()
    .from("change_requests")
    .delete()
    .eq("id", id)
    .eq("requester", name)
    .eq("status", "pending")
    .select();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  if (!data?.length) {
    return NextResponse.json({ error: "삭제할 수 없습니다. (이미 검토된 요청이거나 본인 요청이 아닙니다)" }, { status: 400 });
  }
  return NextResponse.json({ ok: true });
}
