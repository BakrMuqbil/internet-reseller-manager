
"use client";

import { useCallback, useEffect, useState } from "react";
import { reportService } from "@/lib/services/report.service";
import type {
  DeliveryReport,
  PaymentReport,
  PeriodSummaryReport,
  ReportDateFilters,
  ResellerBalanceReport,
} from "@/lib/repositories/report.types";
import { resellerService } from "@/lib/services/reseller.service";
import type { Reseller } from "@/lib/repositories/reseller.types";

const COLORS = {
  navy: "#17243B",
  blue: "#2864D8",
  muted: "#718096",
  border: "#E5EAF2",
  background: "#F3F6FB",
};

const formatMoney = (amount: number) =>
  `${amount.toLocaleString("en-US")} ر.ي`;

const today = () => {
  const date = new Date();
  const offset = date.getTimezoneOffset();
  return new Date(date.getTime() - offset * 60000)
    .toISOString()
    .slice(0, 10);
};

const INPUT_CLASS =
  "h-11 w-full rounded-xl border border-[#E5EAF2] bg-white px-3 text-sm text-[#17243B] outline-none transition focus:border-[#2864D8] focus:ring-2 focus:ring-blue-100";

function SectionTitle({
  title,
  description,
  action,
}: {
  title: string;
  description?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
      <div>
        <h2 className="font-bold text-[#17243B]">{title}</h2>
        {description && (
          <p className="mt-1 text-xs text-[#718096]">{description}</p>
        )}
      </div>
      {action}
    </div>
  );
}

function SummaryCard({
  title,
  value,
  detail,
  icon,
  accent = "blue",
}: {
  title: string;
  value: string;
  detail: string;
  icon: string;
  accent?: "blue" | "green" | "orange";
}) {
  const styles = {
    blue: "bg-blue-50 text-blue-700",
    green: "bg-emerald-50 text-emerald-700",
    orange: "bg-orange-50 text-orange-700",
  };

  return (
    <div className="rounded-2xl border border-[#E5EAF2] bg-white p-4 shadow-sm">
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm font-medium text-[#718096]">{title}</p>
        <span className={`flex h-10 w-10 items-center justify-center rounded-xl text-lg ${styles[accent]}`}>
          {icon}
        </span>
      </div>
      <p className="mt-3 text-xl font-extrabold text-[#17243B]">
        {value}
      </p>
      <p className="mt-1 text-xs text-[#94A3B8]">{detail}</p>
    </div>
  );
}

function SmallStat({
  title,
  value,
  color = "normal",
}: {
  title: string;
  value: number;
  color?: "normal" | "red" | "green";
}) {
  const valueColor = {
    normal: "text-[#17243B]",
    red: "text-red-600",
    green: "text-emerald-600",
  };

  return (
    <div className="rounded-xl bg-[#F7F9FC] p-3">
      <p className="text-xs text-[#718096]">{title}</p>
      <p className={`mt-2 text-2xl font-extrabold ${valueColor[color]}`}>
        {value.toLocaleString("en-US")}
      </p>
    </div>
  );
}

function EmptyMessage() {
  return (
    <div className="rounded-xl border border-dashed border-[#E5EAF2] bg-[#F9FAFC] p-6 text-center">
      <p className="text-sm text-[#718096]">
        لا توجد بيانات في الفترة المحددة.
      </p>
    </div>
  );
}

function LoadingState() {
  return (
    <div className="rounded-2xl border border-[#E5EAF2] bg-white p-8 text-center">
      <div className="mx-auto mb-3 h-8 w-8 animate-spin rounded-full border-4 border-blue-100 border-t-[#2864D8]" />
      <p className="text-sm text-[#718096]">جاري تحميل التقارير...</p>
    </div>
  );
}

function BalanceTable({
  balances,
}: {
  balances: ResellerBalanceReport;
}) {
  return (
    <section className="rounded-2xl border border-[#E5EAF2] bg-white p-4 shadow-sm">
      <SectionTitle
        title="تفاصيل أرصدة نقاط البيع"
        description="عرض إجمالي المدين والدائن والرصيد الحالي لكل نقطة بيع"
      />

      <div className="overflow-x-auto">
        <table className="w-full min-w-[600px] text-right text-sm">
          <thead>
            <tr className="border-b border-[#E5EAF2] bg-[#F7F9FC] text-[#718096]">
              <th className="rounded-r-lg p-3 font-semibold">نقطة البيع</th>
              <th className="p-3 font-semibold">مدين</th>
              <th className="p-3 font-semibold">دائن</th>
              <th className="rounded-l-lg p-3 font-semibold">الرصيد</th>
            </tr>
          </thead>
          <tbody>
            {balances.balances.map((item) => (
              <tr
                key={item.reseller_id}
                className="border-b border-[#F0F3F8] last:border-0"
              >
                <td className="p-3 font-semibold text-[#17243B]">
                  {item.reseller_name}
                </td>
                <td className="p-3 text-red-600">
                  {formatMoney(item.total_debit)}
                </td>
                <td className="p-3 text-emerald-600">
                  {formatMoney(item.total_credit)}
                </td>
                <td className="p-3">
                  <div className={`font-bold ${
                    item.balance > 0
                      ? "text-red-600"
                      : item.balance < 0
                        ? "text-emerald-600"
                        : "text-[#718096]"
                  }`}>
                    {formatMoney(item.balance)}
                  </div>
                  <span className="text-xs text-[#94A3B8]">
                    {item.balance > 0
                      ? "عليه"
                      : item.balance < 0
                        ? "له"
                        : "مسدد"}
                  </span>
                </td>
              </tr>
            ))}
            {balances.balances.length === 0 && (
              <tr>
                <td colSpan={4} className="p-5">
                  <EmptyMessage />
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function ReportListItem({
  name,
  documentNumber,
  date,
  amount,
  amountColor = "normal",
}: {
  name: string;
  documentNumber: string;
  date: string;
  amount: number;
  amountColor?: "normal" | "green";
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E5EAF2] p-3 transition hover:bg-[#F9FAFC]">
      <div className="min-w-0">
        <p className="truncate text-sm font-bold text-[#17243B]">
          {name}
        </p>
        <p className="mt-1 text-xs text-[#94A3B8]">
          {documentNumber} <span className="mx-1">•</span> {date}
        </p>
      </div>
      <p className={`text-sm font-extrabold ${
        amountColor === "green" ? "text-emerald-600" : "text-[#17243B]"
      }`}>
        {formatMoney(amount)}
      </p>
    </div>
  );
}

export default function ReportsPage() {
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState(today());
  const [resellerId, setResellerId] = useState("");

  const [resellers, setResellers] = useState<Reseller[]>([]);
  const [summary, setSummary] = useState<PeriodSummaryReport | null>(null);
  const [deliveries, setDeliveries] = useState<DeliveryReport | null>(null);
  const [payments, setPayments] = useState<PaymentReport | null>(null);
  const [balances, setBalances] = useState<ResellerBalanceReport | null>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadReports = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const filters: ReportDateFilters = {
        ...(fromDate ? { from_date: fromDate } : {}),
        ...(toDate ? { to_date: toDate } : {}),
        ...(resellerId ? { reseller_id: Number(resellerId) } : {}),
      };

      const [
        resellerList,
        periodSummary,
        deliveryReport,
        paymentReport,
        balanceReport,
      ] = await Promise.all([
        resellerService.list(),
        reportService.getPeriodSummary(filters),
        reportService.getDeliveryReport(filters),
        reportService.getPaymentReport(filters),
        reportService.getResellerBalanceReport(),
      ]);

      setResellers(resellerList);
      setSummary(periodSummary);
      setDeliveries(deliveryReport);
      setPayments(paymentReport);
      setBalances(balanceReport);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "تعذر تحميل التقارير."
      );
    } finally {
      setLoading(false);
    }
  }, [fromDate, toDate, resellerId]);

  useEffect(() => {
    void loadReports();
  }, [loadReports]);

  const resetFilters = () => {
    setFromDate("");
    setToDate(today());
    setResellerId("");
  };

  return (
    <main
      dir="rtl"
      className="min-h-screen bg-[#F3F6FB] px-4 pb-10 pt-5 text-[#17243B] sm:px-6 sm:pt-6"
    >
      <div className="mx-auto max-w-6xl space-y-5">

        {/* Header */}
        <header className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-extrabold text-[#17243B]">
              التقارير
            </h1>
            <p className="mt-1 text-sm text-[#718096]">
              نظرة شاملة على الحركة المالية وأرصدة نقاط البيع.
            </p>
          </div>

          <button
            onClick={() => void loadReports()}
            disabled={loading}
            className="flex h-10 items-center gap-2 rounded-xl bg-[#2864D8] px-4 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 disabled:opacity-50"
          >
            <span>↻</span>
            تحديث التقارير
          </button>
        </header>

        {/* Filters */}
        <section className="rounded-2xl border border-[#E5EAF2] bg-white p-4 shadow-sm">
          <div className="mb-4 flex items-center justify-between gap-2">
            <div>
              <h2 className="font-bold text-[#17243B]">
                تصفية التقارير
              </h2>
              <p className="mt-1 text-xs text-[#94A3B8]">
                حدد الفترة ونقطة البيع المطلوبة.
              </p>
            </div>
            <span className="text-xl">⌕</span>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <label className="space-y-1.5 text-sm">
              <span className="font-medium text-[#526176]">من تاريخ</span>
              <input
                type="date"
                value={fromDate}
                onChange={(e) => setFromDate(e.target.value)}
                className={INPUT_CLASS}
              />
            </label>

            <label className="space-y-1.5 text-sm">
              <span className="font-medium text-[#526176]">إلى تاريخ</span>
              <input
                type="date"
                value={toDate}
                onChange={(e) => setToDate(e.target.value)}
                className={INPUT_CLASS}
              />
            </label>

            <label className="space-y-1.5 text-sm">
              <span className="font-medium text-[#526176]">نقطة البيع</span>
              <select
                value={resellerId}
                onChange={(e) => setResellerId(e.target.value)}
                className={INPUT_CLASS}
              >
                <option value="">جميع نقاط البيع</option>
                {resellers.map((reseller) => (
                  <option key={reseller.id} value={reseller.id}>
                    {reseller.name}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            <button
              onClick={() => void loadReports()}
              disabled={loading}
              className="h-10 rounded-xl bg-[#2864D8] px-5 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:opacity-50"
            >
              تطبيق الفلاتر
            </button>

            <button
              onClick={resetFilters}
              className="h-10 rounded-xl border border-[#E5EAF2] bg-white px-5 text-sm font-semibold text-[#526176] transition hover:bg-[#F7F9FC]"
            >
              إعادة ضبط
            </button>
          </div>
        </section>

        {/* Error */}
        {error && (
          <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            {error}
          </div>
        )}

        {loading ? (
          <LoadingState />
        ) : (
          <>
            {/* Financial Summary */}
            {summary && (
              <section>
                <SectionTitle
                  title="ملخص الحركة المالية"
                  description="إجمالي العمليات خلال الفترة المحددة"
                />

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <SummaryCard
                    title="إجمالي التسليمات"
                    value={formatMoney(summary.total_deliveries)}
                    detail={`${summary.deliveries_count} سند تسليم`}
                    icon="↗"
                    accent="blue"
                  />

                  <SummaryCard
                    title="إجمالي التحصيلات"
                    value={formatMoney(summary.total_payments)}
                    detail={`${summary.payments_count} سند تحصيل`}
                    icon="↙"
                    accent="green"
                  />

                  <SummaryCard
                    title="صافي الحركة"
                    value={formatMoney(summary.net_movement)}
                    detail="التسليمات ناقص التحصيلات"
                    icon="⇄"
                    accent="orange"
                  />
                </div>
              </section>
            )}

            {/* Reseller Balances */}
            {balances && (
              <section className="rounded-2xl border border-[#E5EAF2] bg-white p-4 shadow-sm">
                <SectionTitle
                  title="ملخص أرصدة نقاط البيع"
                  description="الحالة الإجمالية للأرصدة المسجلة"
                />

                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  <SmallStat
                    title="عدد نقاط البيع"
                    value={balances.total_resellers}
                  />
                  <SmallStat
                    title="نقاط بيع مدينة"
                    value={balances.debtor_count}
                    color="red"
                  />
                  <SmallStat
                    title="نقاط بيع دائنة"
                    value={balances.creditor_count}
                    color="green"
                  />
                  <SmallStat
                    title="أرصدة صفرية"
                    value={balances.balanced_count}
                  />
                </div>

                <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="rounded-xl bg-red-50 p-4">
                    <p className="text-sm text-red-700">
                      إجمالي ديون نقاط البيع
                    </p>
                    <p className="mt-2 text-xl font-extrabold text-red-700">
                      {formatMoney(balances.total_debt)}
                    </p>
                  </div>

                  <div className="rounded-xl bg-emerald-50 p-4">
                    <p className="text-sm text-emerald-700">
                      إجمالي أرصدة نقاط البيع الدائنة
                    </p>
                    <p className="mt-2 text-xl font-extrabold text-emerald-700">
                      {formatMoney(balances.total_credit_balance)}
                    </p>
                  </div>
                </div>
              </section>
            )}

            {balances && <BalanceTable balances={balances} />}

            {/* Deliveries */}
            {deliveries && (
              <section className="rounded-2xl border border-[#E5EAF2] bg-white p-4 shadow-sm">
                <SectionTitle
                  title="تقرير التسليمات"
                  description="سندات التسليم المسجلة خلال الفترة"
                  action={
                    <span className="rounded-lg bg-blue-50 px-3 py-2 text-xs font-bold text-blue-700">
                      {deliveries.total_count} سند
                    </span>
                  }
                />

                <div className="mb-4 rounded-xl bg-[#F7F9FC] p-3">
                  <p className="text-xs text-[#718096]">
                    إجمالي قيمة التسليمات
                  </p>
                  <p className="mt-1 text-lg font-extrabold text-[#17243B]">
                    {formatMoney(deliveries.total_amount)}
                  </p>
                </div>

                <div className="space-y-2">
                  {deliveries.deliveries.map((item) => (
                    <ReportListItem
                      key={item.id}
                      name={item.reseller_name}
                      documentNumber={item.document_number}
                      date={item.document_date}
                      amount={item.total_amount}
                    />
                  ))}

                  {deliveries.deliveries.length === 0 && <EmptyMessage />}
                </div>
              </section>
            )}

            {/* Payments */}
            {payments && (
              <section className="rounded-2xl border border-[#E5EAF2] bg-white p-4 shadow-sm">
                <SectionTitle
                  title="تقرير التحصيلات"
                  description="سندات التحصيل المسجلة خلال الفترة"
                  action={
                    <span className="rounded-lg bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-700">
                      {payments.total_count} سند
                    </span>
                  }
                />

                <div className="mb-4 rounded-xl bg-emerald-50 p-3">
                  <p className="text-xs text-emerald-700">
                    إجمالي قيمة التحصيلات
                  </p>
                  <p className="mt-1 text-lg font-extrabold text-emerald-700">
                    {formatMoney(payments.total_amount)}
                  </p>
                </div>

                <div className="space-y-2">
                  {payments.payments.map((item) => (
                    <ReportListItem
                      key={item.id}
                      name={item.reseller_name}
                      documentNumber={item.document_number}
                      date={item.payment_date}
                      amount={item.amount}
                      amountColor="green"
                    />
                  ))}

                  {payments.payments.length === 0 && <EmptyMessage />}
                </div>
              </section>
            )}
          </>
        )}
      </div>
    </main>
  );
}
