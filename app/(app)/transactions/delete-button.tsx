"use client";

import { useState, useTransition } from "react";
import { deleteTransaction } from "./actions";

export function DeleteTransactionButton({
  id,
  redirectAfter = false,
  variant = "inline",
}: {
  id: string;
  redirectAfter?: boolean;
  variant?: "inline" | "button";
}) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function handleDelete() {
    if (!window.confirm("Yakin ingin menghapus transaksi ini?")) return;
    setError(null);
    startTransition(async () => {
      const res = await deleteTransaction(id, redirectAfter);
      if (res && "error" in res && res.error) {
        setError(res.error);
      }
    });
  }

  if (variant === "button") {
    return (
      <div className="space-y-2">
        <button
          type="button"
          onClick={handleDelete}
          disabled={pending}
          className="inline-flex w-full items-center justify-center rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-sm font-semibold text-red-700 transition hover:bg-red-100 disabled:opacity-60"
        >
          {pending ? "Menghapus..." : "Hapus Transaksi"}
        </button>
        {error && <p className="text-xs text-red-600">{error}</p>}
      </div>
    );
  }

  return (
    <button
      type="button"
      onClick={handleDelete}
      disabled={pending}
      className="text-sm text-red-500 transition hover:text-red-700 disabled:opacity-50"
      title={error ?? "Hapus transaksi"}
    >
      {pending ? "..." : "Hapus"}
    </button>
  );
}
