"use client";

import { btnGhost, btnPrimary, card } from "@/lib/ui";
import Link from "next/link";

export default function AppError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="mx-auto max-w-xl p-6">
      <div className={`${card} space-y-4 p-6 text-center`}>
        <div className="mx-auto grid size-12 place-items-center rounded-2xl bg-red-50 text-2xl">
          ⚠️
        </div>
        <div className="space-y-1">
          <h1 className="text-lg font-semibold text-slate-900">
            Terjadi kesalahan saat memuat data
          </h1>
          <p className="text-sm text-slate-500">
            {error.message ||
              "Pastikan koneksi internet dan skema database Supabase sudah siap."}
          </p>
        </div>
        <div className="flex justify-center gap-2">
          <button type="button" onClick={reset} className={btnPrimary}>
            Coba lagi
          </button>
          <Link href="/dashboard" className={btnGhost}>
            Ke Dashboard
          </Link>
        </div>
      </div>
    </main>
  );
}
