"use client";

import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";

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
  rowId: string;
  category_id: number;
  quantity: number;
}

type IconName =
  | "delivery"
  | "check"
  | "clock"
  | "money"
  | "search"
  | "plus"
  | "trash"
  | "close";

type StatType = "total" | "posted" | "amount";

const UI_CLASSES = {
  input:
    "w-full rounded-xl border border-[#E2E8F0] bg-white px-4 py-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-100",
  label: "mb-2 block text-sm font-semibold text-slate-700",
  card: "rounded-2xl border border-[#E5EAF2] bg-white shadow-[0_3px_12px_rgba(31,52,86,0.04)]",
} as const;

const STAT_STYLES: Record<StatType, { icon: string; number: string }> = {
  total: { icon: "bg-blue-50 text-blue-600", number: "text-slate-900" },
  posted: { icon: "bg-emerald-50 text-emerald-600", number: "text-emerald-600" },
  amount: { icon: "bg-orange-50 text-orange-600", number: "text-orange-600" },
};

const STATUS_META: Record<string, { label: string; className: string }> = {
  posted: { label: "معتمد", className: "bg-emerald-50 text-emerald-700" },
  reversed: { label: "معكوس", className: "bg-rose-50 text-rose-700" },
  draft: { label: "مسودة", className: "bg-slate-100 text-slate-600" },
};

const createEmptyItem = (): DeliveryFormItem => ({
  rowId: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
  category_id: 0,
  quantity: 1,
});

function getTodayDate(): string {
  const date = new Date();
  const offset = date.getTimezoneOffset() * 60_000;
  return new Date(date.getTime() - offset).toISOString().slice(0, 10);
}

function formatMoney(value: number): string {
  return `${new Intl.NumberFormat("ar-YE").format(value)} ر.ي`;
}

function formatDate(value: string): string {
  if (!value) return "—";
  return new Date(value).toLocaleDateString("ar-YE");
}

function filterActiveByStatus<T extends { status: string }>(list: T[]): T[] {
  return list.filter((item) => item.status === "active");
}

function validateDeliveryForm(params: {
  resellerId: string;
  documentDate: string;
  items: DeliveryFormItem[];
  totalAmount: number;
}): string | null {
  const { resellerId, documentDate, items, totalAmount } = params;

  if (!resellerId) return "يرجى اختيار نقطة البيع.";
  if (!documentDate) return "يرجى تحديد تاريخ التسليم.";
  if (items.some((item) => !item.category_id)) {
    return "يرجى اختيار فئة لكل بند.";
  }
  if (
    items.some(
      (item) => !Number.isInteger(item.quantity) || item.quantity <= 0,
    )
  ) {
    return "يجب أن تكون جميع الكميات أعداداً صحيحة أكبر من صفر.";
  }

  const selectedIds = items.map((item) => item.category_id);
  if (new Set(selectedIds).size !== selectedIds.length) {
    return "لا يمكن إضافة الفئة نفسها أكثر من مرة.";
  }

  if (totalAmount <= 0 || !Number.isSafeInteger(totalAmount)) {
    return "إجمالي السند غير صحيح.";
  }

  return null;
}

function Icon({ name }: { name: IconName }) {
  const svgProps = {
    width: 22,
    height: 22,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.8,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true as const,
  };

  const paths: Record<IconName, React.ReactNode> = {
    delivery: (
      <>
        <path d="M3 7h13v11H3z" />
        <path d="M16 11h3l2 3v4h-5z" />
        <circle cx="7.5" cy="18" r="1.5" />
        <circle cx="18.5" cy="18" r="1.5" />
        <path d="M6 10h7M6 13h5" />
      </>
    ),
    check: <path d="m5 12 4 4L19 6" />,
    clock: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 7v5l3 2" />
      </>
    ),
    money: (
      <>
        <rect x="2.5" y="5" width="19" height="14" rx="2" />
        <circle cx="12" cy="12" r="3" />
        <path d="M6 9h.01M18 15h.01" />
      </>
    ),
    search: (
      <>
        <circle cx="11" cy="11" r="7" />
        <path d="m20 20-4-4" />
      </>
    ),
    plus: <path d="M12 5v14M5 12h14" />,
    trash: (
      <path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6M10 11v5M14 11v5" />
    ),
    close: <path d="M18 6 6 18M6 6l12 12" />,
  };

  return <svg {...svgProps}>{paths[name]}</svg>;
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
  const iconByType: Record<StatType, IconName> = {
    total: "delivery",
    posted: "check",
    amount: "money",
  };

  return (
    <div className={`${UI_CLASSES.card} p-3.5 sm:p-5`}>
      <div className="flex items-center justify-between gap-1">
        <p className="text-[11px] font-semibold text-slate-500 sm:text-sm">
          {title}
        </p>
        <span
          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${STAT_STYLES[type].icon}`}
        >
          <Icon name={iconByType[type]} />
        </span>
      </div>
      <p
        className={`mt-2 break-words text-xl font-extrabold tabular-nums sm:text-2xl ${STAT_STYLES[type].number}`}
      >
        {value}
      </p>
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const meta = STATUS_META[status] ?? STATUS_META.draft;
  return (
    <span
      className={`inline-flex rounded-full px-3 py-1 text-xs font-bold ${meta.className}`}
    >
      {meta.label}
    </span>
  );
}

export default function DeliveriesPage() {
  const [deliveries, setDeliveries] = useState<Delivery[]>([]);
  const [resellers, setResellers] = useState<ResellerOption[]>([]);
  const [categories, setCategories] = useState<CategoryOption[]>([]);

  const [isFormOpen, setIsFormOpen] = useState(false);

  const [resellerId, setResellerId] = useState("");
  const [documentDate, setDocumentDate] = useState(getTodayDate);
  const [notes, setNotes] = useState("");
  const [items, setItems] = useState<DeliveryFormItem[]>(() => [
    createEmptyItem(),
  ]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [historySearch, setHistorySearch] = useState("");

  const categoryMap = useMemo(
    () => new Map(categories.map((category) => [category.id, category])),
    [categories],
  );

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const [deliveryData, resellerData, categoryData] = await Promise.all([
        deliveryService.list(),
        resellerService.list(),
        categoryService.list(),
      ]);

      setDeliveries(deliveryData);
      setResellers(filterActiveByStatus(resellerData));
      setCategories(filterActiveByStatus(categoryData));
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "تعذر تحميل بيانات الصفحة.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const openNewDeliveryForm = () => {
    setError("");
    setIsFormOpen(true);
    requestAnimationFrame(() => {
      document.getElementById("new-delivery-form")?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    });
  };

  const resetForm = () => {
    setResellerId("");
    setDocumentDate(getTodayDate());
    setNotes("");
    setItems([createEmptyItem()]);
  };

  const addItem = () => {
    setItems((current) => [...current, createEmptyItem()]);
  };

  const removeItem = (rowId: string) => {
    setItems((current) =>
      current.length === 1
        ? current
        : current.filter((item) => item.rowId !== rowId),
    );
  };

  const updateItem = (
    rowId: string,
    field: "category_id" | "quantity",
    value: number,
  ) => {
    setItems((current) =>
      current.map((item) =>
        item.rowId === rowId ? { ...item, [field]: value } : item,
      ),
    );
  };

  const { totalAmount, selectedQuantity } = useMemo(() => {
    return items.reduce(
      (acc, item) => {
        const category = categoryMap.get(item.category_id);
        if (!category || item.quantity <= 0) return acc;

        return {
          totalAmount: acc.totalAmount + category.wholesale_price * item.quantity,
          selectedQuantity: acc.selectedQuantity + item.quantity,
        };
      },
      { totalAmount: 0, selectedQuantity: 0 },
    );
  }, [items, categoryMap]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setSuccess("");

    const validationError = validateDeliveryForm({
      resellerId,
      documentDate,
      items,
      totalAmount,
    });

    if (validationError) {
      setError(validationError);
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
        items: items.map(({ category_id, quantity }) => ({
          category_id,
          quantity,
        })),
      });

      setDeliveries((current) => [newDelivery, ...current]);
      resetForm();
      setIsFormOpen(false);
      setSuccess(
        `تم اعتماد سند التسليم بنجاح. رقم السند: ${newDelivery.document_number}`,
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "تعذر إنشاء سند التسليم.",
      );
    } finally {
      setSaving(false);
    }
  };

  const postedDeliveries = useMemo(
    () => deliveries.filter((delivery) => delivery.status === "posted"),
    [deliveries],
  );

  const totalPostedAmount = useMemo(
    () =>
      postedDeliveries.reduce(
        (total, delivery) => total + delivery.total_amount,
        0,
      ),
    [postedDeliveries],
  );

  const filteredDeliveries = useMemo(() => {
    const query = historySearch.trim().toLowerCase();
    if (!query) return deliveries;

    return deliveries.filter(
      (delivery) =>
        delivery.document_number.toLowerCase().includes(query) ||
        (delivery.reseller_name ?? "").toLowerCase().includes(query),
    );
  }, [deliveries, historySearch]);

  const canSubmit =
    !saving && !loading && resellers.length > 0 && categories.length > 0;
  return (
    <main
      dir="rtl"
      className="min-h-screen bg-[#F3F6FB] px-4 pb-10 pt-5 text-[#17243B] sm:px-6 sm:pt-6"
    >
      <div className="mx-auto max-w-6xl space-y-5">
        {/* Header */}
        <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#E8F0FF] text-[#2864D8]">
              <Icon name="delivery" />
            </span>
            <div>
              <h1 className="text-xl font-extrabold text-[#17243B] sm:text-2xl">
                التسليمات
              </h1>
              <p className="mt-1 text-xs text-slate-500 sm:text-sm">
                إنشاء سندات تسليم الكروت ومتابعة المديونية
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={openNewDeliveryForm}
            className="flex min-h-12 items-center justify-center gap-2 rounded-xl bg-[#2864D8] px-5 py-3 text-sm font-bold text-white shadow-md shadow-blue-600/15 transition hover:bg-blue-700 active:scale-[0.98]"
          >
            <Icon name="plus" />
            سند تسليم جديد
          </button>
        </header>

        {/* Alerts */}
        {success && (
          <div
            role="status"
            className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm font-medium text-emerald-700"
          >
            <div className="flex items-center gap-2">
              <Icon name="check" />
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
            value={deliveries.length}
            type="total"
          />
          <StatCard
            title="السندات المعتمدة"
            value={postedDeliveries.length}
            type="posted"
          />
          <StatCard
            title="إجمالي التسليمات"
            value={formatMoney(totalPostedAmount)}
            type="amount"
          />
        </section>

        {/* New Delivery Form (Hidden until triggered) */}
        {isFormOpen && (
          <form
            id="new-delivery-form"
            onSubmit={handleSubmit}
            className={`${UI_CLASSES.card} scroll-mt-4 space-y-5 p-4 sm:p-6`}
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div>
                <h2 className="text-lg font-extrabold text-slate-800">
                  إنشاء سند تسليم
                </h2>
                <p className="mt-1 text-xs text-slate-400">
                  اختر نقطة البيع وأضف فئات الكروت والكميات
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsFormOpen(false)}
                aria-label="إغلاق النموذج"
                className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100 text-slate-600 transition hover:bg-slate-200"
              >
                <Icon name="close" />
              </button>
            </div>

            {/* Basic Information */}
            <section className="space-y-4">
              <h3 className="text-sm font-bold text-slate-700">بيانات السند</h3>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className={UI_CLASSES.label}>نقطة البيع *</label>
                  <select
                    required
                    value={resellerId}
                    onChange={(event) => setResellerId(event.target.value)}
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
                  <label className={UI_CLASSES.label}>تاريخ التسليم *</label>
                  <input
                    required
                    type="date"
                    value={documentDate}
                    onChange={(event) => setDocumentDate(event.target.value)}
                    disabled={saving}
                    className={UI_CLASSES.input}
                  />
                </div>
              </div>
            </section>

            {/* Delivery Items */}
            <section className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h3 className="font-bold text-slate-800">بنود التسليم</h3>
                  <p className="mt-1 text-xs text-slate-400">
                    {items.length} بند في السند
                  </p>
                </div>

                <button
                  type="button"
                  onClick={addItem}
                  disabled={saving}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-blue-50 px-3 py-2.5 text-xs font-bold text-blue-700 transition hover:bg-blue-100 disabled:opacity-50"
                >
                  <Icon name="plus" />
                  إضافة فئة
                </button>
              </div>

              {items.map((item, index) => {
                const category = categoryMap.get(item.category_id);
                const subtotal = category
                  ? category.wholesale_price * item.quantity
                  : 0;

                return (
                  <div
                    key={item.rowId}
                    className="rounded-xl border border-[#E8EDF5] bg-[#FAFBFD] p-3.5 sm:p-4"
                  >
                    <div className="mb-3 flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-500">
                        البند {index + 1}
                      </span>

                      <button
                        type="button"
                        onClick={() => removeItem(item.rowId)}
                        disabled={saving || items.length === 1}
                        className="inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs font-semibold text-rose-600 transition hover:bg-rose-50 disabled:opacity-30"
                      >
                        <Icon name="trash" />
                        حذف
                      </button>
                    </div>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div className="sm:col-span-2">
                        <label className={UI_CLASSES.label}>فئة الكرت *</label>
                        <select
                          value={item.category_id || ""}
                          onChange={(event) =>
                            updateItem(
                              item.rowId,
                              "category_id",
                              Number(event.target.value),
                            )
                          }
                          disabled={saving}
                          className={UI_CLASSES.input}
                        >
                          <option value="">اختر فئة الكرت</option>
                          {categories.map((option) => (
                            <option key={option.id} value={option.id}>
                              {option.name}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className={UI_CLASSES.label}>الكمية *</label>
                        <input
                          type="number"
                          min="1"
                          step="1"
                          value={item.quantity}
                          onChange={(event) =>
                            updateItem(
                              item.rowId,
                              "quantity",
                              Number(event.target.value),
                            )
                          }
                          disabled={saving}
                          className={UI_CLASSES.input}
                        />
                      </div>

                      <div>
                        <label className={UI_CLASSES.label}>سعر الجملة</label>
                        <div
                          className={`${UI_CLASSES.input} bg-slate-50 font-semibold text-slate-600`}
                        >
                          {category
                            ? formatMoney(category.wholesale_price)
                            : "سيظهر بعد اختيار الفئة"}
                        </div>
                      </div>
                    </div>

                    <div className="mt-3 flex items-center justify-between rounded-xl border border-blue-100 bg-blue-50 px-3.5 py-3">
                      <span className="text-xs font-semibold text-slate-600">
                        إجمالي البند
                      </span>
                      <span className="font-extrabold text-[#2864D8]">
                        {formatMoney(subtotal)}
                      </span>
                    </div>
                  </div>
                );
              })}
            </section>

            {/* Notes */}
            <section>
              <label className={UI_CLASSES.label}>ملاحظات</label>
              <textarea
                value={notes}
                onChange={(event) => setNotes(event.target.value)}
                disabled={saving}
                rows={3}
                placeholder="أضف ملاحظات اختيارية للسند..."
                className={`${UI_CLASSES.input} resize-y`}
              />
            </section>

            {/* Total and Submit */}
            <section className="rounded-2xl border border-blue-100 bg-[#F3F7FF] p-4 sm:p-5">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <p className="text-xs text-slate-500">إجمالي الكمية</p>
                  <p className="mt-1 text-lg font-extrabold text-slate-800">
                    {selectedQuantity}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">إجمالي السند</p>
                  <p className="mt-1 break-words text-lg font-extrabold text-[#2864D8] sm:text-2xl">
                    {formatMoney(totalAmount)}
                  </p>
                </div>
              </div>

              <button
                type="submit"
                disabled={!canSubmit}
                className="mt-4 flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#2864D8] px-5 py-3 text-sm font-bold text-white shadow-md shadow-blue-600/15 transition hover:bg-blue-700 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Icon name="check" />
                {saving ? "جارٍ اعتماد السند..." : "اعتماد وحفظ سند التسليم"}
              </button>
            </section>

            {resellers.length === 0 && !loading && (
              <p className="rounded-xl bg-amber-50 p-3 text-xs leading-5 text-amber-700">
                لا توجد نقاط بيع نشطة. أضف نقطة بيع أو فعّل إحدى نقاط البيع أولاً.
              </p>
            )}

            {categories.length === 0 && !loading && (
              <p className="rounded-xl bg-amber-50 p-3 text-xs leading-5 text-amber-700">
                لا توجد فئات كروت نشطة. أضف فئة أو فعّل إحدى الفئات أولاً.
              </p>
            )}
          </form>
        )}

        {/* Delivery History */}
        <section className={`${UI_CLASSES.card} overflow-hidden`}>
          <div className="space-y-3 border-b border-slate-100 p-4 sm:p-5">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-extrabold text-slate-800">
                  سجل سندات التسليم
                </h2>
                <p className="mt-1 text-xs text-slate-400">
                  متابعة السندات السابقة وحالاتها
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

            <div className="relative">
              <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400">
                <Icon name="search" />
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
          ) : filteredDeliveries.length === 0 ? (
            <div className="px-5 py-12 text-center">
              <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
                <Icon name="delivery" />
              </span>
              <p className="mt-4 font-bold text-slate-700">
                لا توجد سندات لعرضها
              </p>
              <p className="mt-2 text-sm text-slate-400">
                {historySearch
                  ? "لم نعثر على نتائج مطابقة للبحث."
                  : "ستظهر سندات التسليم هنا بعد اعتمادها."}
              </p>
            </div>
          ) : (
            <>
              {/* Mobile cards */}
              <div className="space-y-3 p-3 sm:hidden">
                {filteredDeliveries.map((delivery) => (
                  <article
                    key={delivery.id}
                    className="rounded-xl border border-[#E8EDF5] p-4"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-xs text-slate-400">رقم السند</p>
                        <h3 className="mt-1 font-extrabold text-slate-800">
                          {delivery.document_number}
                        </h3>
                      </div>
                      <StatusBadge status={delivery.status} />
                    </div>

                    <div className="mt-4 grid grid-cols-2 gap-3 border-t border-slate-100 pt-3">
                      <div>
                        <p className="text-[11px] text-slate-400">نقطة البيع</p>
                        <p className="mt-1 text-sm font-semibold text-slate-700">
                          {delivery.reseller_name ?? "—"}
                        </p>
                      </div>
                      <div>
                        <p className="text-[11px] text-slate-400">تاريخ التسليم</p>
                        <p className="mt-1 text-sm font-semibold text-slate-700">
                          {formatDate(delivery.document_date)}
                        </p>
                      </div>
                    </div>

                    <div className="mt-3 flex items-center justify-between rounded-lg bg-blue-50 px-3 py-2.5">
                      <span className="text-xs font-semibold text-slate-600">
                        إجمالي السند
                      </span>
                      <span className="text-sm font-extrabold text-blue-700">
                        {formatMoney(delivery.total_amount)}
                      </span>
                    </div>
                  </article>
                ))}
              </div>

              {/* Desktop table */}
              <div className="hidden overflow-x-auto sm:block">
                <table className="w-full text-right text-sm">
                  <thead className="bg-[#F8FAFD] text-slate-500">
                    <tr>
                      <th className="px-5 py-4 font-semibold">رقم السند</th>
                      <th className="px-5 py-4 font-semibold">نقطة البيع</th>
                      <th className="px-5 py-4 font-semibold">التاريخ</th>
                      <th className="px-5 py-4 font-semibold">الإجمالي</th>
                      <th className="px-5 py-4 font-semibold">الحالة</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredDeliveries.map((delivery) => (
                      <tr
                        key={delivery.id}
                        className="border-t border-slate-100 transition hover:bg-slate-50/70"
                      >
                        <td className="px-5 py-4 font-bold text-slate-800">
                          {delivery.document_number}
                        </td>
                        <td className="px-5 py-4 text-slate-600">
                          {delivery.reseller_name ?? "—"}
                        </td>
                        <td className="px-5 py-4 text-slate-600">
                          {formatDate(delivery.document_date)}
                        </td>
                        <td className="px-5 py-4 font-bold text-slate-800">
                          {formatMoney(delivery.total_amount)}
                        </td>
                        <td className="px-5 py-4">
                          <StatusBadge status={delivery.status} />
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