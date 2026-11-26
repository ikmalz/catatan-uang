import Link from "next/link";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import {
  bulanIni,
  formatBulanLabel,
  formatTanggal,
  rupiah,
  NAMA_BULAN_SINGKAT,
} from "@/lib/format";
import { card } from "@/lib/ui";
import { CategoryChart, TrendChart } from "./charts";


// ─────────────────────────────────────────────────────────────────────────────
// Server component: semua data di dalam Suspense agar kompatibel cacheComponents
// ─────────────────────────────────────────────────────────────────────────────
async function DashboardContent() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const bulan = bulanIni();
  const [y, m] = bulan.split("-").map(Number);

  // 6 bulan terakhir
  const months = Array.from({ length: 6 }, (_, i) => {
    const d = new Date(Date.UTC(y, m - 1 - (5 - i), 1));
    return d.toISOString().slice(0, 7);
  });
  const start6mo = `${months[0]}-01`;
  const endBulanIni = new Date(Date.UTC(y, m, 1)).toISOString().slice(0, 10);

  const [
    { data: profile },
    { data: rows6mo },
    { data: balanceRows },
    { data: budgets },
  ] = await Promise.all([
    supabase.from("profiles").select("nama").eq("id", user.id).single(),

    // Transaksi 6 bulan untuk trend + grafik kategori bulan ini
    supabase
      .from("transactions")
      .select("tipe, jumlah, tanggal, category_id, categories(nama, ikon)")
      .gte("tanggal", start6mo)
      .lt("tanggal", endBulanIni)
      .order("tanggal", { ascending: false })
      .order("created_at", { ascending: false }),

    // Semua transaksi untuk total saldo
    supabase
      .from("transactions")
      .select("tipe, jumlah")
      .eq("user_id", user.id),

    // Budget bulan ini
    supabase
      .from("budgets")
      .select("id, category_id, batas")
      .eq("user_id", user.id)
      .eq("bulan", bulan),
  ]);

  const transactions = rows6mo ?? [];
  const allTransactions = balanceRows ?? [];
  const budgetList = budgets ?? [];

  // Saldo keseluruhan
  const totalIncome = allTransactions
    .filter((t) => t.tipe === "income")
    .reduce((s, t) => s + Number(t.jumlah), 0);
  const totalExpense = allTransactions
    .filter((t) => t.tipe === "expense")
    .reduce((s, t) => s + Number(t.jumlah), 0);
  const saldoTotal = totalIncome - totalExpense;

  // Ringkasan bulan ini
  const bulanIniTx = transactions.filter((t) =>
    t.tanggal.startsWith(bulan)
  );
  const incomeBulanIni = bulanIniTx
    .filter((t) => t.tipe === "income")
    .reduce((s, t) => s + Number(t.jumlah), 0);
  const expenseBulanIni = bulanIniTx
    .filter((t) => t.tipe === "expense")
    .reduce((s, t) => s + Number(t.jumlah), 0);
  const selisihBulanIni = incomeBulanIni - expenseBulanIni;

  // Trend 6 bulan
  const trend = months.map((key) => {
    const inMonth = transactions.filter((t) => t.tanggal.startsWith(key));
    const sum = (tipe: string) =>
      inMonth
        .filter((t) => t.tipe === tipe)
        .reduce((s, t) => s + Number(t.jumlah), 0);
    return {
      bulan: NAMA_BULAN_SINGKAT[Number(key.slice(5, 7)) - 1],
      pemasukan: sum("income"),
      pengeluaran: sum("expense"),
    };
  });

  // Pengeluaran per kategori (bulan ini)
  const perKategori = new Map<string, { total: number; ikon: string }>();
  bulanIniTx
    .filter((t) => t.tipe === "expense")
    .forEach((t) => {
      const cat = Array.isArray(t.categories) ? t.categories[0] : t.categories;
      const nama = cat?.nama ?? "Tanpa kategori";
      const ikon = cat?.ikon ?? "📌";
      const prev = perKategori.get(nama) ?? { total: 0, ikon };
      perKategori.set(nama, { total: prev.total + Number(t.jumlah), ikon });
    });
  const categoryData = [...perKategori.entries()]
    .map(([nama, v]) => ({ nama, total: v.total }))
    .sort((a, b) => b.total - a.total);

  // Budget bulanan keseluruhan
  const overallBudget = budgetList.find((b) => b.category_id === null);
  const overallPct = overallBudget
    ? Math.round((expenseBulanIni / Number(overallBudget.batas)) * 100)
    : null;

  // Pengeluaran per category_id (untuk budget alert)
  const expensePerCatId = new Map<string, number>();
  bulanIniTx
    .filter((t) => t.tipe === "expense" && t.category_id)
    .forEach((t) => {
      expensePerCatId.set(
        t.category_id!,
        (expensePerCatId.get(t.category_id!) ?? 0) + Number(t.jumlah)
      );
    });

  // Budget per kategori dengan masalah (>= 80%)
  const catBudgetAlerts = budgetList
    .filter((b) => b.category_id !== null)
    .map((b) => {
      const terpakai = expensePerCatId.get(b.category_id!) ?? 0;
      const pct = Math.round((terpakai / Number(b.batas)) * 100);
      return { ...b, terpakai, pct };
    })
    .filter((b) => b.pct >= 80)
    .sort((a, b) => b.pct - a.pct);

  // 5 transaksi terbaru
  const recent = transactions.slice(0, 5);

  return (
    <>
      {/* ── Header Sapaan ── */}
      <header className="flex items-end justify-between gap-3">
        <div>
          <p className="text-sm text-slate-500">
            {formatBulanLabel(bulan)}
          </p>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
            Halo, {profile?.nama ?? user.email?.split("@")[0]} 👋
          </h1>
        </div>
        <Link
          href="/transactions"
          className="shrink-0 rounded-xl bg-emerald-600 px-3.5 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700"
        >
          + Transaksi
        </Link>
      </header>

      {/* ── Kartu Saldo Total + Ringkasan Bulan Ini ── */}
      <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {/* Saldo Total */}
        <div
          className={`${card} col-span-full lg:col-span-1 flex flex-col gap-1 p-5`}
        >
          <p className="text-xs font-medium text-slate-500">Saldo Total</p>
          <p
            className={`text-2xl font-bold ${
              saldoTotal < 0 ? "text-red-600" : "text-slate-900"
            }`}
          >
            {rupiah(saldoTotal)}
          </p>
          <p className="text-xs text-slate-400">
            Total pemasukan − pengeluaran
          </p>
        </div>

        <div className="rounded-2xl border border-emerald-200/70 bg-emerald-50 p-4">
          <p className="text-xs font-medium text-emerald-700/80">
            Pemasukan Bulan Ini
          </p>
          <p className="mt-1 text-xl font-bold text-emerald-700">
            {rupiah(incomeBulanIni)}
          </p>
        </div>

        <div className="rounded-2xl border border-red-200/70 bg-red-50 p-4">
          <p className="text-xs font-medium text-red-700/80">
            Pengeluaran Bulan Ini
          </p>
          <p className="mt-1 text-xl font-bold text-red-600">
            {rupiah(expenseBulanIni)}
          </p>
        </div>

        <div className={`${card} p-4`}>
          <p className="text-xs font-medium text-slate-500">
            Selisih Bulan Ini
          </p>
          <p
            className={`mt-1 text-xl font-bold ${
              selisihBulanIni < 0 ? "text-red-600" : "text-slate-900"
            }`}
          >
            {rupiah(selisihBulanIni)}
          </p>
        </div>
      </section>

      {/* ── Widget Budget ── */}
      {(overallBudget || catBudgetAlerts.length > 0) && (
        <section className={`${card} p-5`}>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-semibold text-slate-900">Budget Bulan Ini</h2>
            <Link
              href="/budgets"
              className="text-sm text-emerald-600 hover:underline"
            >
              Kelola budget →
            </Link>
          </div>

          {/* Progress keseluruhan */}
          {overallBudget && overallPct !== null && (
            <div className="mb-4 space-y-1.5">
              <div className="flex justify-between text-sm">
                <span className="text-slate-600">
                  Total:{" "}
                  <span className="font-semibold">
                    {rupiah(expenseBulanIni)}
                  </span>{" "}
                  dari{" "}
                  <span className="font-semibold">
                    {rupiah(Number(overallBudget.batas))}
                  </span>
                </span>
                <span
                  className={
                    overallPct >= 100
                      ? "text-sm font-bold text-red-600"
                      : overallPct >= 80
                      ? "text-sm font-bold text-amber-600"
                      : "text-sm font-semibold text-emerald-600"
                  }
                >
                  {overallPct}%
                  {overallPct >= 100
                    ? " 🚨"
                    : overallPct >= 80
                    ? " ⚠️"
                    : " ✅"}
                </span>
              </div>
              <div className="h-3 w-full overflow-hidden rounded-full bg-slate-100">
                <div
                  className={`h-full rounded-full transition-all ${
                    overallPct >= 100
                      ? "bg-red-500"
                      : overallPct >= 80
                      ? "bg-amber-400"
                      : "bg-emerald-500"
                  }`}
                  style={{ width: `${Math.min(overallPct, 100)}%` }}
                />
              </div>
            </div>
          )}

          {!overallBudget && (
            <p className="mb-3 text-sm text-slate-500">
              Belum ada batas budget bulanan.{" "}
              <Link
                href="/budgets"
                className="font-medium text-emerald-600 hover:underline"
              >
                Atur sekarang →
              </Link>
            </p>
          )}
        </section>
      )}

      {/* Jika belum ada budget sama sekali */}
      {!overallBudget && catBudgetAlerts.length === 0 && (
        <div className={`${card} flex items-center justify-between p-4`}>
          <div>
            <p className="text-sm font-medium text-slate-700">
              🎯 Belum ada budget bulan ini
            </p>
            <p className="text-xs text-slate-500">
              Atur batas pengeluaran agar keuanganmu tetap terkontrol.
            </p>
          </div>
          <Link
            href="/budgets"
            className="shrink-0 rounded-xl bg-emerald-600 px-3.5 py-2 text-sm font-semibold text-white transition hover:bg-emerald-700"
          >
            Atur Budget
          </Link>
        </div>
      )}

      {/* ── Grafik ── */}
      <section className="grid gap-4 lg:grid-cols-2">
        <div className={`${card} p-5`}>
          <h2 className="mb-2 font-semibold text-slate-900">
            Pengeluaran per kategori bulan ini
          </h2>
          <CategoryChart data={categoryData} />
        </div>
        <div className={`${card} p-5`}>
          <h2 className="mb-2 font-semibold text-slate-900">
            Tren 6 bulan terakhir
          </h2>
          <TrendChart data={trend} />
        </div>
      </section>

      {/* ── Transaksi Terbaru ── */}
      <section className={card}>
        <div className="flex items-center justify-between p-4">
          <h2 className="font-semibold text-slate-900">Transaksi terbaru</h2>
          <Link
            href="/transactions"
            className="text-sm text-emerald-600 hover:underline"
          >
            Lihat semua →
          </Link>
        </div>
        <div className="divide-y divide-slate-100 border-t border-slate-100">
          {recent.length === 0 && (
            <div className="p-6 text-center">
              <p className="text-sm text-slate-500">
                Belum ada transaksi. Mulai catat sekarang!
              </p>
              <Link
                href="/transactions"
                className="mt-2 inline-block text-sm font-medium text-emerald-600 hover:underline"
              >
                + Tambah transaksi
              </Link>
            </div>
          )}
          {recent.map((t) => {
            const cat = Array.isArray(t.categories)
              ? t.categories[0]
              : t.categories;
            return (
              <div
                key={`${t.tanggal}-${t.jumlah}`}
                className="flex items-center justify-between gap-3 p-4"
              >
                <div className="min-w-0">
                  <p className="font-medium text-slate-900">
                    {cat?.ikon ?? "📌"} {cat?.nama ?? "Tanpa kategori"}
                  </p>
                  <p className="text-xs text-slate-500">
                    {formatTanggal(t.tanggal)}
                  </p>
                </div>
                <span
                  className={
                    t.tipe === "income"
                      ? "shrink-0 font-semibold text-emerald-600"
                      : "shrink-0 font-semibold text-red-600"
                  }
                >
                  {t.tipe === "income" ? "+" : "-"}
                  {rupiah(Number(t.jumlah))}
                </span>
              </div>
            );
          })}
        </div>
      </section>
    </>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Page Export
// ─────────────────────────────────────────────────────────────────────────────
export default function DashboardPage() {
  return (
    <main className="mx-auto max-w-4xl space-y-6 p-4 sm:p-6">
      <Suspense
        fallback={
          <div className="space-y-4">
            <div className="flex items-end justify-between gap-3">
              <div className="space-y-2">
                <div className="h-4 w-28 animate-pulse rounded bg-slate-200" />
                <div className="h-8 w-52 animate-pulse rounded-lg bg-slate-200" />
              </div>
            </div>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {[0, 1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="h-24 animate-pulse rounded-2xl border border-slate-200 bg-white"
                />
              ))}
            </div>
            <div className="h-56 animate-pulse rounded-2xl border border-slate-200 bg-white" />
          </div>
        }
      >
        <DashboardContent />
      </Suspense>
    </main>
  );
}
