import { Suspense } from "react";
import AppNav from "@/components/app-nav";
import { logout } from "@/app/(auth)/action";

export default function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <Suspense fallback={<div className="h-14 border-b border-slate-200 bg-white" />}>
        <AppNav logoutAction={logout} />
      </Suspense>
      {/* pb-24 supaya konten tidak tertutup bottom nav di HP */}
      <div className="pb-24 md:pb-8">{children}</div>
    </>
  );
}