export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      {/* Panel brand: hanya tampil di layar besar */}
      <aside className="relative hidden overflow-hidden bg-gradient-to-br from-emerald-600 via-emerald-700 to-teal-800 p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <div className="pointer-events-none absolute -right-24 -top-24 size-80 rounded-full bg-white/10 blur-2xl" />
        <div className="pointer-events-none absolute -bottom-32 -left-16 size-96 rounded-full bg-teal-300/10 blur-3xl" />

        <div className="relative flex items-center gap-2 text-lg font-semibold">
          <span className="grid size-9 place-items-center rounded-xl bg-white/15">
            💰
          </span>
          Catatan Uang
        </div>

        <div className="relative space-y-6">
          <h2 className="text-4xl font-bold leading-tight">
            Uang saku awet
            <br />
            sampai akhir bulan.
          </h2>
          <ul className="space-y-3 text-emerald-50">
            <li className="flex items-center gap-3">
              <span className="grid size-8 place-items-center rounded-lg bg-white/15">
                ✏️
              </span>
              Catat pemasukan &amp; pengeluaran dalam hitungan detik
            </li>
            <li className="flex items-center gap-3">
              <span className="grid size-8 place-items-center rounded-lg bg-white/15">
                🎯
              </span>
              Atur batas budget bulanan dan pantau progresnya
            </li>
            <li className="flex items-center gap-3">
              <span className="grid size-8 place-items-center rounded-lg bg-white/15">
                📊
              </span>
              Lihat ke mana uangmu pergi lewat grafik
            </li>
            <li className="flex items-center gap-3">
              <span className="grid size-8 place-items-center rounded-lg bg-white/15">
                🔒
              </span>
              Data pribadi, hanya kamu yang bisa melihat
            </li>
          </ul>
        </div>

        <p className="relative text-sm text-emerald-100/80">
          Dibuat untuk mahasiswa 🎓
        </p>
      </aside>

      <main className="flex items-center justify-center px-4 py-10 sm:px-8">
        <div className="w-full max-w-sm">
          {/* Logo kecil: hanya tampil di HP/tablet */}
          <div className="mb-8 flex items-center gap-2 font-semibold lg:hidden">
            <span className="grid size-9 place-items-center rounded-xl bg-emerald-600 text-white">
              💰
            </span>
            Catatan Uang
          </div>
          {children}
        </div>
      </main>
    </div>
  );
}
