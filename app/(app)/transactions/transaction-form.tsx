"use client";

import { useActionState, useEffect, useRef } from "react";
import { btnPrimary, card, input, label } from "@/lib/ui";
import type { TransactionActionState } from "./actions";

export type CategoryOption = {
  id: string;
  nama: string;
  ikon: string;
  tipe: string;
};

type TransactionFormProps = {
  title?: string;
  categories: CategoryOption[];
  action: (
    prev: TransactionActionState,
    formData: FormData
  ) => Promise<TransactionActionState>;
  submitLabel: string;
  resetOnSuccess?: boolean;
  defaultValues: {
    category_id?: string;
    jumlah?: number | string;
    tanggal: string;
    catatan?: string;
  };
};

export function TransactionForm({
  title,
  categories,
  action,
  submitLabel,
  resetOnSuccess = false,
  defaultValues,
}: TransactionFormProps) {
  const [state, formAction, pending] = useActionState(action, undefined);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (resetOnSuccess && state?.success) {
      formRef.current?.reset();
    }
  }, [resetOnSuccess, state?.key, state?.success]);

  const expenseCats = categories.filter((c) => c.tipe === "expense");
  const incomeCats = categories.filter((c) => c.tipe === "income");

  return (
    <form
      ref={formRef}
      action={formAction}
      className={`${card} grid gap-4 p-5 sm:grid-cols-2`}
    >
      {title && (
        <h2 className="text-base font-semibold text-slate-900 sm:col-span-2">
          {title}
        </h2>
      )}

      <div className="space-y-1.5">
        <label htmlFor="category_id" className={label}>
          Kategori
        </label>
        <select
          id="category_id"
          name="category_id"
          required
          className={input}
          defaultValue={defaultValues.category_id ?? ""}
        >
          <option value="" disabled>
            Pilih kategori
          </option>
          <optgroup label="Pengeluaran">
            {expenseCats.map((c) => (
              <option key={c.id} value={c.id}>
                {c.ikon} {c.nama}
              </option>
            ))}
          </optgroup>
          <optgroup label="Pemasukan">
            {incomeCats.map((c) => (
              <option key={c.id} value={c.id}>
                {c.ikon} {c.nama}
              </option>
            ))}
          </optgroup>
        </select>
      </div>

      <div className="space-y-1.5">
        <label htmlFor="jumlah" className={label}>
          Nominal (Rp)
        </label>
        <input
          id="jumlah"
          name="jumlah"
          type="number"
          min="1"
          step="any"
          required
          placeholder="Contoh: 25000"
          defaultValue={defaultValues.jumlah ?? ""}
          className={input}
        />
      </div>

      <div className="space-y-1.5">
        <label htmlFor="tanggal" className={label}>
          Tanggal
        </label>
        <input
          id="tanggal"
          name="tanggal"
          type="date"
          required
          defaultValue={defaultValues.tanggal}
          className={input}
        />
      </div>

      <div className="space-y-1.5">
        <label htmlFor="catatan" className={label}>
          Catatan (opsional)
        </label>
        <input
          id="catatan"
          name="catatan"
          type="text"
          maxLength={200}
          placeholder="Mis. Makan siang di kantin"
          defaultValue={defaultValues.catatan ?? ""}
          className={input}
        />
      </div>

      {state?.error && (
        <p
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700 sm:col-span-2"
        >
          {state.error}
        </p>
      )}

      {state?.success && (
        <p className="rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-sm text-emerald-800 sm:col-span-2">
          {state.success}
        </p>
      )}

      <button
        type="submit"
        disabled={pending}
        className={`${btnPrimary} sm:col-span-2`}
      >
        {pending ? "Menyimpan..." : submitLabel}
      </button>
    </form>
  );
}
