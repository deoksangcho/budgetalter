import { NextResponse } from "next/server";
import { verifyRole } from "@/lib/auth";
import { supabase } from "@/lib/supabase";
import { ChangeRequest, TYPE_LABEL, STATUS_LABEL, signedAmount } from "@/lib/types";

function csvCell(v: unknown): string {
  const s = String(v ?? "");
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

/** 변경요청 전체 CSV 다운로드 (관리자, 엑셀 호환 BOM 포함) */
export async function GET() {
  if (!(await verifyRole("admin"))) {
    return NextResponse.json({ error: "관리자 권한이 필요합니다." }, { status: 401 });
  }
  const { data, error } = await supabase()
    .from("change_requests")
    .select("*")
    .order("biz", { ascending: true })
    .order("created_at", { ascending: true });
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  const header = [
    "번호", "세부사업", "세부항목", "원가통계비목", "산출내역",
    "예산현액", "구분", "요청 증감액", "반영시 금액",
    "사유", "작성자", "상태", "관리자 의견", "작성일",
  ];
  const lines = [header.join(",")];

  for (const r of (data ?? []) as ChangeRequest[]) {
    const signed = signedAmount(r);
    lines.push(
      [
        r.id, r.biz, r.sub, r.cost ?? "", r.detail,
        r.current_amount, TYPE_LABEL[r.request_type], signed, r.current_amount + signed,
        r.reason, r.requester, STATUS_LABEL[r.status], r.admin_comment ?? "",
        new Date(r.created_at).toLocaleString("ko-KR"),
      ].map(csvCell).join(",")
    );
  }

  const csv = "﻿" + lines.join("\r\n");
  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="change_requests_${new Date().toISOString().slice(0, 10)}.csv"`,
    },
  });
}
