"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export type AuthState = { error?: string; message?: string } | undefined;

export async function login(
  _prev: AuthState,
  formData: FormData
): Promise<AuthState> {
  const supabase = await createClient();

  const { error } = await supabase.auth.signInWithPassword({
    email: String(formData.get("email")),
    password: String(formData.get("password")),
  });

  if (error) return { error: "Email atau password salah." };

  redirect("/dashboard");
}

export async function register(
  _prev: AuthState,
  formData: FormData
): Promise<AuthState> {
  const supabase = await createClient();

  const password = String(formData.get("password"));
  if (password.length < 6) {
    return { error: "Password minimal 6 karakter." };
  }

  const { data, error } = await supabase.auth.signUp({
    email: String(formData.get("email")),
    password,
    options: { data: { nama: String(formData.get("nama")) } },
  });

  if (error) return { error: error.message };

  // Kalau "Confirm email" masih aktif, session belum ada
  if (!data.session) {
    return { message: "Cek email kamu untuk konfirmasi akun, lalu login." };
  }

  redirect("/dashboard");
}

export async function logout() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}