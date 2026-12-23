
"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { App as CapacitorApp } from "@capacitor/app";
import { Capacitor } from "@capacitor/core";

const navigationItems = [
  { label: "لوحة التحكم", href: "/dashboard", icon: "⌂" },
  { label: "نقاط البيع", href: "/resellers", icon: "▣" },
  { label: "الفئات", href: "/categories", icon: "▤" },
  { label: "التسليمات", href: "/deliveries", icon: "⇧" },
  { label: "التحصيلات", href: "/payments", icon: "⇩" },
  { label: "الحسابات", href: "/accounts", icon: "▥" },
  { label: "التقارير", href: "/reports", icon: "▧" },
  { label: "النسخ الاحتياطي", href: "/backup", icon: "◫" },
  { label: "الإعدادات", href: "/settings", icon: "⚙" },
];

export default function AppShell({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);
  const isHome = pathname === "/";

  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!menuOpen) return;

    function handleEscape(event: KeyboardEvent) {
      if (event.key === "Escape") setMenuOpen(false);
    }

    window.addEventListener("keydown", handleEscape);
    return () => window.removeEventListener("keydown", handleEscape);
  }, [menuOpen]);

  const handleBack = useCallback(() => {
    if (menuOpen) {
      setMenuOpen(false);
      return;
    }

    if (!isHome) {
      router.replace("/");
      return;
    }

    const confirmed = window.confirm(
      "هل تريد الخروج من التطبيق؟"
    );

    if (confirmed && Capacitor.isNativePlatform()) {
      void CapacitorApp.exitApp();
    }
  }, [menuOpen, isHome, router]);

  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;

    let removeListener: (() => void) | undefined;
    let active = true;

    CapacitorApp.addListener("backButton", () => {
      handleBack();
    }).then((listener) => {
      if (active) {
        removeListener = () => {
          void listener.remove();
        };
      } else {
        void listener.remove();
      }
    });

    return () => {
      active = false;
      removeListener?.();
    };
  }, [handleBack]);

  function isActive(href: string) {
    if (href === "/") return pathname === "/";
    return pathname === href || pathname.startsWith(`${href}/`);
  }

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Fixed menu button */}
      <button
        type="button"
        onClick={() => setMenuOpen(true)}
        aria-label="فتح القائمة الرئيسية"
        aria-expanded={menuOpen}
        className="fixed left-4 top-4 z-40 flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-900 text-2xl text-white shadow-lg shadow-slate-900/20 transition hover:bg-blue-700 active:scale-95"
      >
        ☰
      </button>

      {/* Overlay */}
      {menuOpen && (
        <button
          type="button"
          aria-label="إغلاق القائمة"
          onClick={() => setMenuOpen(false)}
          className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-[2px]"
        />
      )}

      {/* Side drawer */}
      <aside
        className={`fixed left-0 top-0 z-[60] flex h-full w-[290px] max-w-[85vw] flex-col border-r border-slate-200 bg-white shadow-2xl transition-transform duration-300 ${
          menuOpen ? "translate-x-0" : "-translate-x-full"
        }`}
        aria-hidden={!menuOpen}
      >
        <div className="flex items-center justify-between border-b border-slate-100 bg-slate-900 px-5 py-6 text-white">
          <div>
            <h2 className="text-lg font-bold">
              مدير موزعي الإنترنت
            </h2>
            <p className="mt-1 text-xs text-slate-300">
              نظام إدارة نقاط البيع والتوزيع
            </p>
          </div>

          <button
            type="button"
            onClick={() => setMenuOpen(false)}
            aria-label="إغلاق القائمة"
            className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/10 text-xl hover:bg-white/20"
          >
            ×
          </button>
        </div>

        <div className="border-b border-slate-100 px-5 py-4">
          <p className="text-xs font-semibold text-slate-400">
            القائمة الرئيسية
          </p>
        </div>

        <nav className="flex-1 space-y-2 overflow-y-auto p-4">
          {navigationItems.map((item) => {
            const active = isActive(item.href);

            return (
              <Link
                key={item.href}
                href={item.href}
                tabIndex={menuOpen ? 0 : -1}
                onClick={() => setMenuOpen(false)}
                className={`flex items-center gap-3 rounded-xl px-4 py-3.5 text-sm font-semibold transition ${
                  active
                    ? "bg-blue-600 text-white shadow-md shadow-blue-600/20"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                }`}
              >
                <span className="flex h-7 w-7 items-center justify-center text-xl">
                  {item.icon}
                </span>

                {item.label}

                {active && (
                  <span className="mr-auto h-2 w-2 rounded-full bg-white" />
                )}
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-slate-100 p-5">
          <p className="text-center text-xs text-slate-400">
            مدير موزعي الإنترنت
          </p>
        </div>
      </aside>

      <main className="min-h-screen">
        {!isHome && (
          <div className="flex items-center gap-3 px-4 pb-2 pt-4 sm:px-6">
            <button
              type="button"
              onClick={() => router.replace("/")}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-100 active:scale-95"
              aria-label="العودة إلى الصفحة الرئيسية"
            >
              <span className="text-lg">→</span>
              العودة للرئيسية
            </button>
          </div>
        )}

        {children}
      </main>
    </div>
  );
}
