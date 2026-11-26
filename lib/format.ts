export const NAMA_BULAN_SINGKAT = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "Mei",
  "Jun",
  "Jul",
  "Agu",
  "Sep",
  "Okt",
  "Nov",
  "Des",
];

export const NAMA_BULAN_PANJANG = [
  "Januari",
  "Februari",
  "Maret",
  "April",
  "Mei",
  "Juni",
  "Juli",
  "Agustus",
  "September",
  "Oktober",
  "November",
  "Desember",
];

export const rupiah = (n: number) =>
  new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(n);

export const rupiahSingkat = (n: number) =>
  new Intl.NumberFormat("id-ID", { notation: "compact" }).format(n);

// Tanggal hari ini (YYYY-MM-DD) dalam zona waktu WIB
export const hariIni = () =>
  new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Jakarta" });

// Bulan aktif (YYYY-MM) dalam zona waktu WIB
export const bulanIni = () => hariIni().slice(0, 7);

// Validasi string YYYY-MM
export const isValidBulan = (value?: string | null): value is string =>
  Boolean(value && /^\d{4}-(0[1-9]|1[0-2])$/.test(value));

// Rentang tanggal [start, nextMonthStart) untuk query SQL/Supabase
export function rentangBulan(bulan: string) {
  const [y, m] = bulan.split("-").map(Number);
  const start = `${bulan}-01`;
  const next = new Date(Date.UTC(y, m, 1)).toISOString().slice(0, 10);
  return { y, m, start, next };
}

// Bulan sebelumnya (YYYY-MM)
export function bulanSebelumnya(bulan: string) {
  const [y, m] = bulan.split("-").map(Number);
  const d = new Date(Date.UTC(y, m - 2, 1));
  return d.toISOString().slice(0, 7);
}

// Format YYYY-MM -> "November 2026"
export function formatBulanLabel(bulan: string) {
  if (!isValidBulan(bulan)) return bulan;
  const [y, m] = bulan.split("-").map(Number);
  return `${NAMA_BULAN_PANJANG[m - 1]} ${y}`;
}

// Format YYYY-MM-DD -> "26 Nov 2026"
export function formatTanggal(dateStr: string) {
  const [y, m, d] = dateStr.split("-").map(Number);
  if (!y || !m || !d) return dateStr;
  return `${d} ${NAMA_BULAN_SINGKAT[m - 1]} ${y}`;
}