
"use client";

import { useEffect, useState } from "react";

import { accountService } from "@/lib/services/account.service";

import type {
  AccountBalance,
  AccountStatement,
} from "@/lib/repositories/account.types";

/* -------------------------------------------------------------------------- */
/* Helpers                                                                    */
/* -------------------------------------------------------------------------- */

function formatMoney(amount: number) {
  return `${Math.abs(amount).toLocaleString("en-US")} ر.ي`;
}

function formatDate(value: string) {
  const date = new Date(
    value.length === 10 ? `${value}T00:00:00` : value
  );

  if (Number.isNaN(date.getTime())) return value;

  return date.toLocaleDateString("ar-YE");
}

function getBalanceLabel(balance: number) {
  if (balance > 0) return "مدين";
  if (balance < 0) return "دائن";
  return "متوازن";
}

function getBalanceClasses(balance: number) {
  if (balance > 0) {
    return {
      text: "text-rose-600",
      background: "bg-rose-50",
      badge: "bg-rose-50 text-rose-700",
    };
  }

  if (balance < 0) {
    return {
      text: "text-emerald-600",
      background: "bg-emerald-50",
      badge: "bg-emerald-50 text-emerald-700",
    };
  }

  return {
    text: "text-slate-600",
    background: "bg-slate-50",
    badge: "bg-slate-100 text-slate-600",
  };
}

/* -------------------------------------------------------------------------- */
/* Shared Components                                                          */
/* -------------------------------------------------------------------------- */

function StatCard({
  title,
  value,
  icon,
  color,
}: {
  title: string;
  value: string | number;
  icon: string;
  color: "blue" | "red" | "green" | "indigo";
}) {
  const colors = {
    blue: "bg-blue-50 text-blue-700",
    red: "bg-rose-50 text-rose-700",
    green: "bg-emerald-50 text-emerald-700",
    indigo: "bg-indigo-50 text-indigo-700",
  };

  return (
    <div className="rounded-2xl border border-[#E5EAF2] bg-white p-3 shadow-[0_3px_12px_rgba(31,52,86,0.04)] sm:p-5">
      <span
        className={`flex h-9 w-9 items-center justify-center rounded-xl text-lg font-bold ${colors[color]}`}
      >
        {icon}
      </span>

      <p className="mt-3 text-[11px] font-semibold text-slate-500 sm:text-sm">
        {title}
      </p>

      <p className="mt-1 break-words text-lg font-extrabold text-[#17243B] sm:text-xl">
        {value}
      </p>
    </div>
  );
}

function SectionHeader({
  title,
  description,
  action,
}: {
  title: string;
  description?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div>
        <h2 className="text-lg font-extrabold text-slate-800">
          {title}
        </h2>
        {description && (
          <p className="mt-1 text-xs text-slate-400 sm:text-sm">
            {description}
          </p>
        )}
      </div>

      {action}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Account Balances                                                            */
/* -------------------------------------------------------------------------- */

function BalanceList({
  balances,
  loading,
  totalDebit,
}: {
  balances: AccountBalance[];
  loading: boolean;
  totalDebit: number;
}) {
  return (
    <section className="space-y-4 rounded-2xl border border-[#E5EAF2] bg-white p-4 shadow-[0_3px_12px_rgba(31,52,86,0.04)] sm:p-5">
      <SectionHeader
        title="أرصدة نقاط البيع"
        description="ملخص المديونية والأرصدة الدائنة لكل نقطة بيع"
        action={
          <span className="rounded-xl bg-blue-50 px-3 py-2 text-xs font-bold text-blue-700">
            إجمالي التسليمات: {loading ? "..." : formatMoney(totalDebit)}
          </span>
        }
      />

      {loading ? (
        <LoadingState message="جارٍ تحميل الأرصدة..." />
      ) : balances.length === 0 ? (
        <EmptyState message="لا توجد نقاط بيع مسجلة." />
      ) : (
        <div className="overflow-hidden rounded-xl border border-[#E8EDF5]">
          <div className="hidden grid-cols-[1.4fr_1fr_1fr_1fr_100px] gap-3 bg-[#F8FAFD] px-4 py-3 text-xs font-bold text-slate-500 sm:grid">
            <span>نقطة البيع</span>
            <span>إجمالي المدين</span>
            <span>إجمالي الدائن</span>
            <span>الرصيد</span>
            <span>الحالة</span>
          </div>

          <div className="divide-y divide-slate-100">
            {balances.map((item) => (
              <BalanceItem key={item.reseller_id} item={item} />
            ))}
          </div>
        </div>
      )}
    </section>
  );
}

function BalanceItem({ item }: { item: AccountBalance }) {
  const balanceStyle = getBalanceClasses(item.balance);

  return (
    <article className="grid grid-cols-2 gap-x-3 gap-y-4 p-4 transition hover:bg-slate-50/70 sm:grid-cols-[1.4fr_1fr_1fr_1fr_100px] sm:items-center sm:gap-3">
      <div className="col-span-2 sm:col-span-1">
        <p className="text-[11px] text-slate-400 sm:hidden">
          نقطة البيع
        </p>
        <p className="mt-1 font-extrabold text-slate-800 sm:mt-0">
          {item.reseller_name}
        </p>
      </div>

      <div>
        <p className="text-[11px] text-slate-400 sm:hidden">
          إجمالي المدين
        </p>
        <p className="mt-1 text-sm font-semibold text-rose-600 sm:mt-0">
          {formatMoney(item.total_debit)}
        </p>
      </div>

      <div>
        <p className="text-[11px] text-slate-400 sm:hidden">
          إجمالي الدائن
        </p>
        <p className="mt-1 text-sm font-semibold text-emerald-600 sm:mt-0">
          {formatMoney(item.total_credit)}
        </p>
      </div>

      <div>
        <p className="text-[11px] text-slate-400 sm:hidden">
          الرصيد
        </p>
        <p className={`mt-1 text-sm font-extrabold sm:mt-0 ${balanceStyle.text}`}>
          {formatMoney(item.balance)}
        </p>
      </div>

      <div className="flex items-center">
        <span
          className={`inline-flex rounded-full px-3 py-1.5 text-xs font-bold ${balanceStyle.badge}`}
        >
          {getBalanceLabel(item.balance)}
        </span>
      </div>
    </article>
  );
}

/* -------------------------------------------------------------------------- */
/* Statement Filters                                                          */
/* -------------------------------------------------------------------------- */

type StatementFiltersProps = {
  balances: AccountBalance[];
  selectedReseller: string;
  fromDate: string;
  toDate: string;
  loading: boolean;
  onResellerChange: (value: string) => void;
  onFromDateChange: (value: string) => void;
  onToDateChange: (value: string) => void;
  onSubmit: () => void;
};

function StatementFilters({
  balances,
  selectedReseller,
  fromDate,
  toDate,
  loading,
  onResellerChange,
  onFromDateChange,
  onToDateChange,
  onSubmit,
}: StatementFiltersProps) {
  return (
    <div className="space-y-4">
      <SectionHeader
        title="كشف حساب نقطة بيع"
        description="اختر نقطة البيع والفترة الزمنية لعرض تفاصيل الحركات."
      />

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label
            htmlFor="account-reseller"
            className="mb-2 block text-sm font-bold text-slate-700"
          >
            نقطة البيع
          </label>

          <select
            id="account-reseller"
            value={selectedReseller}
            onChange={(event) => onResellerChange(event.target.value)}
            disabled={loading}
            className={INPUT_CLASS}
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

        <div>
          <label
            htmlFor="account-from-date"
            className="mb-2 block text-sm font-bold text-slate-700"
          >
            من تاريخ
          </label>
          <input
            id="account-from-date"
            type="date"
            value={fromDate}
            max={toDate || undefined}
            onChange={(event) => onFromDateChange(event.target.value)}
            className={INPUT_CLASS}
          />
        </div>

        <div>
          <label
            htmlFor="account-to-date"
            className="mb-2 block text-sm font-bold text-slate-700"
          >
            إلى تاريخ
          </label>
          <input
            id="account-to-date"
            type="date"
            value={toDate}
            min={fromDate || undefined}
            onChange={(event) => onToDateChange(event.target.value)}
            className={INPUT_CLASS}
          />
        </div>
      </div>

      <button
        type="button"
        onClick={onSubmit}
        disabled={loading || !selectedReseller}
        className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#2864D8] px-5 py-3 text-sm font-bold text-white shadow-md shadow-blue-600/15 transition hover:bg-blue-700 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
      >
        عرض كشف الحساب
      </button>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Shared UI States                                                           */
/* -------------------------------------------------------------------------- */

function LoadingState({ message }: { message: string }) {
  return (
    <div className="py-10 text-center text-sm text-slate-500">
      <span className="mx-auto mb-3 block h-7 w-7 animate-spin rounded-full border-2 border-blue-200 border-t-[#2864D8]" />
      {message}
    </div>
  );
}

function EmptyState({ message }: { message: string }) {
  return (
    <div className="rounded-xl bg-slate-50 px-4 py-10 text-center text-sm text-slate-500">
      {message}
    </div>
  );
}

const INPUT_CLASS =
  "min-h-12 w-full rounded-xl border border-[#E2E8F0] bg-white px-3.5 py-3 text-sm text-[#17243B] outline-none transition focus:border-[#2864D8] focus:ring-2 focus:ring-blue-100 disabled:bg-slate-50 disabled:opacity-60";

/* -------------------------------------------------------------------------- */
/* Account Statement                                                          */
/* -------------------------------------------------------------------------- */

function StatementDetails({
  statement,
}: {
  statement: AccountStatement;
}) {
  return (
    <div className="space-y-5 border-t border-slate-100 pt-5">
      <SectionHeader
        title={`كشف حساب: ${statement.reseller_name}`}
        description={`${statement.transactions.length} حركة مالية`}
      />

      {/* Statement Summary */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatementSummaryCard
          title="الرصيد الافتتاحي"
          value={statement.opening_balance}
          color="slate"
        />

        <StatementSummaryCard
          title="إجمالي المدين"
          value={statement.total_debit}
          color="red"
        />

        <StatementSummaryCard
          title="إجمالي الدائن"
          value={statement.total_credit}
          color="green"
        />

        <StatementSummaryCard
          title="الرصيد الختامي"
          value={statement.closing_balance}
          color="blue"
        />
      </div>

      {/* Transactions */}
      <section className="space-y-3">
        <h3 className="font-bold text-slate-800">
          تفاصيل الحركات المالية
        </h3>

        {statement.transactions.length === 0 ? (
          <EmptyState message="لا توجد حركات خلال الفترة المحددة." />
        ) : (
          <div className="overflow-hidden rounded-xl border border-[#E8EDF5]">
            <div className="hidden grid-cols-[1fr_1fr_1.5fr_1fr_1fr_1fr] gap-3 bg-[#F8FAFD] px-4 py-3 text-xs font-bold text-slate-500 lg:grid">
              <span>التاريخ</span>
              <span>نوع الحركة</span>
              <span>البيان</span>
              <span>مدين</span>
              <span>دائن</span>
              <span>الرصيد التراكمي</span>
            </div>

            <div className="divide-y divide-slate-100">
              {statement.transactions.map((transaction) => (
                <article
                  key={transaction.id}
                  className="grid grid-cols-2 gap-x-3 gap-y-3 p-4 lg:grid-cols-[1fr_1fr_1.5fr_1fr_1fr_1fr] lg:items-center lg:gap-3"
                >
                  <div>
                    <p className="text-[11px] text-slate-400 lg:hidden">
                      التاريخ
                    </p>
                    <p className="mt-1 text-sm text-slate-700 lg:mt-0">
                      {formatDate(transaction.transaction_date)}
                    </p>
                  </div>

                  <div>
                    <p className="text-[11px] text-slate-400 lg:hidden">
                      نوع الحركة
                    </p>
                    <p className="mt-1 text-sm font-semibold text-slate-700 lg:mt-0">
                      {transaction.transaction_type}
                    </p>
                  </div>

                  <div className="col-span-2 lg:col-span-1">
                    <p className="text-[11px] text-slate-400 lg:hidden">
                      البيان
                    </p>
                    <p className="mt-1 whitespace-normal text-sm text-slate-600 lg:mt-0">
                      {transaction.description || "—"}
                    </p>
                  </div>

                  <div>
                    <p className="text-[11px] text-slate-400 lg:hidden">
                      مدين
                    </p>
                    <p className="mt-1 text-sm font-semibold text-rose-600 lg:mt-0">
                      {transaction.debit > 0
                        ? formatMoney(transaction.debit)
                        : "—"}
                    </p>
                  </div>

                  <div>
                    <p className="text-[11px] text-slate-400 lg:hidden">
                      دائن
                    </p>
                    <p className="mt-1 text-sm font-semibold text-emerald-600 lg:mt-0">
                      {transaction.credit > 0
                        ? formatMoney(transaction.credit)
                        : "—"}
                    </p>
                  </div>

                  <div className="col-span-2 rounded-lg bg-blue-50 px-3 py-2 lg:col-span-1 lg:bg-transparent lg:p-0">
                    <p className="text-[11px] text-slate-400 lg:hidden">
                      الرصيد التراكمي
                    </p>
                    <p className="mt-1 text-sm font-extrabold text-[#2864D8] lg:mt-0">
                      {formatMoney(transaction.running_balance)}
                    </p>
                  </div>
                </article>
              ))}
            </div>
          </div>
        )}
      </section>

      <p className="rounded-xl bg-slate-50 p-3 text-xs leading-6 text-slate-500">
        الرصيد الموجب يعني أن نقطة البيع مدينة، والرصيد السالب يعني أن
        لنقطة البيع رصيدًا دائنًا.
      </p>
    </div>
  );
}

function StatementSummaryCard({
  title,
  value,
  color,
}: {
  title: string;
  value: number;
  color: "slate" | "red" | "green" | "blue";
}) {
  const colors = {
    slate: "bg-slate-50 text-slate-800",
    red: "bg-rose-50 text-rose-700",
    green: "bg-emerald-50 text-emerald-700",
    blue: "bg-blue-50 text-blue-700",
  };

  return (
    <div className={`rounded-xl p-3.5 sm:p-4 ${colors[color]}`}>
      <p className="text-xs opacity-75">{title}</p>
      <p className="mt-2 break-words text-base font-extrabold sm:text-lg">
        {formatMoney(value)}
      </p>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Accounts Page                                                              */
/* -------------------------------------------------------------------------- */

export default function AccountsPage() {
  const [balances, setBalances] = useState<AccountBalance[]>([]);
  const [statement, setStatement] = useState<AccountStatement | null>(null);

  const [selectedReseller, setSelectedReseller] = useState("");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");

  const [loading, setLoading] = useState(true);
  const [statementLoading, setStatementLoading] = useState(false);
  const [error, setError] = useState("");

  /* Load Account Balances */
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
        if (active) {
          setLoading(false);
        }
      }
    }

    void loadBalances();

    return () => {
      active = false;
    };
  }, []);

  /* Load Selected Account Statement */
  async function loadStatement() {
    if (!selectedReseller) {
      setError("يرجى اختيار نقطة بيع أولاً.");
      return;
    }

    if (fromDate && toDate && fromDate > toDate) {
      setError("تاريخ البداية يجب ألا يكون بعد تاريخ النهاية.");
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

  /* Financial Totals */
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
    <main
      dir="rtl"
      className="min-h-screen bg-[#F3F6FB] px-4 pb-10 pt-5 text-[#17243B] sm:px-6 sm:pt-6"
    >
      <div className="mx-auto max-w-6xl space-y-5">

        {/* Header */}
        <header className="flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#E8F0FF] text-xl font-bold text-[#2864D8]">
            ر.ي
          </span>

          <div>
            <h1 className="text-xl font-extrabold text-[#17243B] sm:text-2xl">
              الحسابات
            </h1>
            <p className="mt-1 text-xs text-slate-500 sm:text-sm">
              متابعة أرصدة نقاط البيع والحركات المالية وكشوف الحسابات
            </p>
          </div>
        </header>

        {/* Error */}
        {error && (
          <div
            role="alert"
            className="flex items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700"
          >
            <span>{error}</span>
            <button
              type="button"
              onClick={() => setError("")}
              className="font-bold"
              aria-label="إغلاق رسالة الخطأ"
            >
              ×
            </button>
          </div>
        )}

        {/* Statistics */}
        <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <StatCard
            title="عدد نقاط البيع"
            value={loading ? "..." : balances.length}
            icon="≡"
            color="blue"
          />

          <StatCard
            title="إجمالي المدين"
            value={loading ? "..." : formatMoney(totalDebt)}
            icon="↑"
            color="red"
          />

          <StatCard
            title="إجمالي الأرصدة الدائنة"
            value={loading ? "..." : formatMoney(totalCreditBalance)}
            icon="↓"
            color="green"
          />

          <StatCard
            title="إجمالي التحصيلات"
            value={loading ? "..." : formatMoney(totalCredit)}
            icon="✓"
            color="indigo"
          />
        </section>

        {/* Balances */}
        <BalanceList
          balances={balances}
          loading={loading}
          totalDebit={totalDebit}
        />

        {/* Account Statement */}
        <section className="space-y-5 rounded-2xl border border-[#E5EAF2] bg-white p-4 shadow-[0_3px_12px_rgba(31,52,86,0.04)] sm:p-5">
          <StatementFilters
            balances={balances}
            selectedReseller={selectedReseller}
            fromDate={fromDate}
            toDate={toDate}
            loading={loading}
            onResellerChange={(value) => {
              setSelectedReseller(value);
              setStatement(null);
              setError("");
            }}
            onFromDateChange={setFromDate}
            onToDateChange={setToDate}
            onSubmit={() => void loadStatement()}
          />

          {statementLoading && (
            <LoadingState message="جارٍ تحميل كشف الحساب..." />
          )}

          {statement && !statementLoading && (
            <StatementDetails statement={statement} />
          )}
        </section>
      </div>
    </main>
  );
}
