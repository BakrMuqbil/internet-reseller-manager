
"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";

import { dashboardService } from "@/lib/repositories/dashboard/dashboard.service";

import type {
  DashboardOverview,
  DashboardOperation,
} from "@/lib/repositories/dashboard/dashboard.types";

function getLocalDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function formatNumber(value: number): string {
  return new Intl.NumberFormat("en-US").format(value);
}

function formatMoney(value: number): string {
  return `${formatNumber(value)} ر.ي`;
}

function formatDate(value: string): string {
  if (!value) return "-";

  const date = new Date(`${value.slice(0, 10)}T00:00:00`);

  if (Number.isNaN(date.getTime())) return value;

  return new Intl.DateTimeFormat("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  }).format(date);
}

function getOperationInfo(type: DashboardOperation["type"]) {
  switch (type) {
    case "delivery":
      return {
        title: "تسليم كروت",
        color: "bg-blue-50 text-blue-700",
        icon: "⇧",
        sign: "+",
        href: "/deliveries",
      };

    case "payment":
      return {
        title: "تحصيل دفعة",
        color: "bg-emerald-50 text-emerald-700",
        icon: "⇩",
        sign: "-",
        href: "/payments",
      };

    case "return":
      return {
        title: "مرتجع",
        color: "bg-orange-50 text-orange-700",
        icon: "↩",
        sign: "-",
        href: null,
      };
  }
}

interface StatCardProps {
  title: string;
  value: string;
  description: string;
  icon: string;
  theme: string;
  href?: string;
}

function StatCard({
  title,
  value,
  description,
  icon,
  theme,
  href,
}: StatCardProps) {
  const content = (
    <div className="group relative h-full overflow-hidden rounded-2xl border border-slate-100 bg-white p-5 shadow-sm transition duration-200 hover:-translate-y-1 hover:shadow-lg">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-medium text-slate-500">
            {title}
          </p>

          <p className="mt-4 break-words text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
            {value}
          </p>

          <p className="mt-2 text-xs text-slate-400">
            {description}
          </p>
        </div>

        <div className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl text-2xl ${theme}`}>
          {icon}
        </div>
      </div>

      <div className="absolute bottom-0 right-0 h-1 w-0 bg-blue-600 transition-all duration-300 group-hover:w-full" />
    </div>
  );

  if (href) {
    return (
      <Link href={href} className="block h-full">
        {content}
      </Link>
    );
  }

  return content;
}

function SectionTitle({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <div>
      <h2 className="text-lg font-bold text-slate-900">
        {title}
      </h2>
      <p className="mt-1 text-xs text-slate-400">
        {description}
      </p>
    </div>
  );
}

export default function Home() {
  const now = new Date();

  const [fromDate, setFromDate] = useState(
    getLocalDate(new Date(now.getFullYear(), now.getMonth(), 1)),
  );

  const [toDate, setToDate] = useState(getLocalDate(now));

  const [data, setData] = useState<DashboardOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const result = await dashboardService.getOverview(
        fromDate,
        toDate,
      );

      setData(result);
    } catch (err) {
      console.error("Dashboard loading error:", err);

      setError(
        err instanceof Error
          ? err.message
          : "تعذر تحميل بيانات لوحة التحكم.",
      );
    } finally {
      setLoading(false);
    }
  }, [fromDate, toDate]);

  useEffect(() => {
    void loadDashboard();
  }, [loadDashboard]);

  const summary = data?.summary;

  return (
    <div dir="rtl" className="min-h-screen bg-slate-50">

      {/* Header */}
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center justify-between gap-4 pr-14">
            <div>
              <div className="mb-2 flex items-center gap-2 text-xs font-semibold text-blue-600">
                <span className="h-2 w-2 rounded-full bg-emerald-500" />
                نظام إدارة موزعي الإنترنت
              </div>

              <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
                لوحة التحكم
              </h1>

              <p className="mt-2 text-sm text-slate-500">
                ملخص شامل لحركة نقاط البيع والأرصدة المالية
              </p>
            </div>

            <button
              type="button"
              onClick={() => void loadDashboard()}
              disabled={loading}
              className="flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 disabled:opacity-50"
            >
              <span className="text-lg">
                {loading ? "…" : "↻"}
              </span>
              تحديث البيانات
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-7xl space-y-8 px-4 py-6 sm:px-6 lg:px-8">

        {/* Date filter */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-bold text-slate-900">
                فترة العمليات
              </h2>
              <p className="mt-1 text-xs text-slate-400">
                حدد الفترة لعرض إحصائيات النشاط
              </p>
            </div>

            <span className="rounded-lg bg-blue-50 px-3 py-2 text-xs font-semibold text-blue-700">
              تصفية حسب التاريخ
            </span>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <label className="block">
              <span className="mb-2 block text-xs font-semibold text-slate-500">
                من تاريخ
              </span>
              <input
                type="date"
                value={fromDate}
                max={toDate}
                onChange={(event) => setFromDate(event.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-800 outline-none transition focus:border-blue-500 focus:bg-white focus:ring-2 focus:ring-blue-100"
              />
            </label>

            <label className="block">
              <span className="mb-2 block text-xs font-semibold text-slate-500">
                إلى تاريخ
              </span>
              <input
                type="date"
                value={toDate}
                min={fromDate}
                onChange={(event) => setToDate(event.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-800 outline-none transition focus:border-blue-500 focus:bg-white focus:ring-2 focus:ring-blue-100"
              />
            </label>
          </div>
        </section>

        {/* Error */}
        {error && (
          <div className="rounded-2xl border border-red-200 bg-red-50 p-5 text-sm text-red-700">
            <p className="font-bold">تعذر تحميل لوحة التحكم</p>
            <p className="mt-2 break-words">{error}</p>

            <button
              type="button"
              onClick={() => void loadDashboard()}
              className="mt-3 rounded-lg bg-red-100 px-4 py-2 font-semibold hover:bg-red-200"
            >
              إعادة المحاولة
            </button>
          </div>
        )}

        {/* Loading */}
        {loading && !data && (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, index) => (
              <div
                key={index}
                className="h-36 animate-pulse rounded-2xl bg-slate-200"
              />
            ))}
          </div>
        )}

        {data && (
          <>
            {/* Financial balances */}
            <section className="space-y-4">
              <SectionTitle
                title="الأرصدة المالية"
                description="الوضع المالي الحالي لجميع نقاط البيع"
              />

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <StatCard
                  title="إجمالي المبالغ المستحقة"
                  value={formatMoney(summary?.total_receivables ?? 0)}
                  description="إجمالي الديون المستحقة على نقاط البيع"
                  icon="↗"
                  theme="bg-red-50 text-red-600"
                  href="/accounts"
                />

                <StatCard
                  title="إجمالي الأرصدة الدائنة"
                  value={formatMoney(summary?.total_payables ?? 0)}
                  description="إجمالي الأرصدة لصالح نقاط البيع"
                  icon="↙"
                  theme="bg-emerald-50 text-emerald-600"
                  href="/accounts"
                />
              </div>
            </section>

            {/* Activity */}
            <section className="space-y-4">
              <div className="flex flex-wrap items-end justify-between gap-2">
                <SectionTitle
                  title="النشاط التشغيلي"
                  description="إحصائيات العمليات خلال الفترة المحددة"
                />

                <span className="text-xs text-slate-400">
                  {formatDate(fromDate)} — {formatDate(toDate)}
                </span>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
                <StatCard
                  title="نقاط البيع النشطة"
                  value={formatNumber(summary?.active_resellers ?? 0)}
                  description="عدد نقاط البيع المفعلة"
                  icon="🏪"
                  theme="bg-violet-50 text-violet-600"
                  href="/resellers"
                />

                <StatCard
                  title="إجمالي التسليمات"
                  value={formatMoney(summary?.period_deliveries ?? 0)}
                  description="قيمة سندات التسليم المعتمدة"
                  icon="📦"
                  theme="bg-blue-50 text-blue-600"
                  href="/deliveries"
                />

                <StatCard
                  title="إجمالي التحصيلات"
                  value={formatMoney(summary?.period_payments ?? 0)}
                  description="قيمة سندات التحصيل المعتمدة"
                  icon="💰"
                  theme="bg-emerald-50 text-emerald-600"
                  href="/payments"
                />

                <StatCard
                  title="إجمالي المرتجعات"
                  value={formatMoney(summary?.period_returns ?? 0)}
                  description="قيمة المرتجعات المعتمدة"
                  icon="↩"
                  theme="bg-orange-50 text-orange-600"
                />
              </div>
            </section>

            {/* Top debtors */}
            <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-5">
                <div>
                  <h2 className="font-bold text-slate-900">
                    أعلى نقاط البيع مديونية
                  </h2>
                  <p className="mt-1 text-xs text-slate-400">
                    ترتيب نقاط البيع حسب الرصيد المدين الحالي
                  </p>
                </div>

                <Link
                  href="/accounts"
                  className="rounded-lg bg-blue-50 px-3 py-2 text-xs font-bold text-blue-700 transition hover:bg-blue-100"
                >
                  عرض الحسابات ←
                </Link>
              </div>

              {data.top_debtors.length === 0 ? (
                <div className="p-10 text-center">
                  <div className="text-3xl">✓</div>
                  <p className="mt-3 text-sm text-slate-500">
                    لا توجد نقاط بيع مدينة حالياً.
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-slate-100">
                  {data.top_debtors.map((debtor, index) => (
                    <div
                      key={debtor.reseller_id}
                      className="flex items-center justify-between gap-3 px-5 py-4 transition hover:bg-slate-50"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-sm font-bold ${
                          index === 0
                            ? "bg-red-100 text-red-700"
                            : "bg-slate-100 text-slate-600"
                        }`}>
                          {formatNumber(index + 1)}
                        </span>

                        <div className="min-w-0">
                          <p className="truncate text-sm font-bold text-slate-800">
                            {debtor.reseller_name}
                          </p>
                          <p className="mt-1 text-xs text-slate-400">
                            نقطة بيع مدين
                          </p>
                        </div>
                      </div>

                      <div className="shrink-0 text-left">
                        <p className="text-sm font-extrabold text-red-600">
                          {formatMoney(debtor.balance)}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* Latest operations */}
            <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-5">
                <div>
                  <h2 className="font-bold text-slate-900">
                    آخر العمليات
                  </h2>
                  <p className="mt-1 text-xs text-slate-400">
                    أحدث سندات التسليم والتحصيل والمرتجعات
                  </p>
                </div>

                <Link
                  href="/reports"
                  className="rounded-lg bg-slate-100 px-3 py-2 text-xs font-bold text-slate-600 transition hover:bg-slate-200"
                >
                  عرض التقارير
                </Link>
              </div>

              {data.latest_operations.length === 0 ? (
                <div className="p-10 text-center">
                  <div className="text-3xl">📋</div>
                  <p className="mt-3 text-sm text-slate-500">
                    لا توجد عمليات مسجلة حتى الآن.
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-slate-100">
                  {data.latest_operations.map((operation) => {
                    const info = getOperationInfo(operation.type);

                    const content = (
                      <div className="flex items-center justify-between gap-3 px-5 py-4 transition hover:bg-slate-50">
                        <div className="flex min-w-0 items-center gap-3">
                          <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-lg ${info.color}`}>
                            {info.icon}
                          </span>

                          <div className="min-w-0">
                            <p className="truncate text-sm font-bold text-slate-800">
                              {operation.reseller_name}
                            </p>

                            <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-400">
                              <span>{info.title}</span>
                              <span>•</span>
                              <span>{operation.document_number}</span>
                              <span>•</span>
                              <span>{formatDate(operation.operation_date)}</span>
                            </div>
                          </div>
                        </div>

                        <span className="shrink-0 text-sm font-extrabold text-slate-800">
                          {info.sign} {formatMoney(operation.amount)}
                        </span>
                      </div>
                    );

                    return info.href ? (
                      <Link
                        key={`${operation.type}-${operation.id}`}
                        href={info.href}
                        className="block"
                      >
                        {content}
                      </Link>
                    ) : (
                      <div key={`${operation.type}-${operation.id}`}>
                        {content}
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          </>
        )}

        {/* Footer */}
        <footer className="pb-6 pt-2 text-center text-xs text-slate-400">
          مدير موزعي الإنترنت
        </footer>
      </div>
    </div>
  );
}
