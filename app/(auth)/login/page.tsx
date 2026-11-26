"use client";

import Link from "next/link";
import { useActionState } from "react";
import { login } from "../action";
import { btnPrimary, input, label } from "@/lib/ui";

export default function LoginPage() {
  const [state, formAction, pending] = useActionState(login, undefined);

  return (
    <form action={formAction} className="space-y-5">
      <div className="space-y-1.5">
        <h1 className="text-3xl font-bold tracking-tight">Selamat datang 👋</h1>
        <p className="text-sm text-slate-500">
          Masuk untuk lanjut mencatat pengeluaranmu.
        </p>
      </div>

      <div className="space-y-1.5">
        <label htmlFor="email" className={label}>
          Email
        </label>
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          placeholder="kamu@email.com"
          required
          className={input}
        />
      </div>

      <div className="space-y-1.5">
        <label htmlFor="password" className={label}>
          Password
        </label>
        <input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          placeholder="••••••••"
          required
          className={input}
        />
      </div>

      {state?.error && (
        <p
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700"
        >
          {state.error}
        </p>
      )}

      <button type="submit" disabled={pending} className={`${btnPrimary} w-full`}>
        {pending ? "Memproses..." : "Masuk"}
      </button>

      <p className="text-center text-sm text-slate-500">
        Belum punya akun?{" "}
        <Link
          href="/register"
          className="font-semibold text-emerald-600 hover:underline"
        >
          Daftar
        </Link>
      </p>
    </form>
  );
}