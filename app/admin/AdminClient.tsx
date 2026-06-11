"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ChangeRequest,
  RequestStatus,
  TYPE_LABEL,
  STATUS_LABEL,
  fmt,
  signedAmount,
} from "@/lib/types";

const STATUS_BADGE: Record<string, string> = {
  pending: "bg-amber-100 text-amber-800",
  approved: "bg-green-100 text-green-800",
  rejected: "bg-red-100 text-red-700",
};

export default function AdminClient() {
  const router = useRouter();
  const [requests, setRequests] = useState<ChangeRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [bizFilter, setBizFilter] = useState<string>("all");
  const [comments, setComments] = useState<Record<number, string>>({});

  async function load() {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/requests");
      if (res.status === 401) {
        router.refresh();
        return;
      }
      const data = await res.json();
      if (res.ok) {
        setRequests(data.requests);
        const c: Record<number, string> = {};
        for (const r of data.requests as ChangeRequest[]) {
          c[r.id] = r.admin_comment ?? "";
        }
        setComments(c);
      }
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const bizOptions = useMemo(
    () => [...new Set(requests.map((r) => r.biz))],
    [requests]
  );

  const filtered = useMemo(
    () =>
      requests.filter(
        (r) =>
          (statusFilter === "all" || r.status === statusFilter) &&
          (bizFilter === "all" || r.biz === bizFilter)
      ),
    [requests, statusFilter, bizFilter]
  );

  const stats = useMemo(() => {
    const count = { pending: 0, approved: 0, rejected: 0 };
    let approvedSum = 0;
    for (const r of requests) {
      count[r.status]++;
      if (r.status === "approved") approvedSum += signedAmount(r);
    }
    return { count, approvedSum, total: requests.length };
  }, [requests]);

  async function decide(id: number, status: RequestStatus) {
    const res = await fetch("/api/admin/requests", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status, admin_comment: comments[id] || null }),
    });
    const data = await res.json();
    if (!res.ok) {
      alert(data.error ?? "처리에 실패했습니다.");
      return;
    }
    setRequests((prev) => prev.map((r) => (r.id === id ? data.request : r)));
  }

  async function logout() {
    await fetch("/api/logout", { method: "POST" });
    router.refresh();
  }

  return (
    <div className="mx-auto w-full max-w-7xl p-4 pb-16">
      <header className="flex flex-wrap items-center justify-between gap-2 py-4">
        <div>
          <h1 className="text-lg font-bold">변경요청 검토 (관리자)</h1>
          <p className="text-sm text-slate-500">
            담당자들이 제출한 예산 변경요청을 검토하고 반영 여부를 결정합니다.
          </p>
        </div>
        <div className="flex items-center gap-2 text-sm">
          <a
            href="/api/admin/export"
            className="rounded-lg bg-emerald-600 px-3 py-1.5 font-semibold text-white hover:bg-emerald-700"
          >
            CSV 다운로드
          </a>
          <button
            onClick={load}
            className="rounded-lg border border-slate-300 px-3 py-1.5 hover:bg-slate-100"
          >
            새로고침
          </button>
          <button
            onClick={logout}
            className="rounded-lg border border-slate-300 px-3 py-1.5 hover:bg-slate-100"
          >
            로그아웃
          </button>
        </div>
      </header>

      {/* 요약 카드 */}
      <section className="mb-5 grid grid-cols-2 gap-3 sm:grid-cols-5">
        <StatCard label="전체 요청" value={`${stats.total}건`} />
        <StatCard label="대기" value={`${stats.count.pending}건`} accent="text-amber-600" />
        <StatCard label="반영" value={`${stats.count.approved}건`} accent="text-green-600" />
        <StatCard label="미반영" value={`${stats.count.rejected}건`} accent="text-red-500" />
        <StatCard
          label="반영분 증감 합계"
          value={`${stats.approvedSum > 0 ? "+" : ""}${fmt(stats.approvedSum)}원`}
          accent={stats.approvedSum >= 0 ? "text-rose-600" : "text-sky-600"}
        />
      </section>

      {/* 필터 */}
      <section className="mb-4 flex flex-wrap gap-2 text-sm">
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-lg border border-slate-300 bg-white px-3 py-2"
        >
          <option value="all">전체 상태</option>
          <option value="pending">대기</option>
          <option value="approved">반영</option>
          <option value="rejected">미반영</option>
        </select>
        <select
          value={bizFilter}
          onChange={(e) => setBizFilter(e.target.value)}
          className="rounded-lg border border-slate-300 bg-white px-3 py-2"
        >
          <option value="all">전체 세부사업</option>
          {bizOptions.map((b) => (
            <option key={b} value={b}>
              {b}
            </option>
          ))}
        </select>
        <span className="self-center text-slate-500">{filtered.length}건 표시</span>
      </section>

      {/* 요청 카드 목록 */}
      {loading ? (
        <p className="py-12 text-center text-slate-400">불러오는 중...</p>
      ) : filtered.length === 0 ? (
        <p className="py-12 text-center text-slate-400">표시할 요청이 없습니다.</p>
      ) : (
        <ul className="space-y-3">
          {filtered.map((r) => (
            <li
              key={r.id}
              className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
            >
              <div className="flex flex-wrap items-center gap-2 text-sm">
                <span
                  className={`rounded-full px-2 py-0.5 text-xs font-semibold ${STATUS_BADGE[r.status]}`}
                >
                  {STATUS_LABEL[r.status]}
                </span>
                <span
                  className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                    r.request_type === "decrease"
                      ? "bg-sky-100 text-sky-800"
                      : "bg-rose-100 text-rose-800"
                  }`}
                >
                  {TYPE_LABEL[r.request_type]}
                </span>
                <span className="font-semibold">{r.requester}</span>
                <span className="text-xs text-slate-400">
                  {new Date(r.created_at).toLocaleString("ko-KR")}
                </span>
              </div>

              <p className="mt-2 text-xs text-slate-500">
                {r.biz} &gt; {r.sub}
                {r.cost ? ` > ${r.cost}` : ""}
              </p>
              <p className="font-medium">{r.detail}</p>

              <p className="mt-1 text-sm tabular-nums">
                {r.request_type === "new" ? (
                  <>
                    신규 편성 요청액 <b className="text-rose-600">{fmt(r.amount)}원</b>
                  </>
                ) : (
                  <>
                    현액 {fmt(r.current_amount)}원 →{" "}
                    <b
                      className={
                        r.request_type === "decrease" ? "text-sky-600" : "text-rose-600"
                      }
                    >
                      {fmt(r.current_amount + signedAmount(r))}원
                    </b>{" "}
                    ({signedAmount(r) > 0 ? "+" : ""}
                    {fmt(signedAmount(r))}원)
                  </>
                )}
              </p>

              <p className="mt-1 whitespace-pre-wrap rounded-lg bg-slate-50 p-2.5 text-sm text-slate-700">
                {r.reason}
              </p>

              <div className="mt-3 flex flex-wrap items-center gap-2">
                <input
                  value={comments[r.id] ?? ""}
                  onChange={(e) =>
                    setComments((c) => ({ ...c, [r.id]: e.target.value }))
                  }
                  placeholder="검토 의견 (선택)"
                  className="flex-1 min-w-52 rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
                />
                <button
                  onClick={() => decide(r.id, "approved")}
                  className="rounded-lg bg-green-600 px-3 py-1.5 text-sm font-semibold text-white hover:bg-green-700"
                >
                  반영
                </button>
                <button
                  onClick={() => decide(r.id, "rejected")}
                  className="rounded-lg bg-red-500 px-3 py-1.5 text-sm font-semibold text-white hover:bg-red-600"
                >
                  미반영
                </button>
                {r.status !== "pending" && (
                  <button
                    onClick={() => decide(r.id, "pending")}
                    className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm hover:bg-slate-100"
                  >
                    대기로 되돌리기
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function StatCard({
  label,
  value,
  accent = "",
}: {
  label: string;
  value: string;
  accent?: string;
}) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm">
      <p className="text-xs text-slate-500">{label}</p>
      <p className={`mt-1 text-lg font-bold tabular-nums ${accent}`}>{value}</p>
    </div>
  );
}
