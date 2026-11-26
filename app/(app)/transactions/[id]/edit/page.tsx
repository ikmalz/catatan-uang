import Link from "next/link";
import { Suspense } from "react";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { updateTransaction } from "../../actions";
import { TransactionForm } from "../../transaction-form";
import { DeleteTransactionButton } from "../../delete-button";

async function EditTransactionContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const [{ data: transaction }, { data: categories }] = await Promise.all([
    supabase
      .from("transactions")
      .select("id, category_id, jumlah, catatan, tanggal")
      .eq("id", id)
      .eq("user_id", user.id)
      .single(),
    supabase
      .from("categories")
      .select("id, nama, ikon, tipe")
      .order("tipe")
      .order("nama"),
  ]);

  if (!transaction) notFound();

  const updateWithId = updateTransaction.bind(null, transaction.id);

  return (
    <div className="space-y-4">
      <TransactionForm
        categories={categories ?? []}
        action={updateWithId}
        submitLabel="Simpan Perubahan"
        defaultValues={{
          category_id: transaction.category_id ?? "",
          jumlah: Number(transaction.jumlah),
          tanggal: transaction.tanggal,
          catatan: transaction.catatan ?? "",
        }}
      />

      <DeleteTransactionButton
        id={transaction.id}
        redirectAfter
        variant="button"
      />
    </div>
  );
}

export default function EditTransactionPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <main className="mx-auto max-w-xl space-y-6 p-4 sm:p-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold tracking-tight">Edit transaksi</h1>
        <Link
          href="/transactions"
          className="text-sm font-medium text-emerald-600 hover:underline"
        >
          ← Kembali
        </Link>
      </div>

      <Suspense
        fallback={
          <div className="h-64 animate-pulse rounded-2xl border border-slate-200 bg-white" />
        }
      >
        <EditTransactionContent params={params} />
      </Suspense>
    </main>
  );
}