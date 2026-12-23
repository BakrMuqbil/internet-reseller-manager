
import Link from "next/link";

const homeItems = [
  {
    title: "لوحة التحكم",
    description: "ملخص شامل لحركة النظام",
    href: "/dashboard",
    icon: "▦",
  },
  {
    title: "نقاط البيع",
    description: "إدارة نقاط البيع وأرصدتها",
    href: "/resellers",
    icon: "▣",
  },
  {
    title: "الفئات",
    description: "إدارة فئات كروت الإنترنت",
    href: "/categories",
    icon: "▤",
  },
  {
    title: "التسليمات",
    description: "إدارة سندات تسليم الكروت",
    href: "/deliveries",
    icon: "⇧",
  },
  {
    title: "التحصيلات",
    description: "تسجيل المبالغ المستلمة",
    href: "/payments",
    icon: "⇩",
  },
  {
    title: "الحسابات",
    description: "الأرصدة وكشوف الحسابات",
    href: "/accounts",
    icon: "▥",
  },
  {
    title: "التقارير",
    description: "التقارير المالية والإحصائية",
    href: "/reports",
    icon: "▧",
  },
  {
    title: "النسخ الاحتياطي",
    description: "حفظ واستعادة بيانات النظام",
    href: "/backup",
    icon: "◫",
  },
  {
    title: "الإعدادات",
    description: "إعدادات التطبيق",
    href: "/settings",
    icon: "⚙",
  },
];

export default function HomePage() {
  return (
    <div className="min-h-screen bg-slate-950 px-4 pb-8 pt-20 text-white sm:px-6">
      <div className="mx-auto max-w-xl">
        <header className="mb-8 text-center">
          <div className="mb-3 text-4xl font-bold text-orange-500">
            مدير موزعي الإنترنت
          </div>
          <h1 className="text-xl font-bold text-white">
            القائمة الرئيسية
          </h1>
          <p className="mt-2 text-sm text-slate-400">
            اختر القسم الذي تريد العمل عليه
          </p>
        </header>

        <div className="grid grid-cols-2 gap-4">
          {homeItems.map((item, index) => (
            <Link
              key={item.href}
              href={item.href}
              className={`group flex min-h-40 flex-col items-center justify-center rounded-2xl border border-slate-800 bg-slate-900 p-4 text-center shadow-lg transition duration-200 hover:border-orange-500 hover:bg-slate-800 active:scale-95 ${
                index === 8
                  ? "col-span-2 mx-auto w-[calc(50%-0.5rem)]"
                  : ""
              }`}
            >
              <span className="mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-orange-500/10 text-4xl text-orange-500 transition group-hover:bg-orange-500 group-hover:text-white">
                {item.icon}
              </span>

              <span className="text-base font-bold text-white">
                {item.title}
              </span>

              <span className="mt-2 text-xs leading-5 text-slate-400">
                {item.description}
              </span>
            </Link>
          ))}
        </div>

        <footer className="mt-8 text-center text-xs text-slate-500">
          مدير موزعي الإنترنت
        </footer>
      </div>
    </div>
  );
}
