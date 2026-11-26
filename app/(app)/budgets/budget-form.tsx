"use client";

import { useActionState } from "react";
import { btnPrimary, card, input, label } from "@/lib/ui";
import type { BudgetActionState } from "./actions";

type CategoryOption = { id: string; nama: string; ikon: string };

type BudgetFormProps = {
  bulan: string;
  categoryId?: string | null;
  currentBatas?: number | null;
  categories?: CategoryOption[];
  action: (prev: BudgetActionState, formData: FormData) => Promise<BudgetActionState>;
};

export function BudgetOverallForm({
  bulan,
  currentBatas,
  action,
}: BudgetFormProps) {
  const [state, formAction, pending] = useActionState(action, undefined);

  return (
    <form action={formAction} className="flex flex-col gap-3 sm:flex-row sm:items-end">
      <input type="hidden" name="bulan" value={bulan} />
      <input type="hidden" name="category_id" value="" />

      <div className="flex-1 space-y-1.5">
        <label htmlFor="batas-overall" className={label}>
          Batas budget bulanan (Rp)
        </label>
        <input
          id="batas-overall"
          name="batas"
          type="number"
          min="1"
          step="any"
          required
          placeholder="Contoh: 1500000"
          defaultValue={currentBatas ?? ""}
          className={input}
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <button
          type="submit"
          disabled={pending}
          className={btnPrimary}
        >
          {pending ? "Menyimpan..." : currentBatas ? "Perbarui" : "Atur Batas"}
        </button>
        {state?.error && (
          <p className="text-xs text-red-600">{state.error}</p>
        )}
        {state?.success && (
          <p className="text-xs text-emerald-600">{state.success}</p>
        )}
      </div>
    </form>
  );
}

export function BudgetCategoryForm({
  bulan,
  categories,
  action,
}: BudgetFormProps) {
  const [state, formAction, pending] = useActionState(action, undefined);

  return (
    <form
      action={formAction}
      className={`${card} flex flex-col gap-3 p-4 sm:flex-row sm:items-end`}
    >
      <input type="hidden" name="bulan" value={bulan} />

      <div className="flex-1 space-y-1.5">
        <label htmlFor="cat-select" className={label}>
          Kategori
        </label>
        <select
          id="cat-select"
          name="category_id"
          required
          defaultValue=""
          className={input}
        >
          <option value="" disabled>Pilih kategori pengeluaran</option>
          {(categories ?? []).map((c) => (
            <option key={c.id} value={c.id}>
              {c.ikon} {c.nama}
            </option>
          ))}
        </select>
      </div>

      <div className="sm:w-48 space-y-1.5">
        <label htmlFor="batas-cat" className={label}>
          Batas (Rp)
        </label>
        <input
          id="batas-cat"
          name="batas"
          type="number"
          min="1"
          step="any"
          required
          placeholder="Contoh: 300000"
          className={input}
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <button
          type="submit"
          disabled={pending}
          className={btnPrimary}
        >
          {pending ? "Menyimpan..." : "Tambah / Perbarui"}
        </button>
        {state?.error && (
          <p className="text-xs text-red-600">{state.error}</p>
        )}
        {state?.success && (
          <p className="text-xs text-emerald-600">{state.success}</p>
        )}
      </div>
    </form>
  );
}
