export type BudgetItem = {
  id: number;
  biz: string; // 세부사업
  sub: string; // 세부항목
  cost: string; // 원가통계비목
  detail: string; // 산출내역
  budget: number; // 예산액
  current: number; // 예산현액
  committed: number; // 원인행위액
  paid: number; // 지급액
  remaining: number; // 예산잔액
};

export type RequestType = "increase" | "decrease" | "new";
export type RequestStatus = "pending" | "approved" | "rejected";

export type ChangeRequest = {
  id: number;
  item_id: number | null;
  biz: string;
  sub: string;
  cost: string | null;
  detail: string;
  current_amount: number;
  request_type: RequestType;
  amount: number;
  reason: string;
  requester: string;
  status: RequestStatus;
  admin_comment: string | null;
  created_at: string;
  decided_at: string | null;
};

export const TYPE_LABEL: Record<RequestType, string> = {
  increase: "증액",
  decrease: "감액",
  new: "신규",
};

export const STATUS_LABEL: Record<RequestStatus, string> = {
  pending: "대기",
  approved: "반영",
  rejected: "미반영",
};

export function fmt(n: number): string {
  return n.toLocaleString("ko-KR");
}

/** 요청이 반영될 경우의 부호 있는 증감액 */
export function signedAmount(r: { request_type: RequestType; amount: number }): number {
  return r.request_type === "decrease" ? -r.amount : r.amount;
}
