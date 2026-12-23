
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
    setForm(emptyForm);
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
    setForm(emptyForm);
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
      setForm(emptyForm);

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

  return (
    <main
      dir="rtl"
      className="min-h-screen bg-slate-50 p-4 text-slate-800 sm:p-6"
    >
      <div className="mx-auto max-w-5xl space-y-6">
        <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">
              فئات الكروت
            </h1>

            <p className="mt-2 text-sm text-slate-500">
              إدارة أنواع الكروت وأسعار الجملة والتجزئة.
            </p>
          </div>

          <button
            type="button"
            onClick={openAddForm}
            className="rounded-xl bg-blue-600 px-5 py-3 font-semibold text-white hover:bg-blue-700"
          >
            + إضافة فئة جديدة
          </button>
        </header>

        {success && (
          <div className="rounded-xl border border-green-200 bg-green-50 p-3 text-sm text-green-700">
            {success}
          </div>
        )}

        {error && (
          <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
            {error}
          </div>
        )}

        <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-sm text-slate-500">
              إجمالي الفئات المعروضة
            </p>
            <p className="mt-2 text-3xl font-bold">
              {categories.length}
            </p>
          </div>

          <div className="rounded-2xl border border-green-200 bg-white p-5 shadow-sm">
            <p className="text-sm text-slate-500">
              الفئات النشطة
            </p>
            <p className="mt-2 text-3xl font-bold text-green-600">
              {activeCount}
            </p>
          </div>

          <div className="rounded-2xl border border-red-200 bg-white p-5 shadow-sm">
            <p className="text-sm text-slate-500">
              الفئات المتوقفة
            </p>
            <p className="mt-2 text-3xl font-bold text-red-600">
              {inactiveCount}
            </p>
          </div>
        </section>

        <section className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:flex-row">
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="ابحث عن اسم الفئة..."
            className="min-w-0 flex-1 rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-blue-500"
          />

          <select
            value={statusFilter}
            onChange={(event) =>
              setStatusFilter(
                event.target.value as CategoryStatus | "all",
              )
            }
            className="rounded-xl border border-slate-200 bg-white px-4 py-3 outline-none focus:border-blue-500"
          >
            <option value="all">جميع الحالات</option>
            <option value="active">نشطة</option>
            <option value="inactive">متوقفة</option>
          </select>
        </section>

        <section>
          <h2 className="mb-3 font-bold text-slate-800">
            قائمة الفئات
          </h2>

          {loading ? (
            <div className="rounded-2xl bg-white p-10 text-center text-slate-500">
              جارٍ تحميل الفئات...
            </div>
          ) : categories.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center">
              <p className="font-semibold">
                لا توجد فئات لعرضها
              </p>
              <p className="mt-2 text-sm text-slate-500">
                أضف فئة جديدة للبدء.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {categories.map((category) => (
                <article
                  key={category.id}
                  className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className="text-lg font-bold text-slate-900">
                        {category.name}
                      </h3>

                      {category.face_value !== null && (
                        <p className="mt-1 text-sm text-slate-500">
                          القيمة الاسمية: {formatMoney(category.face_value)}
                        </p>
                      )}
                    </div>

                    <span
                      className={
                        category.status === "active"
                          ? "shrink-0 rounded-full bg-green-100 px-3 py-1 text-xs font-semibold text-green-700"
                          : "shrink-0 rounded-full bg-red-100 px-3 py-1 text-xs font-semibold text-red-700"
                      }
                    >
                      {category.status === "active" ? "نشطة" : "متوقفة"}
                    </span>
                  </div>

                  <div className="my-4 grid grid-cols-2 gap-3">
                    <div className="rounded-xl bg-blue-50 p-3">
                      <p className="text-xs text-slate-500">
                        سعر الجملة
                      </p>
                      <p className="mt-1 font-bold text-blue-700">
                        {formatMoney(category.wholesale_price)}
                      </p>
                    </div>

                    <div className="rounded-xl bg-slate-50 p-3">
                      <p className="text-xs text-slate-500">
                        سعر التجزئة
                      </p>
                      <p className="mt-1 font-bold">
                        {category.retail_price !== null
                          ? formatMoney(category.retail_price)
                          : "غير محدد"}
                      </p>
                    </div>
                  </div>

                  {category.description && (
                    <p className="mb-4 text-sm text-slate-500">
                      {category.description}
                    </p>
                  )}

                  <div className="flex items-center justify-between border-t border-slate-100 pt-4">
                    <button
                      type="button"
                      onClick={() => openEditForm(category)}
                      className="font-semibold text-blue-600 hover:text-blue-800"
                    >
                      تعديل البيانات
                    </button>

                    <button
                      type="button"
                      onClick={() => void toggleStatus(category)}
                      className={
                        category.status === "active"
                          ? "font-semibold text-red-600 hover:text-red-800"
                          : "font-semibold text-green-600 hover:text-green-800"
                      }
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

        {showForm && (
          <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/50 p-4">
            <div className="my-auto w-full max-w-xl rounded-2xl bg-white p-5 shadow-xl sm:p-6">
              <div className="mb-5 flex items-center justify-between">
                <h2 className="text-xl font-bold">
                  {editingId !== null
                    ? "تعديل الفئة"
                    : "إضافة فئة جديدة"}
                </h2>

                <button
                  type="button"
                  onClick={closeForm}
                  disabled={saving}
                  className="text-2xl text-slate-400"
                  aria-label="إغلاق"
                >
                  ×
                </button>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="mb-2 block text-sm font-semibold">
                    اسم الفئة *
                  </label>

                  <input
                    required
                    value={form.name}
                    onChange={(event) =>
                      updateField("name", event.target.value)
                    }
                    placeholder="مثال: كرت 1000"
                    className="w-full rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold">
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
                    className="w-full rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold">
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
                    className="w-full rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold">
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
                    className="w-full rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold">
                    الوصف أو مدة الكرت
                  </label>

                  <textarea
                    rows={3}
                    value={form.description ?? ""}
                    onChange={(event) =>
                      updateField("description", event.target.value)
                    }
                    placeholder="مثال: صلاحية 24 ساعة..."
                    className="w-full resize-y rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-blue-500"
                  />
                </div>

                <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row">
                  <button
                    type="button"
                    onClick={closeForm}
                    disabled={saving}
                    className="flex-1 rounded-xl border border-slate-200 px-4 py-3 font-semibold text-slate-600"
                  >
                    إلغاء
                  </button>

                  <button
                    type="submit"
                    disabled={saving}
                    className="flex-1 rounded-xl bg-blue-600 px-4 py-3 font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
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
