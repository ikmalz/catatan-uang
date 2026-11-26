"use client";

import Link from "next/link";
import { useActionState } from "react";
import { register } from "../action";
import { btnPrimary, input, label } from "@/lib/ui";

export default function RegisterPage() {
  const [state, formAction, pending] = useActionState(register, undefined);

  return (
    <form action={formAction} className="space-y-5">
      <div className="space-y-1.5">
        <h1 className="text-3xl font-bold tracking-tight">Buat akun ✨</h1>
        <p className="text-sm text-slate-500">
          Gratis, dan cuma butuh semenit.
        </p>
      </div>

      <div className="space-y-1.5">
        <label htmlFor="nama" className={label}>
          Nama
        </label>
        <input
          id="nama"
          name="nama"
          type="text"
          autoComplete="name"
          placeholder="Nama panggilanmu"
          required
          className={input}
        />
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
          autoComplete="new-password"
          placeholder="Minimal 6 karakter"
          minLength={6}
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
      {state?.message && (
        <p className="rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-sm text-emerald-800">
          {state.message}
        </p>
      )}

      <button type="submit" disabled={pending} className={`${btnPrimary} w-full`}>
        {pending ? "Memproses..." : "Daftar"}
      </button>

      <p className="text-center text-sm text-slate-500">
        Sudah punya akun?{" "}
        <Link
          href="/login"
          className="font-semibold text-emerald-600 hover:underline"
        >
          Masuk
        </Link>
      </p>
    </form>
  );
}