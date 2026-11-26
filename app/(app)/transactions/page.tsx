import Link from "next/link";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import {
  bulanIni,
  formatBulanLabel,
  formatTanggal,
  hariIni,
  isValidBulan,
  rentangBulan,
  rupiah,
} from "@/lib/format";
import { btnGhost, card, input } from "@/lib/ui";
import { addTransaction } from "./actions";
import { TransactionForm } from "./transaction-form";
import { DeleteTransactionButton } from "./delete-button";

type SearchParams = Promise<{
  bulan?: string;
  kategori?: string;
  tipe?: string;
}>;

async function TransactionsContent({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const params = await searchParams;
  const today = hariIni();
  const bulan = isValidBulan(params.bulan) ? params.bulan : bulanIni();
  const kategoriFilter = params.kategori?.trim() || "all";
  const tipeFilter =
    params.tipe === "income" || params.tipe === "expense" ? params.tipe : "all";

  const { start, next } = rentangBulan(bulan);

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const [{ data: categories }, { data: transactions }] = await Promise.all([
    supabase
      .from("categories")
      .select("id, nama, ikon, tipe")
      .order("tipe")
      .order("nama"),
    supabase
      .from("transactions")
      .select(
        "id, category_id, tipe, jumlah, catatan, tanggal, categories(nama, ikon)"
      )
      .gte("tanggal", start)
      .lt("tanggal", next)
      .order("tanggal", { ascending: false })
      .order("created_at", { ascending: false }),
  ]);

  const allInMonth = transactions ?? [];
  const income = allInMonth
    .filter((t) => t.tipe === "income")
    .reduce((s, t) => s + Number(t.jumlah), 0);
  const expense = allInMonth
    .filter((t) => t.tipe === "expense")
    .reduce((s, t) => s + Number(t.jumlah), 0);

  const filteredList = allInMonth.filter((t) => {
    if (kategoriFilter !== "all" && t.category_id !== kategoriFilter) {
      return false;
    }
    if (tipeFilter !== "all" && t.tipe !== tipeFilter) {
      return false;
    }
    return true;
  });

  const isFiltered = kategoriFilter !== "all" || tipeFilter !== "all";
  const filteredExpense = filteredList
    .filter((t) => t.tipe === "expense")
    .reduce((s, t) => s + Number(t.jumlah), 0);
  const filteredIncome = filteredList
    .filter((t) => t.tipe === "income")
    .reduce((s, t) => s + Number(t.jumlah), 0);

  const catList = categories ?? [];
  const expenseCats = catList.filter((c) => c.tipe === "expense");
  const incomeCats = catList.filter((c) => c.tipe === "income");

  return (
    <div className="space-y-6">
      {/* Ringkasan bulan aktif */}
      <section className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-2xl border border-emerald-200/70 bg-emerald-50 p-4">
          <p className="text-xs font-medium text-emerald-700/80">
            Pemasukan ({formatBulanLabel(bulan)})
          </p>
          <p className="mt-1 text-lg font-bold text-emerald-700">
            {rupiah(income)}
          </p>
        </div>
        <div className="rounded-2xl border border-red-200/70 bg-red-50 p-4">
          <p className="text-xs font-medium text-red-700/80">
            Pengeluaran ({formatBulanLabel(bulan)})
          </p>
          <p className="mt-1 text-lg font-bold text-red-600">
            {rupiah(expense)}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-xs font-medium text-slate-500">
            Selisih Bulan Ini
          </p>
          <p
            className={`mt-1 text-lg font-bold ${
              income - expense < 0 ? "text-red-600" : "text-slate-900"
            }`}
          >
            {rupiah(income - expense)}
          </p>
        </div>
      </section>

      {/* Form tambah transaksi */}
      <TransactionForm
        title="Tambah transaksi"
        categories={catList}
        action={addTransaction}
        submitLabel="Simpan Transaksi"
        resetOnSuccess
        defaultValues={{ tanggal: today }}
      />

      {/* Filter bulan, kategori, dan jenis */}
      <form
        method="GET"
        className={`${card} flex flex-col gap-3 p-4 sm:flex-row sm:items-end`}
      >
        <div className="flex-1 space-y-1">
          <label
            htmlFor="filter-bulan"
            className="text-xs font-medium text-slate-600"
          >
            Bulan
          </label>
          <input
            id="filter-bulan"
            type="month"
            name="bulan"
            defaultValue={bulan}
            className={input}
          />
        </div>

        <div className="flex-1 space-y-1">
          <label
            htmlFor="filter-kategori"
            className="text-xs font-medium text-slate-600"
          >
            Kategori
          </label>
          <select
            id="filter-kategori"
            name="kategori"
            defaultValue={kategoriFilter}
            className={input}
          >
            <option value="all">Semua kategori</option>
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

        <div className="sm:w-40 space-y-1">
          <label
            htmlFor="filter-tipe"
            className="text-xs font-medium text-slate-600"
          >
            Jenis
          </label>
          <select
            id="filter-tipe"
            name="tipe"
            defaultValue={tipeFilter}
            className={input}
          >
            <option value="all">Semua</option>
            <option value="expense">Pengeluaran</option>
            <option value="income">Pemasukan</option>
          </select>
        </div>

        <div className="flex gap-2">
          <button type="submit" className={btnGhost}>
            Terapkan
          </button>
          {isFiltered && (
            <Link href={`/transactions?bulan=${bulan}`} className={btnGhost}>
              Reset
            </Link>
          )}
        </div>
      </form>

      {/* Daftar transaksi */}
      <section className={card}>
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-4 py-3">
          <h2 className="font-semibold text-slate-900">
            Daftar transaksi ({filteredList.length})
          </h2>
          {isFiltered && filteredList.length > 0 && (
            <p className="text-xs text-slate-500">
              {filteredIncome > 0 && (
                <span className="mr-3 text-emerald-600">
                  +{rupiah(filteredIncome)}
                </span>
              )}
              {filteredExpense > 0 && (
                <span className="text-red-600">-{rupiah(filteredExpense)}</span>
              )}
            </p>
          )}
        </div>

        <div className="divide-y divide-slate-100">
          {filteredList.length === 0 && (
            <div className="p-8 text-center">
              <p className="text-sm font-medium text-slate-600">
                {isFiltered
                  ? "Tidak ada transaksi yang sesuai filter."
                  : `Belum ada transaksi di ${formatBulanLabel(bulan)}.`}
              </p>
              <p className="mt-1 text-xs text-slate-400">
                {isFiltered
                  ? "Coba ubah kategori atau pilih bulan lain."
                  : "Catat pemasukan atau pengeluaran pertamamu di form atas."}
              </p>
            </div>
          )}

          {filteredList.map((t) => {
            const cat = Array.isArray(t.categories)
              ? t.categories[0]
              : t.categories;
            return (
              <div
                key={t.id}
                className="flex items-center justify-between gap-3 p-4 transition hover:bg-slate-50/70"
              >
                <div className="min-w-0">
                  <p className="font-medium text-slate-900">
                    {cat?.ikon ?? "📌"} {cat?.nama ?? "Tanpa kategori"}
                  </p>
                  <p className="truncate text-xs text-slate-500">
                    {formatTanggal(t.tanggal)}
                    {t.catatan ? ` · ${t.catatan}` : ""}
                  </p>
                </div>

                <div className="flex shrink-0 items-center gap-3">
                  <span
                    className={
                      t.tipe === "income"
                        ? "font-semibold text-emerald-600"
                        : "font-semibold text-red-600"
                    }
                  >
                    {t.tipe === "income" ? "+" : "-"}
                    {rupiah(Number(t.jumlah))}
                  </span>
                  <Link
                    href={`/transactions/${t.id}/edit`}
                    className="text-sm text-slate-500 transition hover:text-emerald-600"
                  >
                    Edit
                  </Link>
                  <DeleteTransactionButton id={t.id} />
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}

export default function TransactionsPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  return (
    <main className="mx-auto max-w-4xl space-y-6 p-4 sm:p-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Transaksi</h1>
          <p className="text-sm text-slate-500">
            Catat, filter, ubah, atau hapus pemasukan &amp; pengeluaranmu.
          </p>
        </div>
        <Link
          href="/dashboard"
          className="text-sm font-medium text-emerald-600 hover:underline"
        >
          ← Dashboard
        </Link>
      </div>

      <Suspense
        fallback={
          <div className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-3">
              {[0, 1, 2].map((i) => (
                <div
                  key={i}
                  className="h-20 animate-pulse rounded-2xl border border-slate-200 bg-white"
                />
              ))}
            </div>
            <div className="h-56 animate-pulse rounded-2xl border border-slate-200 bg-white" />
          </div>
        }
      >
        <TransactionsContent searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
