
"use client";

import { useEffect, useState } from "react";

import { accountService } from "@/lib/services/account.service";

import type {
  AccountBalance,
  AccountStatement,
} from "@/lib/repositories/account.types";

const formatMoney = (amount: number) =>
  `${Math.abs(amount).toLocaleString("en-US")} ر.ي`;

const formatDate = (value: string) => {
  const date = new Date(
    value.length === 10 ? `${value}T00:00:00` : value
  );

  if (Number.isNaN(date.getTime())) return value;

  return date.toLocaleDateString("ar-YE");
};

const getBalanceLabel = (balance: number) => {
  if (balance > 0) return "مدين";
  if (balance < 0) return "دائن";
  return "متوازن";
};

export default function AccountsPage() {
  const [balances, setBalances] = useState<AccountBalance[]>([]);
  const [statement, setStatement] = useState<AccountStatement | null>(null);

  const [selectedReseller, setSelectedReseller] = useState("");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");

  const [loading, setLoading] = useState(true);
  const [statementLoading, setStatementLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    async function loadBalances() {
      try {
        setLoading(true);
        setError("");

        const result = await accountService.listBalances();

        if (active) {
          setBalances(result);
        }
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : "تعذر تحميل أرصدة نقاط البيع."
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    loadBalances();

    return () => {
      active = false;
    };
  }, []);

  async function loadStatement() {
    if (!selectedReseller) {
      setError("يرجى اختيار نقطة بيع أولاً.");
      return;
    }

    try {
      setStatementLoading(true);
      setError("");
      setStatement(null);

      const result = await accountService.getStatement({
        reseller_id: Number(selectedReseller),
        from_date: fromDate || undefined,
        to_date: toDate || undefined,
      });

      setStatement(result);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "تعذر تحميل كشف الحساب."
      );
    } finally {
      setStatementLoading(false);
    }
  }

  const totalDebit = balances.reduce(
    (sum, item) => sum + item.total_debit,
    0
  );

  const totalCredit = balances.reduce(
    (sum, item) => sum + item.total_credit,
    0
  );

  const totalDebt = balances.reduce(
    (sum, item) => sum + Math.max(item.balance, 0),
    0
  );

  const totalCreditBalance = balances.reduce(
    (sum, item) => sum + Math.max(-item.balance, 0),
    0
  );

  return (
    <main dir="rtl" className="mx-auto w-full max-w-6xl space-y-6 p-4 md:p-6">
      <header className="space-y-2">
        <h1 className="text-2xl font-bold text-gray-900">
          الحسابات وكشوف الحسابات
        </h1>

        <p className="text-sm text-gray-500">
          متابعة أرصدة نقاط البيع والحركات المالية.
        </p>
      </header>

      {error && (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700"
        >
          {error}
        </div>
      )}

      <section className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border bg-white p-4">
          <p className="text-sm text-gray-500">عدد نقاط البيع</p>
          <p className="mt-2 text-2xl font-bold text-gray-900">
            {loading ? "..." : balances.length}
          </p>
        </div>

        <div className="rounded-xl border bg-white p-4">
          <p className="text-sm text-gray-500">إجمالي المدين</p>
          <p className="mt-2 text-xl font-bold text-red-600">
            {loading ? "..." : formatMoney(totalDebt)}
          </p>
        </div>

        <div className="rounded-xl border bg-white p-4">
          <p className="text-sm text-gray-500">إجمالي الأرصدة الدائنة</p>
          <p className="mt-2 text-xl font-bold text-green-600">
            {loading ? "..." : formatMoney(totalCreditBalance)}
          </p>
        </div>

        <div className="rounded-xl border bg-white p-4">
          <p className="text-sm text-gray-500">إجمالي التحصيلات</p>
          <p className="mt-2 text-xl font-bold text-blue-600">
            {loading ? "..." : formatMoney(totalCredit)}
          </p>
        </div>
      </section>

      <section className="space-y-4 rounded-xl border bg-white p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-bold text-gray-900">
            أرصدة نقاط البيع
          </h2>

          <span className="text-sm text-gray-500">
            إجمالي التسليمات: {loading ? "..." : formatMoney(totalDebit)}
          </span>
        </div>

        {loading ? (
          <p className="py-8 text-center text-gray-500">
            جارٍ تحميل الأرصدة...
          </p>
        ) : balances.length === 0 ? (
          <p className="py-8 text-center text-gray-500">
            لا توجد نقاط بيع مسجلة.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[600px] text-right text-sm">
              <thead className="bg-gray-50 text-gray-600">
                <tr>
                  <th className="p-3">نقطة البيع</th>
                  <th className="p-3">إجمالي المدين</th>
                  <th className="p-3">إجمالي الدائن</th>
                  <th className="p-3">الرصيد</th>
                  <th className="p-3">الحالة</th>
                </tr>
              </thead>

              <tbody className="divide-y">
                {balances.map((item) => (
                  <tr
                    key={item.reseller_id}
                    className="hover:bg-gray-50"
                  >
                    <td className="p-3 font-medium text-gray-900">
                      {item.reseller_name}
                    </td>

                    <td className="p-3 text-red-600">
                      {formatMoney(item.total_debit)}
                    </td>

                    <td className="p-3 text-green-600">
                      {formatMoney(item.total_credit)}
                    </td>

                    <td
                      className={`p-3 font-bold ${
                        item.balance > 0
                          ? "text-red-600"
                          : item.balance < 0
                            ? "text-green-600"
                            : "text-gray-700"
                      }`}
                    >
                      {formatMoney(item.balance)}
                    </td>

                    <td className="p-3">
                      <span
                        className={`rounded-full px-3 py-1 text-xs font-medium ${
                          item.balance > 0
                            ? "bg-red-100 text-red-700"
                            : item.balance < 0
                              ? "bg-green-100 text-green-700"
                              : "bg-gray-100 text-gray-600"
                        }`}
                      >
                        {getBalanceLabel(item.balance)}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="space-y-4 rounded-xl border bg-white p-4">
        <div>
          <h2 className="text-lg font-bold text-gray-900">
            كشف حساب نقطة بيع
          </h2>

          <p className="mt-1 text-sm text-gray-500">
            اختر نقطة البيع والفترة الزمنية لعرض تفاصيل الحركات.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          <div className="space-y-2 md:col-span-2">
            <label
              htmlFor="reseller"
              className="block text-sm font-medium text-gray-700"
            >
              نقطة البيع
            </label>

            <select
              id="reseller"
              value={selectedReseller}
              onChange={(e) => {
                setSelectedReseller(e.target.value);
                setStatement(null);
              }}
              className="w-full rounded-lg border border-gray-300 bg-white p-3 text-sm outline-none focus:border-blue-500"
            >
              <option value="">اختر نقطة البيع</option>

              {balances.map((item) => (
                <option
                  key={item.reseller_id}
                  value={item.reseller_id}
                >
                  {item.reseller_name}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-2">
            <label
              htmlFor="fromDate"
              className="block text-sm font-medium text-gray-700"
            >
              من تاريخ
            </label>

            <input
              id="fromDate"
              type="date"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              className="w-full rounded-lg border border-gray-300 p-3 text-sm"
            />
          </div>

          <div className="space-y-2">
            <label
              htmlFor="toDate"
              className="block text-sm font-medium text-gray-700"
            >
              إلى تاريخ
            </label>

            <input
              id="toDate"
              type="date"
              value={toDate}
              min={fromDate || undefined}
              onChange={(e) => setToDate(e.target.value)}
              className="w-full rounded-lg border border-gray-300 p-3 text-sm"
            />
          </div>
        </div>

        <button
          type="button"
          onClick={loadStatement}
          disabled={statementLoading || loading || !selectedReseller}
          className="w-full rounded-lg bg-blue-600 px-5 py-3 font-medium text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50 md:w-auto"
        >
          {statementLoading ? "جارٍ تحميل الكشف..." : "عرض كشف الحساب"}
        </button>

        {statement && (
          <div className="space-y-4 border-t pt-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-lg font-bold text-gray-900">
                كشف حساب: {statement.reseller_name}
              </h3>

              <span className="text-sm text-gray-500">
                {statement.transactions.length} حركة
              </span>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-lg bg-gray-50 p-3">
                <p className="text-xs text-gray-500">الرصيد الافتتاحي</p>
                <p className="mt-2 font-bold">
                  {formatMoney(statement.opening_balance)}
                </p>
              </div>

              <div className="rounded-lg bg-red-50 p-3">
                <p className="text-xs text-red-600">إجمالي المدين</p>
                <p className="mt-2 font-bold text-red-700">
                  {formatMoney(statement.total_debit)}
                </p>
              </div>

              <div className="rounded-lg bg-green-50 p-3">
                <p className="text-xs text-green-600">إجمالي الدائن</p>
                <p className="mt-2 font-bold text-green-700">
                  {formatMoney(statement.total_credit)}
                </p>
              </div>

              <div className="rounded-lg bg-blue-50 p-3">
                <p className="text-xs text-blue-600">الرصيد الختامي</p>
                <p className="mt-2 font-bold text-blue-700">
                  {formatMoney(statement.closing_balance)}
                </p>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[700px] text-right text-sm">
                <thead className="bg-gray-50 text-gray-600">
                  <tr>
                    <th className="p-3">التاريخ</th>
                    <th className="p-3">نوع الحركة</th>
                    <th className="p-3">البيان</th>
                    <th className="p-3">مدين</th>
                    <th className="p-3">دائن</th>
                    <th className="p-3">الرصيد التراكمي</th>
                  </tr>
                </thead>

                <tbody className="divide-y">
                  {statement.transactions.length === 0 ? (
                    <tr>
                      <td
                        colSpan={6}
                        className="p-6 text-center text-gray-500"
                      >
                        لا توجد حركات خلال الفترة المحددة.
                      </td>
                    </tr>
                  ) : (
                    statement.transactions.map((transaction) => (
                      <tr key={transaction.id}>
                        <td className="p-3">
                          {formatDate(transaction.transaction_date)}
                        </td>

                        <td className="p-3">
                          {transaction.transaction_type}
                        </td>

                        <td className="max-w-[220px] whitespace-normal p-3">
                          {transaction.description || "—"}
                        </td>

                        <td className="p-3 text-red-600">
                          {transaction.debit > 0
                            ? formatMoney(transaction.debit)
                            : "—"}
                        </td>

                        <td className="p-3 text-green-600">
                          {transaction.credit > 0
                            ? formatMoney(transaction.credit)
                            : "—"}
                        </td>

                        <td className="p-3 font-bold">
                          {formatMoney(transaction.running_balance)}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            <p className="text-xs text-gray-500">
              الرصيد الموجب يعني أن نقطة البيع مدين، والرصيد السالب يعني أن للنقطة بيع رصيداً دائناً.
            </p>
          </div>
        )}
      </section>
    </main>
  );
}
