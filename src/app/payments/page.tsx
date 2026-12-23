
"use client";

import { useEffect, useState } from "react";

import { paymentService } from "@/lib/services/payment.service";
import { resellerService } from "@/lib/services/reseller.service";

import type { Payment } from "@/lib/repositories/payment.types";

import type { Reseller } from "@/lib/repositories/reseller.types";

export default function PaymentsPage() {
  const [payments, setPayments] = useState<Payment[]>([]);
  const [resellers, setResellers] = useState<Reseller[]>([]);

  const [resellerId, setResellerId] = useState("");
  const [paymentDate, setPaymentDate] = useState(
    new Date().toISOString().slice(0, 10)
  );
  const [amount, setAmount] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("");
  const [notes, setNotes] = useState("");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function loadData() {
    try {
      setLoading(true);
      setError("");

      const [paymentsData, resellersData] = await Promise.all([
        paymentService.list(),
        resellerService.list(),
      ]);

      setPayments(paymentsData);

      setResellers(
        resellersData.filter((reseller) => reseller.status === "active")
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "تعذر تحميل بيانات التحصيلات."
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadData();
  }, []);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setError("");
    setSuccess("");

    const parsedAmount = Number(amount);

    if (!resellerId) {
      setError("يرجى اختيار نقطة البيع.");
      return;
    }

    if (!Number.isSafeInteger(parsedAmount) || parsedAmount <= 0) {
      setError("يرجى إدخال مبلغ صحيح أكبر من صفر.");
      return;
    }

    const reseller = resellers.find(
      (item) => item.id === Number(resellerId)
    );

    if (!reseller) {
      setError("نقطة البيع المحدد غير موجود أو غير نشط.");
      return;
    }

    const confirmed = window.confirm(
      `تأكيد تسجيل تحصيل بقيمة ${parsedAmount.toLocaleString("en-US")} ر.ي من نقطة البيع "${reseller.name}"؟\n\nسيتم اعتماد سند التحصيل وتحديث الحساب مباشرة.`
    );

    if (!confirmed) return;

    try {
      setSaving(true);

      await paymentService.createAndPost({
        reseller_id: Number(resellerId),
        payment_date: paymentDate,
        amount: parsedAmount,
        payment_method: paymentMethod || null,
        notes: notes || null,
      });

      setAmount("");
      setPaymentMethod("");
      setNotes("");
      setSuccess("تم تسجيل واعتماد سند التحصيل بنجاح.");

      await loadData();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "تعذر تسجيل سند التحصيل."
      );
    } finally {
      setSaving(false);
    }
  }

  function formatMoney(value: number) {
    return `${value.toLocaleString("en-US")} ر.ي`;
  }

  return (
    <main dir="rtl" className="space-y-6 p-4 md:p-6">
      <div>
        <h1 className="text-2xl font-bold">التحصيلات</h1>
        <p className="mt-2 text-sm text-gray-500">
          تسجيل المبالغ المستلمة من نقاط البيع واعتمادها في الحسابات.
        </p>
      </div>

      {error && (
        <div className="rounded-lg border border-red-300 bg-red-50 p-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {success && (
        <div className="rounded-lg border border-green-300 bg-green-50 p-3 text-sm text-green-700">
          {success}
        </div>
      )}

      <section className="rounded-xl border bg-white p-4 shadow-sm">
        <h2 className="mb-4 text-lg font-bold">تسجيل تحصيل جديد</h2>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-2 block text-sm font-medium">
              نقطة البيع
            </label>

            <select
              value={resellerId}
              onChange={(event) => setResellerId(event.target.value)}
              required
              className="w-full rounded-lg border p-3"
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
            <label className="mb-2 block text-sm font-medium">
              تاريخ التحصيل
            </label>

            <input
              type="date"
              value={paymentDate}
              onChange={(event) => setPaymentDate(event.target.value)}
              required
              className="w-full rounded-lg border p-3"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium">
              مبلغ التحصيل (ر.ي)
            </label>

            <input
              type="number"
              min="1"
              step="1"
              inputMode="numeric"
              value={amount}
              onChange={(event) => setAmount(event.target.value)}
              required
              placeholder="أدخل المبلغ"
              className="w-full rounded-lg border p-3"
            />

            {Number(amount) > 0 && Number.isSafeInteger(Number(amount)) && (
              <p className="mt-2 text-sm font-semibold text-blue-700">
                المبلغ: {formatMoney(Number(amount))}
              </p>
            )}
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium">
              طريقة الدفع (اختياري)
            </label>

            <select
              value={paymentMethod}
              onChange={(event) => setPaymentMethod(event.target.value)}
              className="w-full rounded-lg border p-3"
            >
              <option value="">غير محددة</option>
              <option value="cash">نقداً</option>
              <option value="bank">تحويل بنكي</option>
              <option value="other">أخرى</option>
            </select>
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium">
              ملاحظات (اختياري)
            </label>

            <textarea
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
              rows={3}
              placeholder="ملاحظات إضافية..."
              className="w-full rounded-lg border p-3"
            />
          </div>

          <div className="rounded-lg bg-blue-50 p-3 text-sm text-blue-800">
            تنبيه: إذا تجاوز مبلغ التحصيل الدين المستحق على نقطة البيع، يتحول
            المبلغ الزائد إلى رصيد دائن لصالح نقطة البيع.
          </div>

          <button
            type="submit"
            disabled={saving || loading || resellers.length === 0}
            className="w-full rounded-lg bg-blue-600 p-3 font-bold text-white disabled:cursor-not-allowed disabled:opacity-50"
          >
            {saving ? "جارٍ تسجيل التحصيل..." : "تسجيل واعتماد التحصيل"}
          </button>
        </form>
      </section>

      <section className="rounded-xl border bg-white p-4 shadow-sm">
        <h2 className="mb-4 text-lg font-bold">سجل التحصيلات</h2>

        {loading ? (
          <p className="py-6 text-center text-gray-500">
            جارٍ تحميل التحصيلات...
          </p>
        ) : payments.length === 0 ? (
          <p className="py-6 text-center text-gray-500">
            لا توجد سندات تحصيل حتى الآن.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[650px] text-right text-sm">
              <thead className="bg-gray-50">
                <tr>
                  <th className="p-3">رقم السند</th>
                  <th className="p-3">نقطة البيع</th>
                  <th className="p-3">التاريخ</th>
                  <th className="p-3">المبلغ</th>
                  <th className="p-3">طريقة الدفع</th>
                  <th className="p-3">الحالة</th>
                </tr>
              </thead>

              <tbody>
                {payments.map((payment) => (
                  <tr key={payment.id} className="border-t">
                    <td className="p-3 font-medium">
                      {payment.document_number}
                    </td>

                    <td className="p-3">
                      {payment.reseller_name || "—"}
                    </td>

                    <td className="p-3">
                      {payment.payment_date}
                    </td>

                    <td className="p-3 font-semibold">
                      {formatMoney(payment.amount)}
                    </td>

                    <td className="p-3">
                      {payment.payment_method === "cash"
                        ? "نقداً"
                        : payment.payment_method === "bank"
                          ? "تحويل بنكي"
                          : payment.payment_method === "other"
                            ? "أخرى"
                            : "—"}
                    </td>

                    <td className="p-3">
                      {payment.status === "posted"
                        ? "معتمد"
                        : payment.status === "reversed"
                          ? "معكوس"
                          : "مسودة"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </main>
  );
}
