
import Link from "next/link";

const homeItems = [
  {
    title: "لوحة التحكم",
    description: "ملخص شامل لحركة النظام",
    href: "/dashboard",
    icon: "dashboard",
  },
  {
    title: "نقاط البيع",
    description: "إدارة نقاط البيع وأرصدتها",
    href: "/resellers",
    icon: "store",
  },
  {
    title: "الفئات",
    description: "إدارة فئات كروت الإنترنت",
    href: "/categories",
    icon: "categories",
  },
  {
    title: "التسليمات",
    description: "إدارة سندات تسليم الكروت",
    href: "/deliveries",
    icon: "delivery",
  },
  {
    title: "التحصيلات",
    description: "تسجيل المبالغ المستلمة",
    href: "/payments",
    icon: "payment",
  },
  {
    title: "الحسابات",
    description: "الأرصدة وكشوف الحسابات",
    href: "/accounts",
    icon: "accounts",
  },
  {
    title: "التقارير",
    description: "التقارير المالية والإحصائية",
    href: "/reports",
    icon: "reports",
  },
  {
    title: "النسخ الاحتياطي",
    description: "حفظ واستعادة بيانات النظام",
    href: "/backup",
    icon: "backup",
  },
  {
    title: "الإعدادات",
    description: "إعدادات التطبيق",
    href: "/settings",
    icon: "settings",
  },
];

function HomeIcon({ name }: { name: string }) {
  const common = {
    width: 27,
    height: 27,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.7,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true as const,
  };

  switch (name) {
    case "dashboard":
      return (
        <svg {...common}>
          <rect x="3" y="3" width="8" height="8" rx="2" />
          <rect x="13" y="3" width="8" height="5" rx="2" />
          <rect x="13" y="10" width="8" height="11" rx="2" />
          <rect x="3" y="13" width="8" height="8" rx="2" />
        </svg>
      );

    case "store":
      return (
        <svg {...common}>
          <path d="M3 10h18l-1.5-6h-15L3 10Z" />
          <path d="M5 10v10h14V10M9 20v-6h6v6" />
          <path d="M3 10a3 3 0 0 0 6 0 3 3 0 0 0 6 0 3 3 0 0 0 6 0" />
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

    case "delivery":
      return (
        <svg {...common}>
          <path d="M12 16V3" />
          <path d="m7 8 5-5 5 5" />
          <path d="M5 14v6h14v-6" />
        </svg>
      );

    case "payment":
      return (
        <svg {...common}>
          <path d="M12 3v13" />
          <path d="m7 11 5 5 5-5" />
          <path d="M5 18v3h14v-3" />
        </svg>
      );

    case "accounts":
      return (
        <svg {...common}>
          <rect x="3" y="4" width="18" height="16" rx="2" />
          <path d="M3 9h18M8 9v11M16 9v11" />
        </svg>
      );

    case "reports":
      return (
        <svg {...common}>
          <path d="M4 20V10M10 20V4M16 20v-7M22 20H2" />
        </svg>
      );

    case "backup":
      return (
        <svg {...common}>
          <ellipse cx="12" cy="5" rx="8" ry="3" />
          <path d="M4 5v7c0 1.7 3.6 3 8 3s8-1.3 8-3V5" />
          <path d="M4 12v7c0 1.7 3.6 3 8 3s8-1.3 8-3v-7" />
        </svg>
      );

    case "settings":
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="3" />
          <path d="m19.4 15 .1.1 1.1.9-1.5 2.6-1.4-.5a8 8 0 0 1-1.5.9l-.3 1.5h-3l-.3-1.5a8 8 0 0 1-1.5-.9l-1.4.5-1.5-2.6 1.1-.9a7 7 0 0 1 0-1.8l-1.1-.9 1.5-2.6 1.4.5a8 8 0 0 1 1.5-.9l.3-1.5h3l.3 1.5a8 8 0 0 1 1.5.9l1.4-.5 1.5 2.6-1.1.9a7 7 0 0 1-.1 1.7Z" />
        </svg>
      );

    default:
      return null;
  }
}

export default function HomePage() {
  return (
    <main
      dir="rtl"
      className="min-h-screen bg-[#F3F6FB] px-4 pb-10 pt-15 text-[#17243B] sm:px-6"
    >
      <div className="mx-auto max-w-2xl">
        <header className="mb-7 text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#E8F0FF] text-[#2864D8]">
            <svg
              width="30"
              height="30"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M3 9a14 14 0 0 1 18 0" />
              <path d="M6 12a9 9 0 0 1 12 0" />
              <path d="M9 15a4.5 4.5 0 0 1 6 0" />
              <circle cx="12" cy="19" r="1" fill="currentColor" />
            </svg>
          </div>

          <h1 className="text-2xl font-extrabold tracking-tight text-[#17243B] sm:text-3xl">
            شبكة العمدة
          </h1>

          <p className="mt-2 text-sm font-semibold text-[#64748B]">
            القائمة الرئيسية
          </p>

          <p className="mt-2 text-xs text-[#94A3B8]">
            جميع أدوات الإدارة في مكان واحد
          </p>
        </header>

        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-sm font-bold text-[#334155]">
            أقسام النظام
          </h2>
          <span className="text-xs text-[#94A3B8]">
            9 أقسام
          </span>
        </div>

        <section className="grid grid-cols-2 gap-3.5">
          {homeItems.map((item, index) => (
            <Link
              key={item.href}
              href={item.href}
              className={`group flex min-h-[166px] flex-col items-center justify-center rounded-2xl border border-[#E5EAF2] bg-white px-3 py-5 text-center shadow-[0_3px_12px_rgba(31,52,86,0.04)] transition-all duration-200 hover:-translate-y-1 hover:border-[#B8CCF5] hover:shadow-[0_8px_22px_rgba(31,75,145,0.10)] active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2864D8] focus-visible:ring-offset-2 ${
                index === homeItems.length - 1
                  ? "col-span-2 mx-auto w-[calc(50%-0.4375rem)]"
                  : ""
              }`}
            >
              <span className="mb-3 flex h-13 w-13 items-center justify-center rounded-2xl bg-[#EDF3FF] text-[#2864D8] transition-colors duration-200 group-hover:bg-[#2864D8] group-hover:text-white">
                <HomeIcon name={item.icon} />
              </span>

              <span className="text-[15px] font-bold text-[#1E293B]">
                {item.title}
              </span>

              <span className="mt-2 text-[11px] leading-5 text-[#8793A5]">
                {item.description}
              </span>
            </Link>
          ))}
        </section>

        <footer className="mt-8 border-t border-[#E2E8F0] pt-5 text-center">
          <p className="text-[11px] font-medium text-[#94A3B8]">
            مدير موزعي الإنترنت
          </p>
          <p className="mt-1 text-[10px] text-[#B0BAC8]">
            نظام إدارة نقاط البيع والتوزيع
          </p>
        </footer>
      </div>
    </main>
  );
}
