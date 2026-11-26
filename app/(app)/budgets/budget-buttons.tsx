"use client";

import { useTransition } from "react";
import { deleteBudget, copyPreviousMonthBudgets } from "./actions";

export function DeleteBudgetButton({ id }: { id: string }) {
  const [pending, startTransition] = useTransition();

  return (
    <button
      type="button"
      disabled={pending}
      onClick={() => {
        if (!window.confirm("Hapus aturan budget ini?")) return;
        startTransition(() => deleteBudget(id));
      }}
      className="text-xs text-red-500 transition hover:text-red-700 disabled:opacity-50"
    >
      {pending ? "..." : "Hapus"}
    </button>
  );
}

export function CopyPrevMonthButton({
  bulanTarget,
  bulanSumber,
}: {
  bulanTarget: string;
  bulanSumber: string;
}) {
  const [pending, startTransition] = useTransition();

  return (
    <button
      type="button"
      disabled={pending}
      onClick={() => {
        startTransition(async () => {
          await copyPreviousMonthBudgets(bulanTarget, bulanSumber);
        });
      }}
      className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 shadow-sm transition hover:bg-slate-50 disabled:opacity-60"
    >
      {pending ? "Menyalin..." : "📋 Salin budget bulan lalu"}
    </button>
  );
}
