"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function AdminLogin() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role: "admin", password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "로그인에 실패했습니다.");
        return;
      }
      router.refresh();
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="flex flex-1 items-center justify-center p-4">
      <form
        onSubmit={submit}
        className="w-full max-w-sm rounded-2xl bg-white p-8 shadow-lg border border-slate-200"
      >
        <h1 className="text-xl font-bold text-center">관리자 로그인</h1>
        <p className="mt-2 text-sm text-slate-500 text-center">
          변경요청 검토를 위한 관리자 비밀번호를 입력하세요.
        </p>

        <label className="mt-6 block text-sm font-medium">
          관리자 비밀번호
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
            required
          />
        </label>

        {error && <p className="mt-3 text-sm text-red-600">{error}</p>}

        <button
          type="submit"
          disabled={loading}
          className="mt-6 w-full rounded-lg bg-slate-800 py-2.5 font-semibold text-white hover:bg-slate-900 disabled:opacity-50"
        >
          {loading ? "확인 중..." : "로그인"}
        </button>

        <p className="mt-4 text-center text-xs text-slate-400">
          <a href="/" className="hover:underline">
            ← 담당자 페이지로
          </a>
        </p>
      </form>
    </main>
  );
}
