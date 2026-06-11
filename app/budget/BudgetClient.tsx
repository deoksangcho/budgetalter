"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  BudgetItem,
  ChangeRequest,
  RequestType,
  TYPE_LABEL,
  STATUS_LABEL,
  fmt,
  signedAmount,
} from "@/lib/types";

type Props = {
  items: BudgetItem[];
  bizList: string[];
  name: string;
};

const STATUS_BADGE: Record<string, string> = {
  pending: "bg-amber-100 text-amber-800",
  approved: "bg-green-100 text-green-800",
  rejected: "bg-red-100 text-red-700",
};

export default function BudgetClient({ items, bizList, name }: Props) {
  const router = useRouter();
  const [selectedBiz, setSelectedBiz] = useState<string>(bizList[0] ?? "");
  const [search, setSearch] = useState("");
  const [myRequests, setMyRequests] = useState<ChangeRequest[]>([]);
  const [formItem, setFormItem] = useState<BudgetItem | null>(null); // 증액/감액 대상
  const [newFormBiz, setNewFormBiz] = useState<string | null>(null); // 신규 항목 대상 세부사업
  const [toast, setToast] = useState("");

  async function loadMine() {
    const res = await fetch("/api/requests");
    if (res.status === 401) {
      router.push("/");
      return;
    }
    const data = await res.json();
    if (res.ok) setMyRequests(data.requests);
  }

  useEffect(() => {
    loadMine();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function showToast(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(""), 3000);
  }

  const visibleItems = useMemo(() => {
    const q = search.trim();
    if (q) {
      return items.filter((i) =>
        [i.biz, i.sub, i.cost, i.detail].some((f) => f.includes(q))
      );
    }
    return items.filter((i) => i.biz === selectedBiz);
  }, [items, selectedBiz, search]);

  const requestedItemIds = useMemo(
    () => new Set(myRequests.filter((r) => r.item_id != null).map((r) => r.item_id)),
    [myRequests]
  );

  async function logout() {
    await fetch("/api/logout", { method: "POST" });
    router.push("/");
    router.refresh();
  }

  async function deleteRequest(id: number) {
    if (!confirm("이 요청을 삭제할까요?")) return;
    const res = await fetch(`/api/requests?id=${id}`, { method: "DELETE" });
    const data = await res.json();
    if (!res.ok) {
      showToast(data.error ?? "삭제에 실패했습니다.");
      return;
    }
    setMyRequests((prev) => prev.filter((r) => r.id !== id));
    showToast("삭제되었습니다.");
  }

  return (
    <div className="mx-auto w-full max-w-6xl p-4 pb-24">
      {/* 헤더 */}
      <header className="flex flex-wrap items-center justify-between gap-2 py-4">
        <div>
          <h1 className="text-lg font-bold">추경 예산 변경요청</h1>
          <p className="text-sm text-slate-500">
            담당 예산 항목을 찾아 증액·감액 요청을 등록해 주세요.
          </p>
        </div>
        <div className="flex items-center gap-3 text-sm">
          <span className="font-medium">{name} 선생님</span>
          <button
            onClick={logout}
            className="rounded-lg border border-slate-300 px-3 py-1.5 hover:bg-slate-100"
          >
            로그아웃
          </button>
        </div>
      </header>

      {/* 내 요청 목록 */}
      <section className="mb-6 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <h2 className="font-semibold">
          내 변경요청 <span className="text-blue-600">{myRequests.length}건</span>
        </h2>
        {myRequests.length === 0 ? (
          <p className="mt-2 text-sm text-slate-400">
            아직 등록한 요청이 없습니다. 아래에서 항목을 찾아 요청을 등록하세요.
          </p>
        ) : (
          <ul className="mt-3 divide-y divide-slate-100">
            {myRequests.map((r) => (
              <li key={r.id} className="flex flex-wrap items-center gap-2 py-2 text-sm">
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
                <span className="flex-1 min-w-48">
                  <span className="text-slate-400">{r.biz} &gt; </span>
                  {r.detail}
                </span>
                <span className="font-semibold tabular-nums">
                  {signedAmount(r) > 0 ? "+" : ""}
                  {fmt(signedAmount(r))}원
                </span>
                {r.status === "pending" && (
                  <button
                    onClick={() => deleteRequest(r.id)}
                    className="text-xs text-slate-400 hover:text-red-600"
                  >
                    삭제
                  </button>
                )}
                {r.admin_comment && (
                  <p className="w-full text-xs text-slate-500 pl-1">
                    💬 검토의견: {r.admin_comment}
                  </p>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* 세부사업 선택 + 검색 */}
      <section className="mb-4 flex flex-wrap items-center gap-2">
        <select
          value={selectedBiz}
          onChange={(e) => {
            setSelectedBiz(e.target.value);
            setSearch("");
          }}
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
        >
          {bizList.map((b) => (
            <option key={b} value={b}>
              {b}
            </option>
          ))}
        </select>
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="전체 항목 검색 (예: 급식, 도서)"
          className="flex-1 min-w-48 rounded-lg border border-slate-300 px-3 py-2 text-sm"
        />
        <button
          onClick={() => setNewFormBiz(selectedBiz)}
          className="rounded-lg bg-emerald-600 px-3 py-2 text-sm font-semibold text-white hover:bg-emerald-700"
        >
          + 신규 항목 요청
        </button>
      </section>

      {/* 예산 항목 테이블 */}
      <section className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
        <table className="w-full min-w-175 text-sm">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50 text-left text-xs text-slate-500">
              <th className="px-3 py-2.5 font-medium">세부항목</th>
              <th className="px-3 py-2.5 font-medium">산출내역</th>
              <th className="px-3 py-2.5 font-medium text-right">예산현액</th>
              <th className="px-3 py-2.5 font-medium text-right">집행액</th>
              <th className="px-3 py-2.5 font-medium text-right">잔액</th>
              <th className="px-3 py-2.5"></th>
            </tr>
          </thead>
          <tbody>
            {visibleItems.length === 0 && (
              <tr>
                <td colSpan={6} className="px-3 py-8 text-center text-slate-400">
                  표시할 항목이 없습니다.
                </td>
              </tr>
            )}
            {visibleItems.map((i) => (
              <tr key={i.id} className="border-b border-slate-100 hover:bg-blue-50/40">
                <td className="px-3 py-2">
                  {search && <div className="text-xs text-slate-400">{i.biz}</div>}
                  {i.sub}
                  <div className="text-xs text-slate-400">{i.cost}</div>
                </td>
                <td className="px-3 py-2">{i.detail}</td>
                <td className="px-3 py-2 text-right tabular-nums">{fmt(i.current)}</td>
                <td className="px-3 py-2 text-right tabular-nums text-slate-500">
                  {fmt(i.committed)}
                </td>
                <td className="px-3 py-2 text-right tabular-nums">{fmt(i.remaining)}</td>
                <td className="px-3 py-2 text-right">
                  <button
                    onClick={() => setFormItem(i)}
                    className={`rounded-lg px-2.5 py-1 text-xs font-semibold ${
                      requestedItemIds.has(i.id)
                        ? "bg-slate-100 text-slate-500 hover:bg-slate-200"
                        : "bg-blue-600 text-white hover:bg-blue-700"
                    }`}
                  >
                    {requestedItemIds.has(i.id) ? "요청됨 · 추가" : "변경요청"}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      {formItem && (
        <RequestModal
          item={formItem}
          onClose={() => setFormItem(null)}
          onDone={(r) => {
            setMyRequests((prev) => [r, ...prev]);
            setFormItem(null);
            showToast("변경요청이 등록되었습니다.");
          }}
        />
      )}
      {newFormBiz && (
        <NewItemModal
          biz={newFormBiz}
          bizList={bizList}
          onClose={() => setNewFormBiz(null)}
          onDone={(r) => {
            setMyRequests((prev) => [r, ...prev]);
            setNewFormBiz(null);
            showToast("신규 항목 요청이 등록되었습니다.");
          }}
        />
      )}

      {toast && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 rounded-full bg-slate-900 px-5 py-2.5 text-sm text-white shadow-lg">
          {toast}
        </div>
      )}
    </div>
  );
}

/* ---------- 증액/감액 요청 모달 ---------- */

function RequestModal({
  item,
  onClose,
  onDone,
}: {
  item: BudgetItem;
  onClose: () => void;
  onDone: (r: ChangeRequest) => void;
}) {
  const [type, setType] = useState<RequestType>("increase");
  const [amount, setAmount] = useState("");
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const num = Number(amount.replace(/[^\d]/g, "")) || 0;
  const after = item.current + (type === "decrease" ? -num : num);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          item_id: item.id,
          request_type: type,
          amount: num,
          reason,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "등록에 실패했습니다.");
        return;
      }
      onDone(data.request);
    } finally {
      setLoading(false);
    }
  }

  return (
    <Modal onClose={onClose} title="예산 변경요청">
      <div className="rounded-lg bg-slate-50 p-3 text-sm">
        <p className="text-xs text-slate-500">
          {item.biz} &gt; {item.sub} &gt; {item.cost}
        </p>
        <p className="mt-1 font-medium">{item.detail}</p>
        <p className="mt-1 text-slate-600">
          예산현액 <b className="tabular-nums">{fmt(item.current)}원</b> · 잔액{" "}
          <b className="tabular-nums">{fmt(item.remaining)}원</b>
        </p>
      </div>

      <form onSubmit={submit} className="mt-4 space-y-4">
        <div className="flex gap-2">
          {(["increase", "decrease"] as RequestType[]).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setType(t)}
              className={`flex-1 rounded-lg border py-2 text-sm font-semibold ${
                type === t
                  ? t === "increase"
                    ? "border-rose-500 bg-rose-50 text-rose-700"
                    : "border-sky-500 bg-sky-50 text-sky-700"
                  : "border-slate-300 text-slate-500"
              }`}
            >
              {TYPE_LABEL[t]}
            </button>
          ))}
        </div>

        <label className="block text-sm font-medium">
          {TYPE_LABEL[type]} 금액 (원)
          <input
            inputMode="numeric"
            value={num ? fmt(num) : ""}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="예: 500,000"
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 tabular-nums"
            required
          />
        </label>

        {num > 0 && (
          <p className="text-sm text-slate-600">
            반영 시 예산현액:{" "}
            <b className={`tabular-nums ${after < 0 ? "text-red-600" : ""}`}>
              {fmt(after)}원
            </b>
          </p>
        )}

        <label className="block text-sm font-medium">
          사유
          <textarea
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            rows={3}
            placeholder="변경이 필요한 사유를 구체적으로 적어 주세요."
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2"
            required
          />
        </label>

        {error && <p className="text-sm text-red-600">{error}</p>}

        <button
          type="submit"
          disabled={loading || num <= 0}
          className="w-full rounded-lg bg-blue-600 py-2.5 font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
        >
          {loading ? "등록 중..." : "변경요청 등록"}
        </button>
      </form>
    </Modal>
  );
}

/* ---------- 신규 항목 요청 모달 ---------- */

function NewItemModal({
  biz,
  bizList,
  onClose,
  onDone,
}: {
  biz: string;
  bizList: string[];
  onClose: () => void;
  onDone: (r: ChangeRequest) => void;
}) {
  const [form, setForm] = useState({ biz, sub: "", cost: "", detail: "", reason: "" });
  const [amount, setAmount] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const num = Number(amount.replace(/[^\d]/g, "")) || 0;

  function set<K extends keyof typeof form>(key: K, value: string) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, request_type: "new", amount: num }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "등록에 실패했습니다.");
        return;
      }
      onDone(data.request);
    } finally {
      setLoading(false);
    }
  }

  return (
    <Modal onClose={onClose} title="신규 예산 항목 요청">
      <form onSubmit={submit} className="space-y-4">
        <label className="block text-sm font-medium">
          세부사업
          <select
            value={form.biz}
            onChange={(e) => set("biz", e.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2"
          >
            {bizList.map((b) => (
              <option key={b} value={b}>
                {b}
              </option>
            ))}
          </select>
        </label>

        <label className="block text-sm font-medium">
          세부항목
          <input
            value={form.sub}
            onChange={(e) => set("sub", e.target.value)}
            placeholder="예: [초]신규 프로그램 운영"
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2"
            required
          />
        </label>

        <label className="block text-sm font-medium">
          산출내역 (항목명)
          <input
            value={form.detail}
            onChange={(e) => set("detail", e.target.value)}
            placeholder="예: 프로그램 운영 재료비"
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2"
            required
          />
        </label>

        <label className="block text-sm font-medium">
          필요 금액 (원)
          <input
            inputMode="numeric"
            value={num ? fmt(num) : ""}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="예: 1,000,000"
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 tabular-nums"
            required
          />
        </label>

        <label className="block text-sm font-medium">
          사유
          <textarea
            value={form.reason}
            onChange={(e) => set("reason", e.target.value)}
            rows={3}
            placeholder="신설이 필요한 사유와 산출 근거를 적어 주세요."
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2"
            required
          />
        </label>

        {error && <p className="text-sm text-red-600">{error}</p>}

        <button
          type="submit"
          disabled={loading || num <= 0}
          className="w-full rounded-lg bg-emerald-600 py-2.5 font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
        >
          {loading ? "등록 중..." : "신규 항목 요청 등록"}
        </button>
      </form>
    </Modal>
  );
}

/* ---------- 공용 모달 ---------- */

function Modal({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/40 p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-t-2xl sm:rounded-2xl bg-white p-5 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-base font-bold">{title}</h3>
          <button onClick={onClose} className="text-2xl leading-none text-slate-400 hover:text-slate-600">
            ×
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
