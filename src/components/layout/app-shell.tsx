
"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { App as CapacitorApp } from "@capacitor/app";
import { Capacitor } from "@capacitor/core";

const navigationItems = [
  { label: "لوحة التحكم", href: "/dashboard", icon: "dashboard" },
  { label: "نقاط البيع", href: "/resellers", icon: "store" },
  { label: "الفئات", href: "/categories", icon: "categories" },
  { label: "التسليمات", href: "/deliveries", icon: "upload" },
  { label: "التحصيلات", href: "/payments", icon: "download" },
  { label: "الحسابات", href: "/accounts", icon: "wallet" },
  { label: "التقارير", href: "/reports", icon: "reports" },
  { label: "النسخ الاحتياطي", href: "/backup", icon: "backup" },
  { label: "الإعدادات", href: "/settings", icon: "settings" },
];

function MenuIcon({
  name,
}: {
  name: string;
}) {
  const common = {
    width: 22,
    height: 22,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.8,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true as const,
  };

  switch (name) {
    case "dashboard":
      return (
        <svg {...common}>
          <rect x="3" y="3" width="8" height="8" rx="1.5" />
          <rect x="13" y="3" width="8" height="5" rx="1.5" />
          <rect x="13" y="10" width="8" height="11" rx="1.5" />
          <rect x="3" y="13" width="8" height="8" rx="1.5" />
        </svg>
      );
    case "store":
      return (
        <svg {...common}>
          <path d="M3 10h18l-1.5-6h-15L3 10Z" />
          <path d="M5 10v10h14V10" />
          <path d="M9 20v-6h6v6" />
        </svg>
      );
    case "categories":
      return (
        <svg {...common}>
          <rect x="3" y="3" width="8" height="8" rx="1.5" />
          <rect x="13" y="3" width="8" height="8" rx="1.5" />
          <rect x="3" y="13" width="8" height="8" rx="1.5" />
          <rect x="13" y="13" width="8" height="8" rx="1.5" />
        </svg>
      );
    case "upload":
      return (
        <svg {...common}>
          <path d="M12 16V4" />
          <path d="m7 9 5-5 5 5" />
          <path d="M5 14v6h14v-6" />
        </svg>
      );
    case "download":
      return (
        <svg {...common}>
          <path d="M12 4v12" />
          <path d="m17 11-5 5-5-5" />
          <path d="M5 18v2h14v-2" />
        </svg>
      );
    case "wallet":
      return (
        <svg {...common}>
          <rect x="3" y="5" width="18" height="15" rx="2" />
          <path d="M3 9h18" />
          <path d="M16 14h2" />
          <path d="M7 5V3h10v2" />
        </svg>
      );
    case "reports":
      return (
        <svg {...common}>
          <path d="M4 19V5" />
          <path d="M4 19h17" />
          <path d="m7 15 4-4 3 2 6-7" />
        </svg>
      );
    case "backup":
      return (
        <svg {...common}>
          <path d="M12 3v12" />
          <path d="m7 10 5 5 5-5" />
          <path d="M4 17v4h16v-4" />
        </svg>
      );
    case "settings":
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="3" />
          <path d="m19.4 15 .1.1 1.4 1.1-1.4 2.4-1.7-.7a8 8 0 0 1-1.7 1l-.3 1.8h-2.8l-.3-1.8a8 8 0 0 1-1.7-1l-1.7.7-1.4-2.4 1.4-1.1a8 8 0 0 1 0-2l-1.4-1.1 1.4-2.4 1.7.7a8 8 0 0 1 1.7-1l.3-1.8h2.8l.3 1.8a8 8 0 0 1 1.7 1l1.7-.7 1.4 2.4-1.4 1.1a8 8 0 0 1 0 2Z" />
        </svg>
      );
    default:
      return null;
  }
}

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
    <div className="min-h-screen bg-[#F3F6FB]">

      {/* زر فتح القائمة */}
      <button
        type="button"
        onClick={() => setMenuOpen(true)}
        aria-label="فتح القائمة الرئيسية"
        aria-expanded={menuOpen}
        className="fixed left-4 top-4 z-40 flex h-12 w-12 items-center justify-center rounded-2xl border border-slate-200/70 bg-white text-2xl text-[#17243B] shadow-lg shadow-slate-900/10 transition hover:bg-blue-50 active:scale-95"
      >
        ☰
      </button>

      {/* خلفية القائمة */}
      {menuOpen && (
        <button
          type="button"
          aria-label="إغلاق القائمة"
          onClick={() => setMenuOpen(false)}
          className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-sm"
        />
      )}

      {/* القائمة الجانبية */}
      <aside
        className={`fixed left-0 top-0 z-[60] flex h-full w-[300px] max-w-[88vw] flex-col overflow-hidden border-r border-slate-200 bg-white shadow-2xl transition-transform duration-300 ease-out ${
          menuOpen ? "translate-x-0" : "-translate-x-full"
        }`}
        aria-hidden={!menuOpen}
      >
        {/* رأس القائمة */}
        <div className="relative overflow-hidden bg-[#101B32] px-5 pb-6 pt-8 text-white">
          <div className="pointer-events-none absolute -left-12 -top-16 h-40 w-40 rounded-full bg-blue-500/10 blur-2xl" />

          <div className="relative flex items-start justify-between">
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-blue-400/20 bg-blue-500/15 text-2xl font-bold text-blue-300">
                ◈
              </div>

              <div>
                <h2 className="text-base font-extrabold">
                  مدير موزعي الإنترنت
                </h2>
                <p className="mt-1 text-[11px] text-slate-400">
                  نظام إدارة نقاط البيع والتوزيع
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setMenuOpen(false)}
              aria-label="إغلاق القائمة"
              className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/10 text-xl text-white transition hover:bg-white/20"
            >
              ×
            </button>
          </div>

          <div className="relative mt-6 flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-3 py-2.5">
            <span className="h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.7)]" />
            <span className="text-xs font-medium text-slate-300">
              النظام جاهز للعمل
            </span>
          </div>
        </div>

        {/* عنوان الأقسام */}
        <div className="px-5 pb-2 pt-5">
          <p className="text-[11px] font-bold tracking-wide text-slate-400">
            الأقسام الرئيسية
          </p>
        </div>

        {/* روابط التنقل */}
        <nav className="flex-1 space-y-1 overflow-y-auto px-3 pb-4 pt-2">
          {navigationItems.map((item) => {
            const active = isActive(item.href);

            return (
              <Link
                key={item.href}
                href={item.href}
                tabIndex={menuOpen ? 0 : -1}
                onClick={() => setMenuOpen(false)}
                className={`group relative flex min-h-[50px] items-center gap-3 rounded-xl px-3.5 text-sm font-semibold transition-all duration-200 ${
                  active
                    ? "bg-[#EAF1FF] text-[#2864D8]"
                    : "text-slate-600 hover:bg-slate-50 hover:text-[#2864D8]"
                }`}
              >
                {active && (
                  <span className="absolute right-0 top-2 bottom-2 w-[3px] rounded-l-full bg-[#2864D8]" />
                )}

                <span
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition ${
                    active
                      ? "bg-[#2864D8] text-white shadow-md shadow-blue-600/20"
                      : "bg-slate-100 text-slate-500 group-hover:bg-blue-50 group-hover:text-blue-600"
                  }`}
                >
                  <MenuIcon name={item.icon} />
                </span>

                <span className="flex-1">{item.label}</span>

                {active && (
                  <span className="h-2 w-2 rounded-full bg-[#2864D8]" />
                )}
              </Link>
            );
          })}
        </nav>

        {/* تذييل القائمة */}
        <div className="border-t border-slate-100 bg-slate-50/80 px-5 py-4">
          <p className="text-center text-xs font-semibold text-slate-500">
            مدير موزعي الإنترنت
          </p>
          <p className="mt-1 text-center text-[10px] text-slate-400">
            نظام إدارة نقاط البيع والتوزيع
          </p>
        </div>
      </aside>

      {/* محتوى التطبيق */}
      <main className="min-h-screen">
        {!isHome && (
          <div className="flex items-center px-4 pb-2 pt-4 sm:px-6">
            <button
              type="button"
              onClick={() => router.replace("/")}
              className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-600 shadow-sm transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700 active:scale-95"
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
