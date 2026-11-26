"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { isValidBulan } from "@/lib/format";

export type BudgetActionState =
  | { error?: string; success?: string }
  | undefined;

function refresh() {
  revalidatePath("/budgets");
  revalidatePath("/dashboard");
}

export async function upsertBudget(
  _prev: BudgetActionState,
  formData: FormData
): Promise<BudgetActionState> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const bulan = String(formData.get("bulan") ?? "").trim();
  const rawBatas = String(formData.get("batas") ?? "").trim();
  const batas = Number(rawBatas);
  const categoryId =
    String(formData.get("category_id") ?? "").trim() || null;

  if (!isValidBulan(bulan)) {
    return { error: "Format bulan tidak valid (YYYY-MM)." };
  }
  if (!Number.isFinite(batas) || batas <= 0) {
    return { error: "Batas budget harus lebih dari Rp 0." };
  }

  const payload = {
    user_id: user.id,
    bulan,
    category_id: categoryId,
    batas,
  };

  const { error } = await supabase.from("budgets").upsert(payload, {
    onConflict: categoryId
      ? "user_id,bulan,category_id"
      : "user_id,bulan",
    ignoreDuplicates: false,
  });

  if (error) {
    return { error: `Gagal menyimpan budget: ${error.message}` };
  }

  refresh();
  return { success: "Budget berhasil disimpan." };
}

export async function deleteBudget(id: string) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  await supabase
    .from("budgets")
    .delete()
    .eq("id", id)
    .eq("user_id", user.id);

  refresh();
}

export async function copyPreviousMonthBudgets(
  bulanTarget: string,
  bulanSumber: string
) {
  if (!isValidBulan(bulanTarget) || !isValidBulan(bulanSumber)) {
    return { error: "Format bulan tidak valid." };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: sumber } = await supabase
    .from("budgets")
    .select("category_id, batas")
    .eq("user_id", user.id)
    .eq("bulan", bulanSumber);

  if (!sumber || sumber.length === 0) {
    return { error: "Tidak ada budget di bulan sebelumnya untuk disalin." };
  }

  const rows = sumber.map((b) => ({
    user_id: user.id,
    bulan: bulanTarget,
    category_id: b.category_id,
    batas: b.batas,
  }));

  const { error } = await supabase.from("budgets").upsert(rows, {
    ignoreDuplicates: true,
  });

  if (error) {
    return { error: `Gagal menyalin budget: ${error.message}` };
  }

  refresh();
  return { success: `${rows.length} budget berhasil disalin dari bulan sebelumnya.` };
}
