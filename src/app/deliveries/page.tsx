
"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";

import { deliveryService } from "@/lib/services/delivery.service";
import { resellerService } from "@/lib/services/reseller.service";
import { categoryService } from "@/lib/services/category.service";

import type { Delivery } from "@/lib/repositories/delivery.types";

interface ResellerOption {
  id: number;
  name: string;
  status: string;
}

interface CategoryOption {
  id: number;
  name: string;
  wholesale_price: number;
  status: string;
}

interface DeliveryFormItem {
  category_id: number;
  quantity: number;
}

function today(): string {
  const date = new Date();
  const offset = date.getTimezoneOffset() * 60000;
  return new Date(date.getTime() - offset).toISOString().slice(0, 10);
}

function formatMoney(value: number): string {
  return new Intl.NumberFormat("ar-YE").format(value) + " ر.ي";
}

function formatDate(value: string): string {
  if (!value) return "—";

  return new Date(value).toLocaleDateString("ar-YE");
}

export default function DeliveriesPage() {
  const [deliveries, setDeliveries] = useState<Delivery[]>([]);
  const [resellers, setResellers] = useState<ResellerOption[]>([]);
  const [categories, setCategories] = useState<CategoryOption[]>([]);

  const [resellerId, setResellerId] = useState("");
  const [documentDate, setDocumentDate] = useState(today());
  const [notes, setNotes] = useState("");

  const [items, setItems] = useState<DeliveryFormItem[]>([
    { category_id: 0, quantity: 1 },
  ]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const [deliveryData, resellerData, categoryData] =
        await Promise.all([
          deliveryService.list(),
          resellerService.list(),
          categoryService.list(),
        ]);

      setDeliveries(deliveryData);
      setResellers(
        resellerData.filter(
          (item: ResellerOption) => item.status === "active",
        ),
      );
      setCategories(
        categoryData.filter(
          (item: CategoryOption) => item.status === "active",
        ),
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "تعذر تحميل بيانات الصفحة.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const addItem = () => {
    setItems((current) => [
      ...current,
      { category_id: 0, quantity: 1 },
    ]);
  };

  const removeItem = (index: number) => {
    if (items.length === 1) return;

    setItems((current) =>
      current.filter((_, itemIndex) => itemIndex !== index),
    );
  };

  const updateItem = (
    index: number,
    field: keyof DeliveryFormItem,
    value: number,
  ) => {
    setItems((current) =>
      current.map((item, itemIndex) =>
        itemIndex === index
          ? { ...item, [field]: value }
          : item,
      ),
    );
  };

  const getCategory = (id: number) =>
    categories.find((category) => category.id === id);

  const totalAmount = items.reduce((total, item) => {
    const category = getCategory(item.category_id);

    if (!category || item.quantity <= 0) return total;

    return total + category.wholesale_price * item.quantity;
  }, 0);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    setError("");
    setSuccess("");

    if (!resellerId) {
      setError("يرجى اختيار نقطة البيع.");
      return;
    }

    if (!documentDate) {
      setError("يرجى تحديد تاريخ التسليم.");
      return;
    }

    if (items.some((item) => !item.category_id)) {
      setError("يرجى اختيار فئة لكل بند.");
      return;
    }

    if (items.some((item) => !Number.isInteger(item.quantity) || item.quantity <= 0)) {
      setError("يجب أن تكون جميع الكميات أعداداً صحيحة أكبر من صفر.");
      return;
    }

    const selectedIds = items.map((item) => item.category_id);

    if (new Set(selectedIds).size !== selectedIds.length) {
      setError("لا يمكن إضافة الفئة نفسها أكثر من مرة.");
      return;
    }

    if (totalAmount <= 0 || !Number.isSafeInteger(totalAmount)) {
      setError("إجمالي السند غير صحيح.");
      return;
    }

    const confirmed = window.confirm(
      `هل تريد اعتماد سند التسليم بإجمالي ${formatMoney(totalAmount)}؟`,
    );

    if (!confirmed) return;

    setSaving(true);

    try {
      const newDelivery = await deliveryService.createAndPost({
        reseller_id: Number(resellerId),
        document_date: documentDate,
        notes: notes.trim() || null,
        items: items.map((item) => ({
          category_id: item.category_id,
          quantity: item.quantity,
        })),
      });

      setDeliveries((current) => [
        newDelivery,
        ...current,
      ]);

      setResellerId("");
      setDocumentDate(today());
      setNotes("");
      setItems([{ category_id: 0, quantity: 1 }]);

      setSuccess(
        `تم اعتماد سند التسليم بنجاح. رقم السند: ${newDelivery.document_number}`,
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "تعذر إنشاء سند التسليم.",
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <main dir="rtl" className="space-y-6 p-4 md:p-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">
          تسليم الكروت
        </h1>
        <p className="mt-1 text-sm text-gray-500">
          إنشاء سندات تسليم الكروت للنقاط بيع واحتساب المديونية تلقائياً.
        </p>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {success && (
        <div className="rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-700">
          {success}
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="space-y-5 rounded-xl border border-gray-200 bg-white p-4 shadow-sm md:p-6"
      >
        <h2 className="text-lg font-bold text-gray-800">
          سند تسليم جديد
        </h2>

        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <label className="mb-2 block text-sm font-medium text-gray-700">
              نقطة البيع
            </label>
            <select
              value={resellerId}
              onChange={(event) => setResellerId(event.target.value)}
              disabled={saving || loading}
              className="w-full rounded-lg border border-gray-300 bg-white p-3 text-sm outline-none focus:border-blue-500"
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
            <label className="mb-2 block text-sm font-medium text-gray-700">
              تاريخ التسليم
            </label>
            <input
              type="date"
              value={documentDate}
              onChange={(event) => setDocumentDate(event.target.value)}
              disabled={saving}
              className="w-full rounded-lg border border-gray-300 p-3 text-sm outline-none focus:border-blue-500"
            />
          </div>
        </div>

        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-gray-800">
              فئات الكروت
            </h3>

            <button
              type="button"
              onClick={addItem}
              disabled={saving}
              className="rounded-lg bg-blue-50 px-3 py-2 text-sm font-medium text-blue-700 hover:bg-blue-100"
            >
              + إضافة فئة
            </button>
          </div>

          {items.map((item, index) => {
            const category = getCategory(item.category_id);
            const subtotal = category
              ? category.wholesale_price * item.quantity
              : 0;

            return (
              <div
                key={index}
                className="grid grid-cols-1 gap-3 rounded-lg border border-gray-200 bg-gray-50 p-3 md:grid-cols-12 md:items-end"
              >
                <div className="md:col-span-4">
                  <label className="mb-1 block text-xs text-gray-600">
                    فئة الكرت
                  </label>
                  <select
                    value={item.category_id || ""}
                    onChange={(event) =>
                      updateItem(
                        index,
                        "category_id",
                        Number(event.target.value),
                      )
                    }
                    disabled={saving}
                    className="w-full rounded-lg border border-gray-300 bg-white p-3 text-sm"
                  >
                    <option value="">اختر الفئة</option>
                    {categories.map((option) => (
                      <option key={option.id} value={option.id}>
                        {option.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="md:col-span-2">
                  <label className="mb-1 block text-xs text-gray-600">
                    الكمية
                  </label>
                  <input
                    type="number"
                    min="1"
                    step="1"
                    value={item.quantity}
                    onChange={(event) =>
                      updateItem(
                        index,
                        "quantity",
                        Number(event.target.value),
                      )
                    }
                    disabled={saving}
                    className="w-full rounded-lg border border-gray-300 bg-white p-3 text-sm"
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="mb-1 block text-xs text-gray-600">
                    سعر الجملة
                  </label>
                  <div className="rounded-lg border border-gray-200 bg-white p-3 text-sm">
                    {category
                      ? formatMoney(category.wholesale_price)
                      : "—"}
                  </div>
                </div>

                <div className="md:col-span-3">
                  <label className="mb-1 block text-xs text-gray-600">
                    إجمالي البند
                  </label>
                  <div className="rounded-lg border border-gray-200 bg-white p-3 text-sm font-bold text-gray-800">
                    {formatMoney(subtotal)}
                  </div>
                </div>

                <div className="md:col-span-1">
                  <button
                    type="button"
                    onClick={() => removeItem(index)}
                    disabled={saving || items.length === 1}
                    className="w-full rounded-lg bg-red-50 p-3 text-sm text-red-600 disabled:opacity-40"
                    title="حذف البند"
                  >
                    حذف
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        <div>
          <label className="mb-2 block text-sm font-medium text-gray-700">
            ملاحظات
          </label>
          <textarea
            value={notes}
            onChange={(event) => setNotes(event.target.value)}
            disabled={saving}
            rows={3}
            placeholder="ملاحظات اختيارية..."
            className="w-full rounded-lg border border-gray-300 p-3 text-sm outline-none focus:border-blue-500"
          />
        </div>

        <div className="flex flex-col gap-3 rounded-xl bg-blue-50 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm text-gray-600">
              إجمالي سند التسليم
            </p>
            <p className="mt-1 text-2xl font-bold text-blue-800">
              {formatMoney(totalAmount)}
            </p>
          </div>

          <button
            type="submit"
            disabled={saving || loading || resellers.length === 0 || categories.length === 0}
            className="rounded-lg bg-blue-600 px-6 py-3 font-bold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {saving ? "جارٍ حفظ السند..." : "اعتماد وحفظ السند"}
          </button>
        </div>

        {resellers.length === 0 && !loading && (
          <p className="text-sm text-amber-700">
            لا توجد نقاط بيع نشطة. أضف نقطة بيعاً أو فعّل أحد نقاط البيع أولاً.
          </p>
        )}

        {categories.length === 0 && !loading && (
          <p className="text-sm text-amber-700">
            لا توجد فئات كروت نشطة. أضف فئة أو فعّل إحدى الفئات أولاً.
          </p>
        )}
      </form>

      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-gray-900">
            سجل سندات التسليم
          </h2>

          <button
            type="button"
            onClick={() => void loadData()}
            disabled={loading}
            className="rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-700 hover:bg-gray-50"
          >
            تحديث
          </button>
        </div>

        {loading ? (
          <div className="rounded-xl border border-gray-200 bg-white p-8 text-center text-gray-500">
            جارٍ تحميل السندات...
          </div>
        ) : deliveries.length === 0 ? (
          <div className="rounded-xl border border-gray-200 bg-white p-8 text-center text-gray-500">
            لا توجد سندات تسليم حتى الآن.
          </div>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-gray-200 bg-white">
            <table className="w-full min-w-[650px] text-right text-sm">
              <thead className="bg-gray-50 text-gray-600">
                <tr>
                  <th className="p-3">رقم السند</th>
                  <th className="p-3">نقطة البيع</th>
                  <th className="p-3">التاريخ</th>
                  <th className="p-3">الإجمالي</th>
                  <th className="p-3">الحالة</th>
                </tr>
              </thead>
              <tbody>
                {deliveries.map((delivery) => (
                  <tr
                    key={delivery.id}
                    className="border-t border-gray-100"
                  >
                    <td className="p-3 font-medium text-gray-800">
                      {delivery.document_number}
                    </td>
                    <td className="p-3">
                      {delivery.reseller_name ?? "—"}
                    </td>
                    <td className="p-3">
                      {formatDate(delivery.document_date)}
                    </td>
                    <td className="p-3 font-bold">
                      {formatMoney(delivery.total_amount)}
                    </td>
                    <td className="p-3">
                      <span
                        className={`rounded-full px-2 py-1 text-xs ${
                          delivery.status === "posted"
                            ? "bg-green-100 text-green-700"
                            : delivery.status === "reversed"
                              ? "bg-red-100 text-red-700"
                              : "bg-gray-100 text-gray-700"
                        }`}
                      >
                        {delivery.status === "posted"
                          ? "معتمد"
                          : delivery.status === "reversed"
                            ? "معكوس"
                            : "مسودة"}
                      </span>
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
