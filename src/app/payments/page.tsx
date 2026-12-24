"use client";

import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";

import { paymentService } from "@/lib/services/payment.service";
import { resellerService } from "@/lib/services/reseller.service";

import type { Payment } from "@/lib/repositories/payment.types";
import type { Reseller } from "@/lib/repositories/reseller.types";

type StatType = "total" | "posted" | "amount";

const UI_CLASSES = {
  input:
    "min-h-12 w-full rounded-xl border border-[#E2E8F0] bg-white px-3.5 py-3 text-sm text-[#17243B] outline-none transition placeholder:text-slate-400 focus:border-[#2864D8] focus:ring-2 focus:ring-blue-100 disabled:bg-slate-50 disabled:opacity-60",
  label: "mb-2 block text-sm font-bold text-slate-700",
  card: "rounded-2xl border border-[#E5EAF2] bg-white shadow-[0_3px_12px_rgba(31,52,86,0.04)]",
} as const;

const PAYMENT_METHOD_LABELS: Record<string, string> = {
  cash: "نقداً",
  bank: "تحويل بنكي",
  other: "أخرى",
};

const STATUS_META: Record<string, { label: string; className: string }> = {
  posted: { label: "معتمد", className: "bg-emerald-50 text-emerald-700" },
  reversed: { label: "معكوس", className: "bg-rose-50 text-rose-700" },
  draft: { label: "مسودة", className: "bg-amber-50 text-amber-700" },
};

const STAT_META: Record<
  StatType,
  { symbol: string; iconClass: string; valueClass: string }
> = {
  total: {
    symbol: "≡",
    iconClass: "bg-blue-50 text-blue-700",
    valueClass: "text-[#17243B]",
  },
  posted: {
    symbol: "✓",
    iconClass: "bg-emerald-50 text-emerald-700",
    valueClass: "text-emerald-700",
  },
  amount: {
    symbol: "ر.ي",
    iconClass: "bg-indigo-50 text-indigo-700",
    valueClass: "text-[#2864D8]",
  },
};

function getTodayDate(): string {
  return new Date().toISOString().slice(0, 10);
}

function formatMoney(value: number): string {
  return `${value.toLocaleString("en-US")} ر.ي`;
}

function formatDate(value: string): string {
  if (!value) return "—";

  const date = new Date(`${value}T00:00:00`);
  if (Number.isNaN(date.getTime())) return value;

  return date.toLocaleDateString("ar", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

function getPaymentMethodLabel(method: string | null): string {
  return method ? (PAYMENT_METHOD_LABELS[method] ?? "—") : "—";
}

function validatePaymentForm(params: {
  resellerId: string;
  amount: string;
  reseller: Reseller | undefined;
}): { error: string | null; parsedAmount: number } {
  const { resellerId, amount, reseller } = params;
  const parsedAmount = Number(amount);

  if (!resellerId) {
    return { error: "يرجى اختيار نقطة البيع.", parsedAmount };
  }

  if (!Number.isSafeInteger(parsedAmount) || parsedAmount <= 0) {
    return { error: "يرجى إدخال مبلغ صحيح أكبر من صفر.", parsedAmount };
  }

  if (!reseller) {
    return {
      error: "نقطة البيع المحددة غير موجودة أو غير نشطة.",
      parsedAmount,
    };
  }

  return { error: null, parsedAmount };
}

function StatCard({
  title,
  value,
  type,
}: {
  title: string;
  value: string | number;
  type: StatType;
}) {
  const meta = STAT_META[type];
  const valueSizeClass =
    type === "amount"
      ? "break-words text-sm sm:text-xl"
      : "text-xl sm:text-2xl";

  return (
    <div className={`${UI_CLASSES.card} p-3 sm:p-5`}>
      <span
        className={`flex h-9 w-9 items-center justify-center rounded-xl text-lg ${meta.iconClass}`}
      >
        {meta.symbol}
      </span>
      <p className="mt-3 text-[11px] font-semibold text-slate-500 sm:text-sm">
        {title}
      </p>
      <p className={`mt-1 font-extrabold ${valueSizeClass} ${meta.valueClass}`}>
        {value}
      </p>
    </div>
  );
}

function StatusBadge({
  status,
  size = "default",
}: {
  status: string;
  size?: "default" | "compact";
}) {
  const meta = STATUS_META[status] ?? STATUS_META.draft;
  const paddingClass = size === "compact" ? "px-3 py-1" : "px-3 py-1.5";

  return (
    <span
      className={`inline-flex rounded-full text-xs font-bold ${paddingClass} ${meta.className}`}
    >
      {meta.label}
    </span>
  );
}

export default function PaymentsPage() {
  const [payments, setPayments] = useState<Payment[]>([]);
  const [resellers, setResellers] = useState<Reseller[]>([]);

  const [isFormOpen, setIsFormOpen] = useState(false);

  const [resellerId, setResellerId] = useState("");
  const [paymentDate, setPaymentDate] = useState(getTodayDate);
  const [amount, setAmount] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("");
  const [notes, setNotes] = useState("");
  const [historySearch, setHistorySearch] = useState("");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const [paymentsData, resellersData] = await Promise.all([
        paymentService.list(),
        resellerService.list(),
      ]);

      setPayments(paymentsData);
      setResellers(
        resellersData.filter((reseller) => reseller.status === "active"),
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "تعذر تحميل بيانات التحصيلات.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const openNewPaymentForm = () => {
    setError("");
    setIsFormOpen(true);
    requestAnimationFrame(() => {
      document.getElementById("new-payment-form")?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    });
  };

  const resetForm = () => {
    setAmount("");
    setPaymentMethod("");
    setNotes("");
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setSuccess("");

    const selectedReseller = resellers.find(
      (item) => item.id === Number(resellerId),
    );
    const { error: validationError, parsedAmount } = validatePaymentForm({
      resellerId,
      amount,
      reseller: selectedReseller,
    });

    if (validationError || !selectedReseller) {
      setError(validationError ?? "تعذر التحقق من البيانات.");
      return;
    }

    const confirmed = window.confirm(
      `تأكيد تسجيل تحصيل بقيمة ${formatMoney(parsedAmount)} من نقطة البيع "${selectedReseller.name}"؟\n\nسيتم اعتماد سند التحصيل وتحديث الحساب مباشرة.`,
    );
    if (!confirmed) return;

    try {
      setSaving(true);

      await paymentService.createAndPost({
        reseller_id: Number(resellerId),
        payment_date: paymentDate,
        amount: parsedAmount,
        payment_method: paymentMethod || null,
        notes: notes.trim() || null,
      });

      resetForm();
      setIsFormOpen(false);
      setSuccess("تم تسجيل واعتماد سند التحصيل بنجاح.");
      await loadData();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "تعذر تسجيل سند التحصيل.",
      );
    } finally {
      setSaving(false);
    }
  };

  const postedPayments = useMemo(
    () => payments.filter((payment) => payment.status === "posted"),
    [payments],
  );

  const totalPostedAmount = useMemo(
    () => postedPayments.reduce((total, payment) => total + payment.amount, 0),
    [postedPayments],
  );

  const filteredPayments = useMemo(() => {
    const query = historySearch.trim().toLowerCase();
    if (!query) return payments;

    return payments.filter(
      (payment) =>
        String(payment.document_number ?? "").toLowerCase().includes(query) ||
        String(payment.reseller_name ?? "").toLowerCase().includes(query) ||
        String(payment.payment_date ?? "").toLowerCase().includes(query),
    );
  }, [payments, historySearch]);

  const numericAmount = Number(amount);
  const isValidAmountPreview =
    numericAmount > 0 && Number.isSafeInteger(numericAmount);
  return (
    <main
      dir="rtl"
      className="min-h-screen bg-[#F3F6FB] px-4 pb-10 pt-5 text-[#17243B] sm:px-6 sm:pt-6"
    >
      <div className="mx-auto max-w-6xl space-y-5">
        {/* Header */}
        <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#E8F0FF] text-xl font-bold text-[#2864D8]">
              ر.ي
            </span>

            <div>
              <h1 className="text-xl font-extrabold text-[#17243B] sm:text-2xl">
                التحصيلات
              </h1>
              <p className="mt-1 text-xs text-slate-500 sm:text-sm">
                تسجيل المبالغ المستلمة ومتابعة سندات التحصيل
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={openNewPaymentForm}
            className="flex min-h-12 items-center justify-center gap-2 rounded-xl bg-[#2864D8] px-5 py-3 text-sm font-bold text-white shadow-md shadow-blue-600/15 transition hover:bg-blue-700 active:scale-[0.98]"
          >
            <span className="text-lg">+</span>
            تحصيل جديد
          </button>
        </header>

        {/* Alerts */}
        {success && (
          <div
            role="status"
            className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm font-medium text-emerald-700"
          >
            <div className="flex items-center gap-2">
              <span>✓</span>
              {success}
            </div>
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700"
          >
            {error}
          </div>
        )}

        {/* Statistics */}
        <section className="grid grid-cols-3 gap-2.5 sm:gap-4">
          <StatCard
            title="إجمالي السندات"
            value={payments.length}
            type="total"
          />
          <StatCard
            title="السندات المعتمدة"
            value={postedPayments.length}
            type="posted"
          />
          <StatCard
            title="إجمالي التحصيلات"
            value={formatMoney(totalPostedAmount)}
            type="amount"
          />
        </section>

        {/* New Payment Form (Hidden until triggered) */}
        {isFormOpen && (
          <form
            id="new-payment-form"
            onSubmit={handleSubmit}
            className={`${UI_CLASSES.card} scroll-mt-4 space-y-5 p-4 sm:p-6`}
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div>
                <h2 className="text-lg font-extrabold text-slate-800">
                  تسجيل تحصيل جديد
                </h2>
                <p className="mt-1 text-xs text-slate-400">
                  أدخل بيانات المبلغ المستلم من نقطة البيع
                </p>
              </div>

              <button
                type="button"
                onClick={() => setIsFormOpen(false)}
                aria-label="إغلاق النموذج"
                className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#EDF3FF] text-lg font-bold text-[#2864D8] transition hover:bg-blue-100"
              >
                ×
              </button>
            </div>

            {/* Basic Information */}
            <section className="space-y-4">
              <h3 className="text-sm font-bold text-slate-700">
                بيانات التحصيل
              </h3>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className={UI_CLASSES.label}>نقطة البيع *</label>
                  <select
                    value={resellerId}
                    onChange={(event) => setResellerId(event.target.value)}
                    required
                    disabled={saving || loading}
                    className={UI_CLASSES.input}
                  >
                    <option value="">اختر نقطة البيع</option>
                    {resellers.map((reseller) => (
                      <option key={reseller.id} value={reseller.id}>
                        {reseller.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className={UI_CLASSES.label}>تاريخ التحصيل *</label>
                  <input
                    type="date"
                    value={paymentDate}
                    onChange={(event) => setPaymentDate(event.target.value)}
                    required
                    disabled={saving}
                    className={UI_CLASSES.input}
                  />
                </div>
              </div>
            </section>

            {/* Payment Details */}
            <section className="space-y-4">
              <h3 className="text-sm font-bold text-slate-700">
                تفاصيل المبلغ
              </h3>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className={UI_CLASSES.label}>مبلغ التحصيل (ر.ي) *</label>
                  <input
                    type="number"
                    min="1"
                    step="1"
                    inputMode="numeric"
                    value={amount}
                    onChange={(event) => setAmount(event.target.value)}
                    required
                    disabled={saving}
                    placeholder="أدخل المبلغ"
                    className={UI_CLASSES.input}
                  />

                  {isValidAmountPreview && (
                    <p className="mt-2 text-sm font-semibold text-blue-700">
                      المبلغ: {formatMoney(numericAmount)}
                    </p>
                  )}
                </div>

                <div>
                  <label className={UI_CLASSES.label}>طريقة الدفع</label>
                  <select
                    value={paymentMethod}
                    onChange={(event) => setPaymentMethod(event.target.value)}
                    disabled={saving}
                    className={UI_CLASSES.input}
                  >
                    <option value="">غير محددة</option>
                    <option value="cash">نقداً</option>
                    <option value="bank">تحويل بنكي</option>
                    <option value="other">أخرى</option>
                  </select>
                </div>
              </div>
            </section>

            {/* Notes */}
            <section>
              <label className={UI_CLASSES.label}>ملاحظات</label>
              <textarea
                value={notes}
                onChange={(event) => setNotes(event.target.value)}
                disabled={saving}
                rows={3}
                placeholder="أضف ملاحظات اختيارية للتحصيل..."
                className={`${UI_CLASSES.input} resize-y`}
              />
            </section>

            {/* Credit Balance Notice */}
            <div className="flex gap-3 rounded-xl border border-amber-200 bg-amber-50 p-3.5">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-amber-100 font-bold text-amber-700">
                !
              </span>
              <p className="text-xs leading-6 text-amber-800">
                إذا تجاوز مبلغ التحصيل الدين المستحق على نقطة البيع، يتحول
                المبلغ الزائد إلى رصيد دائن لصالح نقطة البيع.
              </p>
            </div>

            {/* Submit */}
            <section className="rounded-2xl border border-blue-100 bg-[#F3F7FF] p-4 sm:p-5">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-xs text-slate-500">مبلغ التحصيل</p>
                  <p className="mt-1 text-xl font-extrabold text-[#2864D8]">
                    {formatMoney(numericAmount || 0)}
                  </p>
                </div>

                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-white text-xl font-bold text-[#2864D8] shadow-sm">
                  ر.ي
                </span>
              </div>

              <button
                type="submit"
                disabled={saving || loading || resellers.length === 0}
                className="mt-4 flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#2864D8] px-5 py-3 text-sm font-bold text-white shadow-md shadow-blue-600/15 transition hover:bg-blue-700 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-50"
              >
                <span>✓</span>
                {saving
                  ? "جارٍ تسجيل التحصيل..."
                  : "تسجيل واعتماد التحصيل"}
              </button>
            </section>

            {resellers.length === 0 && !loading && (
              <p className="rounded-xl bg-amber-50 p-3 text-xs leading-5 text-amber-700">
                لا توجد نقاط بيع نشطة. أضف نقطة بيع أو فعّل إحدى نقاط البيع أولاً.
              </p>
            )}
          </form>
        )}

        {/* Payment History */}
        <section className={`${UI_CLASSES.card} overflow-hidden`}>
          <div className="space-y-3 border-b border-slate-100 p-4 sm:p-5">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="font-extrabold text-slate-800">
                  سجل التحصيلات
                </h2>
                <p className="mt-1 text-xs text-slate-400">
                  متابعة سندات التحصيل السابقة وحالاتها
                </p>
              </div>

              <button
                type="button"
                onClick={() => void loadData()}
                disabled={loading}
                className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"
              >
                {loading ? "جارٍ التحديث..." : "تحديث السجل"}
              </button>
            </div>

            {/* Search */}
            <div className="relative">
              <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400">
                ⌕
              </span>

              <input
                type="search"
                value={historySearch}
                onChange={(event) => setHistorySearch(event.target.value)}
                placeholder="ابحث برقم السند أو اسم نقطة البيع..."
                className={`${UI_CLASSES.input} pr-11`}
              />
            </div>
          </div>

          {loading ? (
            <div className="space-y-3 p-4">
              {[1, 2, 3].map((item) => (
                <div
                  key={item}
                  className="animate-pulse rounded-xl border border-slate-100 p-4"
                >
                  <div className="h-4 w-1/3 rounded bg-slate-100" />
                  <div className="mt-3 h-3 w-2/3 rounded bg-slate-100" />
                </div>
              ))}
            </div>
          ) : filteredPayments.length === 0 ? (
            <div className="px-5 py-12 text-center">
              <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-2xl text-slate-400">
                ر.ي
              </span>

              <p className="mt-4 font-bold text-slate-700">
                لا توجد سندات تحصيل لعرضها
              </p>

              <p className="mt-2 text-sm text-slate-400">
                {historySearch
                  ? "لم نعثر على نتائج مطابقة للبحث."
                  : "ستظهر سندات التحصيل هنا بعد تسجيلها."}
              </p>
            </div>
          ) : (
            <>
              {/* Mobile Cards */}
              <div className="space-y-3 p-3 sm:hidden">
                {filteredPayments.map((payment) => (
                  <article
                    key={payment.id}
                    className="rounded-xl border border-[#E8EDF5] p-4"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-xs text-slate-400">رقم السند</p>
                        <h3 className="mt-1 font-extrabold text-slate-800">
                          {payment.document_number}
                        </h3>
                      </div>

                      <StatusBadge status={payment.status} />
                    </div>

                    <div className="mt-4 grid grid-cols-2 gap-3 border-t border-slate-100 pt-3">
                      <div>
                        <p className="text-[11px] text-slate-400">نقطة البيع</p>
                        <p className="mt-1 text-sm font-semibold text-slate-700">
                          {payment.reseller_name || "—"}
                        </p>
                      </div>

                      <div>
                        <p className="text-[11px] text-slate-400">
                          تاريخ التحصيل
                        </p>
                        <p className="mt-1 text-sm font-semibold text-slate-700">
                          {formatDate(payment.payment_date)}
                        </p>
                      </div>

                      <div>
                        <p className="text-[11px] text-slate-400">طريقة الدفع</p>
                        <p className="mt-1 text-sm font-semibold text-slate-700">
                          {getPaymentMethodLabel(payment.payment_method)}
                        </p>
                      </div>

                      <div>
                        <p className="text-[11px] text-slate-400">المبلغ</p>
                        <p className="mt-1 text-sm font-extrabold text-[#2864D8]">
                          {formatMoney(payment.amount)}
                        </p>
                      </div>
                    </div>
                  </article>
                ))}
              </div>

              {/* Desktop Table */}
              <div className="hidden overflow-x-auto sm:block">
                <table className="w-full text-right text-sm">
                  <thead className="bg-[#F8FAFD] text-slate-500">
                    <tr>
                      <th className="px-5 py-4 font-semibold">رقم السند</th>
                      <th className="px-5 py-4 font-semibold">نقطة البيع</th>
                      <th className="px-5 py-4 font-semibold">التاريخ</th>
                      <th className="px-5 py-4 font-semibold">المبلغ</th>
                      <th className="px-5 py-4 font-semibold">طريقة الدفع</th>
                      <th className="px-5 py-4 font-semibold">الحالة</th>
                    </tr>
                  </thead>

                  <tbody>
                    {filteredPayments.map((payment) => (
                      <tr
                        key={payment.id}
                        className="border-t border-slate-100 transition hover:bg-slate-50/70"
                      >
                        <td className="px-5 py-4 font-bold text-slate-800">
                          {payment.document_number}
                        </td>

                        <td className="px-5 py-4 text-slate-600">
                          {payment.reseller_name || "—"}
                        </td>

                        <td className="px-5 py-4 text-slate-600">
                          {formatDate(payment.payment_date)}
                        </td>

                        <td className="px-5 py-4 font-bold text-[#2864D8]">
                          {formatMoney(payment.amount)}
                        </td>

                        <td className="px-5 py-4 text-slate-600">
                          {getPaymentMethodLabel(payment.payment_method)}
                        </td>

                        <td className="px-5 py-4">
                          <StatusBadge status={payment.status} size="compact" />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </section>
      </div>
    </main>
  );
}