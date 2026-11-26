"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export type TransactionActionState =
  | { error?: string; success?: string; key?: number }
  | undefined;

function refresh() {
  revalidatePath("/transactions");
  revalidatePath("/dashboard");
  revalidatePath("/budgets");
}

async function parseAndValidate(formData: FormData) {
  const categoryId = String(formData.get("category_id") ?? "").trim();
  const rawJumlah = String(formData.get("jumlah") ?? "").trim();
  const jumlah = Number(rawJumlah);
  const tanggal = String(formData.get("tanggal") ?? "").trim();
  const catatan = String(formData.get("catatan") ?? "").trim() || null;

  if (!categoryId) {
    return { error: "Kategori wajib dipilih." } as const;
  }
  if (!Number.isFinite(jumlah) || jumlah <= 0) {
    return { error: "Nominal harus lebih dari Rp 0." } as const;
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(tanggal)) {
    return { error: "Format tanggal tidak valid." } as const;
  }
  if (catatan && catatan.length > 200) {
    return { error: "Catatan maksimal 200 karakter." } as const;
  }

  return { categoryId, jumlah, tanggal, catatan } as const;
}

export async function addTransaction(
  _prev: TransactionActionState,
  formData: FormData
): Promise<TransactionActionState> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const parsed = await parseAndValidate(formData);
  if ("error" in parsed) return { error: parsed.error };

  const { data: category, error: catError } = await supabase
    .from("categories")
    .select("tipe")
    .eq("id", parsed.categoryId)
    .single();

  if (catError || !category) {
    return { error: "Kategori tidak ditemukan." };
  }

  const { error } = await supabase.from("transactions").insert({
    user_id: user.id,
    category_id: parsed.categoryId,
    tipe: category.tipe,
    jumlah: parsed.jumlah,
    catatan: parsed.catatan,
    tanggal: parsed.tanggal,
  });

  if (error) {
    return { error: "Gagal menyimpan transaksi. Coba lagi." };
  }

  refresh();
  return { success: "Transaksi berhasil disimpan.", key: Date.now() };
}

export async function updateTransaction(
  id: string,
  _prev: TransactionActionState,
  formData: FormData
): Promise<TransactionActionState> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const parsed = await parseAndValidate(formData);
  if ("error" in parsed) return { error: parsed.error };

  const { data: category, error: catError } = await supabase
    .from("categories")
    .select("tipe")
    .eq("id", parsed.categoryId)
    .single();

  if (catError || !category) {
    return { error: "Kategori tidak ditemukan." };
  }

  const { error } = await supabase
    .from("transactions")
    .update({
      category_id: parsed.categoryId,
      tipe: category.tipe,
      jumlah: parsed.jumlah,
      catatan: parsed.catatan,
      tanggal: parsed.tanggal,
    })
    .eq("id", id)
    .eq("user_id", user.id);

  if (error) {
    return { error: "Gagal memperbarui transaksi. Coba lagi." };
  }

  refresh();
  redirect("/transactions");
}

export async function deleteTransaction(id: string, redirectAfter = false) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const { error } = await supabase
    .from("transactions")
    .delete()
    .eq("id", id)
    .eq("user_id", user.id);

  if (error) {
    return { error: "Gagal menghapus transaksi." };
  }

  refresh();

  if (redirectAfter) {
    redirect("/transactions");
  }

  return { success: true };
}