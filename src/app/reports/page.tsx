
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

const formatMoney = (amount: number) =>
  `${amount.toLocaleString("en-US")} ر.ي`;

const today = () => {
  const date = new Date();
  const offset = date.getTimezoneOffset();
  return new Date(date.getTime() - offset * 60000)
    .toISOString()
    .slice(0, 10);
};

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
    <main dir="rtl" className="min-h-screen bg-slate-50 p-4 text-slate-800">
      <div className="mx-auto max-w-6xl space-y-5">
        <header>
          <h1 className="text-2xl font-bold">التقارير</h1>
          <p className="mt-1 text-sm text-slate-500">
            ملخص الحركة المالية وأرصدة نقاط البيع والتسليمات والتحصيلات.
          </p>
        </header>

        <section className="rounded-xl border bg-white p-4 shadow-sm">
          <h2 className="mb-4 font-bold">تصفية التقارير</h2>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <label className="text-sm">
              <span className="mb-1 block">من تاريخ</span>
              <input
                type="date"
                value={fromDate}
                onChange={(e) => setFromDate(e.target.value)}
                className="w-full rounded-lg border p-2"
              />
            </label>

            <label className="text-sm">
              <span className="mb-1 block">إلى تاريخ</span>
              <input
                type="date"
                value={toDate}
                onChange={(e) => setToDate(e.target.value)}
                className="w-full rounded-lg border p-2"
              />
            </label>

            <label className="text-sm">
              <span className="mb-1 block">نقطة البيع</span>
              <select
                value={resellerId}
                onChange={(e) => setResellerId(e.target.value)}
                className="w-full rounded-lg border p-2"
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
              className="rounded-lg bg-blue-600 px-5 py-2 text-white disabled:opacity-50"
            >
              تحديث التقارير
            </button>

            <button
              onClick={resetFilters}
              className="rounded-lg border px-5 py-2"
            >
              إعادة ضبط الفلاتر
            </button>
          </div>
        </section>

        {error && (
          <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
            {error}
          </div>
        )}

        {loading ? (
          <div className="rounded-xl bg-white p-8 text-center text-slate-500">
            جاري تحميل التقارير...
          </div>
        ) : (
          <>
            {summary && (
              <section>
                <h2 className="mb-3 font-bold">ملخص الحركة المالية</h2>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <SummaryCard
                    title="إجمالي التسليمات"
                    value={formatMoney(summary.total_deliveries)}
                    detail={`${summary.deliveries_count} سند`}
                  />
                  <SummaryCard
                    title="إجمالي التحصيلات"
                    value={formatMoney(summary.total_payments)}
                    detail={`${summary.payments_count} سند`}
                  />
                  <SummaryCard
                    title="صافي الحركة"
                    value={formatMoney(summary.net_movement)}
                    detail="التسليمات ناقص التحصيلات"
                  />
                </div>
              </section>
            )}

            {balances && (
              <section className="rounded-xl border bg-white p-4 shadow-sm">
                <h2 className="mb-3 font-bold">ملخص أرصدة نقاط البيع</h2>

                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  <SmallStat title="عدد نقاط البيع" value={balances.total_resellers} />
                  <SmallStat title="نقاط بيع مدينة" value={balances.debtor_count} />
                  <SmallStat title="نقاط بيع دائنة" value={balances.creditor_count} />
                  <SmallStat title="أرصدة صفرية" value={balances.balanced_count} />
                </div>

                <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="rounded-lg bg-red-50 p-3">
                    <p className="text-sm text-red-700">إجمالي ديون نقاط البيع</p>
                    <p className="mt-1 font-bold text-red-800">
                      {formatMoney(balances.total_debt)}
                    </p>
                  </div>
                  <div className="rounded-lg bg-green-50 p-3">
                    <p className="text-sm text-green-700">إجمالي أرصدة نقاط البيع الدائنة</p>
                    <p className="mt-1 font-bold text-green-800">
                      {formatMoney(balances.total_credit_balance)}
                    </p>
                  </div>
                </div>

                <h3 className="mb-2 mt-5 font-semibold">تفاصيل الأرصدة</h3>
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[520px] text-right text-sm">
                    <thead className="bg-slate-100">
                      <tr>
                        <th className="p-3">نقطة البيع</th>
                        <th className="p-3">مدين</th>
                        <th className="p-3">دائن</th>
                        <th className="p-3">الرصيد</th>
                      </tr>
                    </thead>
                    <tbody>
                      {balances.balances.map((item) => (
                        <tr key={item.reseller_id} className="border-b">
                          <td className="p-3">{item.reseller_name}</td>
                          <td className="p-3">{formatMoney(item.total_debit)}</td>
                          <td className="p-3">{formatMoney(item.total_credit)}</td>
                          <td className={`p-3 font-semibold ${
                            item.balance > 0
                              ? "text-red-600"
                              : item.balance < 0
                                ? "text-green-600"
                                : "text-slate-600"
                          }`}>
                            {formatMoney(item.balance)}
                            <span className="mr-1 text-xs">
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
                          <td colSpan={4} className="p-5 text-center text-slate-500">
                            لا توجد نقاط بيع.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </section>
            )}

            {deliveries && (
              <section className="rounded-xl border bg-white p-4 shadow-sm">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <h2 className="font-bold">تقرير التسليمات</h2>
                  <span className="text-sm text-slate-500">
                    {deliveries.total_count} سند — {formatMoney(deliveries.total_amount)}
                  </span>
                </div>

                <div className="space-y-2">
                  {deliveries.deliveries.map((item) => (
                    <div
                      key={item.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-lg border p-3 text-sm"
                    >
                      <div>
                        <p className="font-semibold">{item.reseller_name}</p>
                        <p className="text-xs text-slate-500">
                          {item.document_number} — {item.document_date}
                        </p>
                      </div>
                      <p className="font-bold">{formatMoney(item.total_amount)}</p>
                    </div>
                  ))}
                  {deliveries.deliveries.length === 0 && (
                    <EmptyMessage />
                  )}
                </div>
              </section>
            )}

            {payments && (
              <section className="rounded-xl border bg-white p-4 shadow-sm">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <h2 className="font-bold">تقرير التحصيلات</h2>
                  <span className="text-sm text-slate-500">
                    {payments.total_count} سند — {formatMoney(payments.total_amount)}
                  </span>
                </div>

                <div className="space-y-2">
                  {payments.payments.map((item) => (
                    <div
                      key={item.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-lg border p-3 text-sm"
                    >
                      <div>
                        <p className="font-semibold">{item.reseller_name}</p>
                        <p className="text-xs text-slate-500">
                          {item.document_number} — {item.payment_date}
                        </p>
                      </div>
                      <p className="font-bold text-green-700">
                        {formatMoney(item.amount)}
                      </p>
                    </div>
                  ))}
                  {payments.payments.length === 0 && (
                    <EmptyMessage />
                  )}
                </div>
              </section>
            )}
          </>
        )}
      </div>
    </main>
  );
}

function SummaryCard({
  title,
  value,
  detail,
}: {
  title: string;
  value: string;
  detail: string;
}) {
  return (
    <div className="rounded-xl border bg-white p-4 shadow-sm">
      <p className="text-sm text-slate-500">{title}</p>
      <p className="mt-2 text-xl font-bold">{value}</p>
      <p className="mt-1 text-xs text-slate-400">{detail}</p>
    </div>
  );
}

function SmallStat({
  title,
  value,
}: {
  title: string;
  value: number;
}) {
  return (
    <div className="rounded-lg bg-slate-50 p-3">
      <p className="text-xs text-slate-500">{title}</p>
      <p className="mt-1 text-xl font-bold">{value}</p>
    </div>
  );
}

function EmptyMessage() {
  return (
    <p className="rounded-lg bg-slate-50 p-5 text-center text-sm text-slate-500">
      لا توجد بيانات في الفترة المحددة.
    </p>
  );
}
