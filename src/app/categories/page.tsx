
"use client";

import { useCallback, useEffect, useState } from "react";
import { categoryService } from "@/lib/services/category.service";

import type {
  CardCategory,
  CategoryInput,
  CategoryStatus,
} from "@/lib/repositories/category.types";

const emptyForm: CategoryInput = {
  name: "",
  face_value: null,
  wholesale_price: 0,
  retail_price: null,
  description: "",
};

function formatMoney(value: number): string {
  return new Intl.NumberFormat("en-US").format(value) + " ر.ي";
}

function CategoryIcon({
  name,
}: {
  name: "category" | "search" | "check" | "pause" | "edit";
}) {
  const common = {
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

  switch (name) {
    case "category":
      return (
        <svg {...common}>
          <rect x="3" y="3" width="8" height="8" rx="1.5" />
          <rect x="13" y="3" width="8" height="8" rx="1.5" />
          <rect x="3" y="13" width="8" height="8" rx="1.5" />
          <rect x="13" y="13" width="8" height="8" rx="1.5" />
        </svg>
      );
    case "search":
      return (
        <svg {...common}>
          <circle cx="11" cy="11" r="7" />
          <path d="m20 20-4-4" />
        </svg>
      );
    case "check":
      return <svg {...common}><path d="m5 12 4 4L19 6" /></svg>;
    case "pause":
      return <svg {...common}><path d="M8 5v14M16 5v14" /></svg>;
    case "edit":
      return (
        <svg {...common}>
          <path d="M12 20h9" />
          <path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L8 18l-4 1 1-4Z" />
        </svg>
      );
  }
}

function StatCard({
  title,
  value,
  type,
}: {
  title: string;
  value: number;
  type: "total" | "active" | "inactive";
}) {
  const styles = {
    total: {
      icon: "bg-blue-50 text-blue-600",
      number: "text-slate-900",
    },
    active: {
      icon: "bg-emerald-50 text-emerald-600",
      number: "text-emerald-600",
    },
    inactive: {
      icon: "bg-rose-50 text-rose-600",
      number: "text-rose-600",
    },
  };

  return (
    <div className="rounded-2xl border border-[#E5EAF2] bg-white p-3.5 shadow-[0_3px_12px_rgba(31,52,86,0.04)] sm:p-5">
      <div className="flex items-center justify-between gap-1">
        <p className="text-[11px] font-semibold leading-5 text-slate-500 sm:text-sm">
          {title}
        </p>
        <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${styles[type].icon}`}>
          {type === "total" && <CategoryIcon name="category" />}
          {type === "active" && <CategoryIcon name="check" />}
          {type === "inactive" && <CategoryIcon name="pause" />}
        </span>
      </div>
      <p className={`mt-2 text-2xl font-extrabold tabular-nums sm:text-3xl ${styles[type].number}`}>
        {value}
      </p>
    </div>
  );
}

export default function CategoriesPage() {
  const [categories, setCategories] = useState<CardCategory[]>([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<
    CategoryStatus | "all"
  >("all");

  const [form, setForm] = useState<CategoryInput>(emptyForm);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [showForm, setShowForm] = useState(false);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadCategories = useCallback(async () => {
    try {
      setLoading(true);

      const data = await categoryService.list({
        search,
        status: statusFilter,
        limit: 500,
      });

      setCategories(data);
      setError("");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "تعذر تحميل فئات الكروت."
      );
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter]);

  useEffect(() => {
    void loadCategories();
  }, [loadCategories]);

  function updateField(
    field: keyof CategoryInput,
    value: string | number | null,
  ) {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));
  }

  function openAddForm() {
    setEditingId(null);
    setForm({ ...emptyForm });
    setError("");
    setSuccess("");
    setShowForm(true);
  }

  function openEditForm(category: CardCategory) {
    setEditingId(category.id);

    setForm({
      name: category.name,
      face_value: category.face_value,
      wholesale_price: category.wholesale_price,
      retail_price: category.retail_price,
      description: category.description ?? "",
    });

    setError("");
    setSuccess("");
    setShowForm(true);
  }

  function closeForm() {
    if (saving) return;

    setShowForm(false);
    setEditingId(null);
    setForm({ ...emptyForm });
  }

  async function handleSubmit(
    event: React.FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    try {
      setSaving(true);
      setError("");
      setSuccess("");

      if (editingId !== null) {
        await categoryService.update(editingId, form);
        setSuccess("تم تحديث الفئة بنجاح.");
      } else {
        await categoryService.create(form);
        setSuccess("تمت إضافة الفئة بنجاح.");
      }

      setShowForm(false);
      setEditingId(null);
      setForm({ ...emptyForm });

      await loadCategories();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "حدث خطأ أثناء حفظ الفئة."
      );
    } finally {
      setSaving(false);
    }
  }

  async function toggleStatus(category: CardCategory) {
    const nextStatus: CategoryStatus =
      category.status === "active" ? "inactive" : "active";

    const confirmed = window.confirm(
      nextStatus === "inactive"
        ? `هل تريد إيقاف فئة "${category.name}"؟`
        : `هل تريد تفعيل فئة "${category.name}"؟`
    );

    if (!confirmed) return;

    try {
      setError("");
      setSuccess("");

      await categoryService.setStatus(
        category.id,
        nextStatus,
      );

      setSuccess("تم تحديث حالة الفئة بنجاح.");
      await loadCategories();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "تعذر تحديث حالة الفئة."
      );
    }
  }

  const activeCount = categories.filter(
    (item) => item.status === "active",
  ).length;

  const inactiveCount = categories.filter(
    (item) => item.status === "inactive",
  ).length;

  const inputClass =
    "w-full rounded-xl border border-[#E2E8F0] bg-white px-4 py-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-100";

  const labelClass = "mb-2 block text-sm font-semibold text-slate-700";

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
              <CategoryIcon name="category" />
            </span>
            <div>
              <h1 className="text-xl font-extrabold text-[#17243B] sm:text-2xl">
                الفئات
              </h1>
              <p className="mt-1 text-xs text-slate-500 sm:text-sm">
                إدارة أنواع الكروت وأسعار الجملة والتجزئة
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={openAddForm}
            className="flex min-h-12 items-center justify-center gap-2 rounded-xl bg-[#2864D8] px-5 py-3 text-sm font-bold text-white shadow-md shadow-blue-600/15 transition hover:bg-blue-700 active:scale-[0.98]"
          >
            <span className="text-xl leading-none">+</span>
            إضافة فئة جديدة
          </button>
        </header>

        {/* Alerts */}
        {success && (
          <div
            role="status"
            className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm font-medium text-emerald-700"
          >
            <CategoryIcon name="check" />
            {success}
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
          <StatCard title="إجمالي المعروض" value={categories.length} type="total" />
          <StatCard title="النشطة" value={activeCount} type="active" />
          <StatCard title="المتوقفة" value={inactiveCount} type="inactive" />
        </section>

        {/* Search and Filter */}
        <section className="rounded-2xl border border-[#E5EAF2] bg-white p-3.5 shadow-[0_3px_12px_rgba(31,52,86,0.04)] sm:p-4">
          <div className="flex flex-col gap-3 sm:flex-row">
            <div className="relative min-w-0 flex-1">
              <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400">
                <CategoryIcon name="search" />
              </span>
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="ابحث عن اسم الفئة..."
                className={`${inputClass} pr-11`}
              />
            </div>

            <select
              value={statusFilter}
              onChange={(event) =>
                setStatusFilter(
                  event.target.value as CategoryStatus | "all",
                )
              }
              className={`${inputClass} sm:w-44`}
              aria-label="تصفية حسب الحالة"
            >
              <option value="all">جميع الحالات</option>
              <option value="active">النشطة فقط</option>
              <option value="inactive">المتوقفة فقط</option>
            </select>
          </div>
        </section>

        {/* Categories List */}
        <section className="overflow-hidden rounded-2xl border border-[#E5EAF2] bg-white shadow-[0_3px_12px_rgba(31,52,86,0.04)]">
          <div className="flex items-center justify-between border-b border-slate-100 px-4 py-4 sm:px-5">
            <div>
              <h2 className="font-bold text-slate-800">
                قائمة الفئات
              </h2>
              <p className="mt-1 text-xs text-slate-400">
                {categories.length} فئة معروضة
              </p>
            </div>
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#EDF3FF] text-[#2864D8]">
              <CategoryIcon name="category" />
            </span>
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
                  <div className="mt-4 h-12 rounded bg-slate-100" />
                </div>
              ))}
            </div>
          ) : categories.length === 0 ? (
            <div className="px-5 py-14 text-center">
              <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
                <CategoryIcon name="category" />
              </span>
              <p className="mt-4 font-bold text-slate-700">
                لا توجد فئات لعرضها
              </p>
              <p className="mt-2 text-sm text-slate-400">
                أضف فئة جديدة أو غيّر خيارات البحث.
              </p>
              {!search && statusFilter === "all" && (
                <button
                  type="button"
                  onClick={openAddForm}
                  className="mt-5 rounded-xl bg-[#2864D8] px-5 py-2.5 text-sm font-bold text-white"
                >
                  إضافة أول فئة
                </button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3 p-3 sm:grid-cols-2 sm:gap-4 sm:p-4 lg:grid-cols-3">
              {categories.map((category) => (
                <article
                  key={category.id}
                  className="rounded-2xl border border-[#E8EDF5] bg-white p-4 transition duration-200 hover:border-blue-200 hover:shadow-[0_5px_18px_rgba(31,75,145,0.07)] sm:p-5"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#EDF3FF] text-[#2864D8]">
                        <CategoryIcon name="category" />
                      </span>
                      <div className="min-w-0">
                        <h3 className="truncate font-bold text-slate-800">
                          {category.name}
                        </h3>
                        {category.face_value !== null && (
                          <p className="mt-1 text-xs text-slate-500">
                            القيمة الاسمية: {formatMoney(category.face_value)}
                          </p>
                        )}
                      </div>
                    </div>

                    <span
                      className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-bold ${
                        category.status === "active"
                          ? "bg-emerald-50 text-emerald-700"
                          : "bg-rose-50 text-rose-700"
                      }`}
                    >
                      {category.status === "active" ? "نشطة" : "متوقفة"}
                    </span>
                  </div>

                  <div className="my-4 grid grid-cols-2 gap-2.5">
                    <div className="rounded-xl bg-[#EDF3FF] p-3">
                      <p className="text-[11px] font-medium text-slate-500">
                        سعر الجملة
                      </p>
                      <p className="mt-1 break-words text-sm font-extrabold text-[#2864D8]">
                        {formatMoney(category.wholesale_price)}
                      </p>
                    </div>

                    <div className="rounded-xl bg-slate-50 p-3">
                      <p className="text-[11px] font-medium text-slate-500">
                        سعر التجزئة
                      </p>
                      <p className="mt-1 break-words text-sm font-extrabold text-slate-700">
                        {category.retail_price !== null
                          ? formatMoney(category.retail_price)
                          : "غير محدد"}
                      </p>
                    </div>
                  </div>

                  {category.description && (
                    <p className="mb-4 rounded-lg bg-slate-50 px-3 py-2 text-xs leading-5 text-slate-500">
                      {category.description}
                    </p>
                  )}

                  <div className="flex items-center gap-2 border-t border-slate-100 pt-3">
                    <button
                      type="button"
                      onClick={() => openEditForm(category)}
                      className="flex flex-1 items-center justify-center gap-2 rounded-lg bg-blue-50 px-3 py-2.5 text-xs font-bold text-blue-700 transition hover:bg-blue-100"
                    >
                      <CategoryIcon name="edit" />
                      تعديل
                    </button>

                    <button
                      type="button"
                      onClick={() => void toggleStatus(category)}
                      className={`flex flex-1 items-center justify-center gap-2 rounded-lg px-3 py-2.5 text-xs font-bold transition ${
                        category.status === "active"
                          ? "bg-rose-50 text-rose-700 hover:bg-rose-100"
                          : "bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                      }`}
                    >
                      {category.status === "active"
                        ? "إيقاف الفئة"
                        : "تفعيل الفئة"}
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        {/* Add / Edit Modal */}
        {showForm && (
          <div
            className="fixed inset-0 z-[100] flex items-end justify-center overflow-y-auto bg-slate-950/50 p-0 backdrop-blur-[2px] sm:items-center sm:p-4"
            onMouseDown={(event) => {
              if (event.target === event.currentTarget) closeForm();
            }}
          >
            <div className="my-auto max-h-[92dvh] w-full overflow-y-auto rounded-t-3xl bg-white p-5 shadow-2xl sm:max-h-[90vh] sm:max-w-xl sm:rounded-2xl sm:p-6">
              <div className="mb-5 flex items-center justify-between border-b border-slate-100 pb-4">
                <div>
                  <h2 className="text-lg font-extrabold text-slate-800">
                    {editingId !== null
                      ? "تعديل الفئة"
                      : "إضافة فئة جديدة"}
                  </h2>
                  <p className="mt-1 text-xs text-slate-400">
                    أدخل بيانات الفئة وأسعارها
                  </p>
                </div>

                <button
                  type="button"
                  onClick={closeForm}
                  disabled={saving}
                  className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-100 text-xl text-slate-500 transition hover:bg-slate-200 disabled:opacity-50"
                  aria-label="إغلاق"
                >
                  ×
                </button>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className={labelClass}>
                    اسم الفئة *
                  </label>
                  <input
                    required
                    value={form.name}
                    onChange={(event) =>
                      updateField("name", event.target.value)
                    }
                    placeholder="مثال: كرت 1000"
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className={labelClass}>
                    القيمة الاسمية للكرت
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    value={form.face_value ?? ""}
                    onChange={(event) =>
                      updateField(
                        "face_value",
                        event.target.value === ""
                          ? null
                          : Number(event.target.value),
                      )
                    }
                    placeholder="اختياري"
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className={labelClass}>
                    سعر الجملة المعتمد *
                  </label>
                   <input
                    required
                    type="number"
                    min="1"
                    step="1"
                    value={
                      form.wholesale_price === 0
                        ? ""
                        : form.wholesale_price
                    }
                    onChange={(event) =>
                      updateField(
                        "wholesale_price",
                        event.target.value === ""
                          ? 0
                          : Number(event.target.value),
                      )
                    }
                    placeholder="بالريال اليمني"
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className={labelClass}>
                    سعر التجزئة
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    value={form.retail_price ?? ""}
                    onChange={(event) =>
                      updateField(
                        "retail_price",
                        event.target.value === ""
                          ? null
                          : Number(event.target.value),
                      )
                    }
                    placeholder="اختياري"
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className={labelClass}>
                    الوصف أو مدة الكرت
                  </label>
                  <textarea
                    rows={3}
                    value={form.description ?? ""}
                    onChange={(event) =>
                      updateField("description", event.target.value)
                    }
                    placeholder="مثال: صلاحية 24 ساعة..."
                    className={`${inputClass} resize-y`}
                  />
                </div>

                <div className="flex flex-col-reverse gap-3 border-t border-slate-100 pt-4 sm:flex-row">
                  <button
                    type="button"
                    onClick={closeForm}
                    disabled={saving}
                    className="flex-1 rounded-xl border border-slate-200 px-4 py-3 text-sm font-bold text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"
                  >
                    إلغاء
                  </button>
                    <button
                    type="submit"
                    disabled={saving}
                    className="flex-1 rounded-xl bg-[#2864D8] px-4 py-3 text-sm font-bold text-white shadow-md shadow-blue-600/15 transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {saving
                      ? "جارٍ الحفظ..."
                      : editingId !== null
                        ? "حفظ التعديلات"
                        : "إضافة الفئة"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
