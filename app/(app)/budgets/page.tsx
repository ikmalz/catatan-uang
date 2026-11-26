import { Suspense } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import {
  bulanIni,
  bulanSebelumnya,
  formatBulanLabel,
  isValidBulan,
  rentangBulan,
  rupiah,
} from "@/lib/format";
import { card, input, label } from "@/lib/ui";
import Link from "next/link";
import { upsertBudget } from "./actions";
import { BudgetOverallForm, BudgetCategoryForm } from "./budget-form";
import { DeleteBudgetButton, CopyPrevMonthButton } from "./budget-buttons";

type SearchParams = Promise<{ bulan?: string }>;

// ─────────────────────────────────────────────────────────────────────────────
// Badge warna berdasarkan persentase pemakaian
// ─────────────────────────────────────────────────────────────────────────────
function ProgressBar({ pct }: { pct: number }) {
  const clamped = Math.min(pct, 100);
  const color =
    pct >= 100
      ? "bg-red-500"
      : pct >= 80
      ? "bg-amber-400"
      : "bg-emerald-500";

  return (
    <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
      <div
        className={`h-full rounded-full transition-all ${color}`}
        style={{ width: `${clamped}%` }}
      />
    </div>
  );
}

function StatusBadge({ pct }: { pct: number }) {
  if (pct >= 100)
    return (
      <span className="rounded-full bg-red-100 px-2 py-0.5 text-xs font-semibold text-red-700">
        🚨 Melebihi budget!
      </span>
    );
  if (pct >= 80)
    return (
      <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-700">
        ⚠️ Mendekati batas
      </span>
    );
  return (
    <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-semibold text-emerald-700">
      ✅ Aman
    </span>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Komponen utama yang fetch data (server, di dalam Suspense)
// ─────────────────────────────────────────────────────────────────────────────
async function BudgetContent({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const bulan = isValidBulan(params.bulan) ? params.bulan : bulanIni();
  const bulanLalu = bulanSebelumnya(bulan);
  const { start, next } = rentangBulan(bulan);

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  // Fetch semua data secara paralel
  const [
    { data: categories },
    { data: budgets },
    { data: transactions },
    { data: prevBudgets },
  ] = await Promise.all([
    supabase
      .from("categories")
      .select("id, nama, ikon, tipe")
      .eq("tipe", "expense")
      .order("nama"),
    supabase
      .from("budgets")
      .select("id, bulan, category_id, batas")
      .eq("user_id", user.id)
      .eq("bulan", bulan),
    supabase
      .from("transactions")
      .select("category_id, tipe, jumlah")
      .eq("user_id", user.id)
      .eq("tipe", "expense")
      .gte("tanggal", start)
      .lt("tanggal", next),
    supabase
      .from("budgets")
      .select("id")
      .eq("user_id", user.id)
      .eq("bulan", bulanLalu)
      .limit(1),
  ]);

  const catList = categories ?? [];
  const budgetList = budgets ?? [];
  const txList = transactions ?? [];

  // Budget bulanan keseluruhan (category_id IS NULL)
  const overallBudget = budgetList.find((b) => b.category_id === null);

  // Total pengeluaran bulan ini
  const totalExpense = txList.reduce((s, t) => s + Number(t.jumlah), 0);
  const overallPct = overallBudget
    ? Math.round((totalExpense / Number(overallBudget.batas)) * 100)
    : null;

  // Budget per kategori
  const catBudgets = budgetList.filter((b) => b.category_id !== null);

  // Hitung pengeluaran per kategori
  const expensePerCat = new Map<string, number>();
  txList.forEach((t) => {
    if (t.category_id) {
      expensePerCat.set(
        t.category_id,
        (expensePerCat.get(t.category_id) ?? 0) + Number(t.jumlah)
      );
    }
  });

  // Gabungkan budget per kategori dengan realisasi
  const catBudgetRows = catBudgets
    .map((b) => {
      const cat = catList.find((c) => c.id === b.category_id);
      const terpakai = expensePerCat.get(b.category_id!) ?? 0;
      const pct = Math.round((terpakai / Number(b.batas)) * 100);
      return { ...b, cat, terpakai, pct };
    })
    .sort((a, b) => b.pct - a.pct); // tertinggi dulu

  // Kategori yang belum punya budget (untuk form tambah)
  const usedCatIds = new Set(catBudgets.map((b) => b.category_id));
  const availableCats = catList.filter((c) => !usedCatIds.has(c.id));

  const hasPrevBudgets = (prevBudgets ?? []).length > 0;
  const hasAnyCatBudget = catBudgets.length > 0;

  return (
    <div className="space-y-6">
      {/* ── Filter bulan ── */}
      <form method="GET" className="flex items-end gap-3">
        <div className="space-y-1.5">
          <label htmlFor="filter-bulan" className={label}>
            Lihat budget bulan
          </label>
          <input
            id="filter-bulan"
            type="month"
            name="bulan"
            defaultValue={bulan}
            className={`${input} max-w-48`}
          />
        </div>
        <button
          type="submit"
          className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-medium text-slate-700 shadow-sm transition hover:bg-slate-50"
        >
          Terapkan
        </button>
        {hasPrevBudgets && !hasAnyCatBudget && overallBudget === undefined && (
          <CopyPrevMonthButton bulanTarget={bulan} bulanSumber={bulanLalu} />
        )}
      </form>

      {/* ── Budget Bulanan Keseluruhan ── */}
      <section className={`${card} space-y-4 p-5`}>
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="font-semibold text-slate-900">
              Budget Bulanan Keseluruhan
            </h2>
            <p className="text-sm text-slate-500">
              Batas total pengeluaran di {formatBulanLabel(bulan)}
            </p>
          </div>
          {overallPct !== null && <StatusBadge pct={overallPct} />}
        </div>

        {overallBudget && overallPct !== null && (
          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-slate-600">
                Terpakai:{" "}
                <span className="font-semibold">{rupiah(totalExpense)}</span>
              </span>
              <span className="text-slate-600">
                Batas:{" "}
                <span className="font-semibold">
                  {rupiah(Number(overallBudget.batas))}
                </span>
              </span>
            </div>
            <ProgressBar pct={overallPct} />
            <div className="flex justify-between text-xs text-slate-500">
              <span>{overallPct}% terpakai</span>
              <span>
                {Number(overallBudget.batas) - totalExpense >= 0
                  ? `Sisa ${rupiah(Number(overallBudget.batas) - totalExpense)}`
                  : `Melebihi ${rupiah(totalExpense - Number(overallBudget.batas))}`}
              </span>
            </div>
          </div>
        )}

        {!overallBudget && (
          <p className="text-sm text-slate-500">
            Belum ada batas budget untuk bulan ini.
          </p>
        )}

        <div className="border-t border-slate-100 pt-4">
          <BudgetOverallForm
            bulan={bulan}
            currentBatas={
              overallBudget ? Number(overallBudget.batas) : undefined
            }
            action={upsertBudget}
          />
        </div>

        {overallBudget && (
          <div className="flex justify-end">
            <DeleteBudgetButton id={overallBudget.id} />
          </div>
        )}
      </section>

      {/* ── Budget Per Kategori ── */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-semibold text-slate-900">
              Budget Per Kategori Pengeluaran
            </h2>
            <p className="text-sm text-slate-500">
              Pantau pengeluaran masing-masing kategori
            </p>
          </div>
          {hasPrevBudgets && hasAnyCatBudget && (
            <CopyPrevMonthButton bulanTarget={bulan} bulanSumber={bulanLalu} />
          )}
        </div>

        {/* Daftar budget kategori */}
        {catBudgetRows.length > 0 && (
          <div className={`${card} divide-y divide-slate-100`}>
            {catBudgetRows.map((row) => (
              <div key={row.id} className="p-4">
                <div className="mb-2 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <span className="text-lg">{row.cat?.ikon ?? "📌"}</span>
                    <span className="font-medium text-slate-900">
                      {row.cat?.nama ?? "Kategori"}
                    </span>
                  </div>
                  <div className="flex items-center gap-3">
                    <StatusBadge pct={row.pct} />
                    <DeleteBudgetButton id={row.id} />
                  </div>
                </div>

                <ProgressBar pct={row.pct} />

                <div className="mt-1.5 flex justify-between text-xs text-slate-500">
                  <span>
                    {rupiah(row.terpakai)} /{" "}
                    <span className="font-medium">{rupiah(Number(row.batas))}</span>
                  </span>
                  <span>
                    {row.pct}%{" "}
                    {Number(row.batas) - row.terpakai >= 0
                      ? `· sisa ${rupiah(Number(row.batas) - row.terpakai)}`
                      : `· lebih ${rupiah(row.terpakai - Number(row.batas))}`}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}

        {catBudgetRows.length === 0 && (
          <div className={`${card} p-6 text-center`}>
            <p className="text-sm font-medium text-slate-600">
              Belum ada budget per kategori untuk {formatBulanLabel(bulan)}.
            </p>
            <p className="mt-1 text-xs text-slate-400">
              Tambahkan batas per kategori di form bawah, atau salin dari bulan
              lalu.
            </p>
          </div>
        )}

        {/* Form tambah budget kategori */}
        {availableCats.length > 0 && (
          <BudgetCategoryForm
            bulan={bulan}
            categories={availableCats}
            action={upsertBudget}
          />
        )}

        {availableCats.length === 0 && catBudgetRows.length > 0 && (
          <p className="text-center text-xs text-slate-400">
            Semua kategori pengeluaran sudah memiliki budget. 🎉
          </p>
        )}
      </section>

      {/* ── Pengeluaran tanpa budget ── */}
      {expensePerCat.size > 0 && (
        <section className={`${card} p-5`}>
          <h2 className="mb-3 font-semibold text-slate-900">
            Pengeluaran Tanpa Budget
          </h2>
          <div className="divide-y divide-slate-100">
            {[...expensePerCat.entries()]
              .filter(([catId]) => !usedCatIds.has(catId))
              .map(([catId, total]) => {
                const cat = catList.find((c) => c.id === catId);
                if (!cat) return null;
                return (
                  <div key={catId} className="flex items-center justify-between py-2.5">
                    <span className="text-sm text-slate-700">
                      {cat.ikon} {cat.nama}
                    </span>
                    <span className="text-sm font-semibold text-slate-900">
                      {rupiah(total)}
                    </span>
                  </div>
                );
              })}
          </div>
        </section>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Page Export
// ─────────────────────────────────────────────────────────────────────────────
export default function BudgetsPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  return (
    <main className="mx-auto max-w-4xl space-y-6 p-4 sm:p-6">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Budget 🎯</h1>
          <p className="text-sm text-slate-500">
            Atur batas pengeluaran bulanan dan per kategori, pantau progresnnya.
          </p>
        </div>
        <Link
          href="/dashboard"
          className="shrink-0 text-sm font-medium text-emerald-600 hover:underline"
        >
          ← Dashboard
        </Link>
      </div>

      <Suspense
        fallback={
          <div className="space-y-4">
            <div className="h-56 animate-pulse rounded-2xl border border-slate-200 bg-white" />
            <div className="h-40 animate-pulse rounded-2xl border border-slate-200 bg-white" />
          </div>
        }
      >
        <BudgetContent searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
