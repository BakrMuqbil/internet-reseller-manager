"use client";

import { useCallback, useEffect, useState } from "react";
import { resellerService } from "@/lib/services/reseller.service";

import type {
  Reseller,
  ResellerInput,
  ResellerStatus,
  OpeningBalanceType,
} from "@/lib/repositories/reseller.types";

const emptyForm: ResellerInput = {
  name: "",
  contact_person: "",
  phone: "",
  address: "",
  notes: "",
  opening_balance_type: "none",
  opening_balance_amount: 0,
};

export default function ResellersPage() {
  const [resellers, setResellers] = useState<Reseller[]>([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<
    ResellerStatus | "all"
  >("all");

  const [form, setForm] = useState<ResellerInput>(emptyForm);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadResellers = useCallback(async () => {
    try {
      setLoading(true);

      const data = await resellerService.list({
        search,
        status: statusFilter,
        limit: 500,
      });

      setResellers(data);
      setError("");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "تعذر تحميل نقاط البيع.",
      );
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter]);

  useEffect(() => {
    void loadResellers();
  }, [loadResellers]);

  function openAddForm() {
    setEditingId(null);
    setForm({ ...emptyForm });
    setError("");
    setSuccess("");
    setShowForm(true);
  }

  function openEditForm(reseller: Reseller) {
    setEditingId(reseller.id);

    setForm({
      name: reseller.name,
      contact_person: reseller.contact_person ?? "",
      phone: reseller.phone ?? "",
      address: reseller.address ?? "",
      notes: reseller.notes ?? "",
      opening_balance_type: "none",
      opening_balance_amount: 0,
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

  function updateField(
    field: "name" | "contact_person" | "phone" | "address" | "notes",
    value: string,
  ) {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));
  }

  function updateOpeningBalanceType(value: OpeningBalanceType) {
    setForm((previous) => ({
      ...previous,
      opening_balance_type: value,
      opening_balance_amount:
        value === "none"
          ? 0
          : previous.opening_balance_amount,
    }));
  }

  function updateOpeningBalanceAmount(value: string) {
    setForm((previous) => ({
      ...previous,
      opening_balance_amount:
        value === "" ? 0 : Number(value),
    }));
  }

  async function handleSubmit(
    event: React.FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    if (!form.name.trim()) {
      setError("يرجى إدخال اسم نقطة البيع.");
      return;
    }

    if (
      editingId === null &&
      form.opening_balance_type !== "none"
    ) {
      const amount = form.opening_balance_amount ?? 0;

      if (!Number.isSafeInteger(amount) || amount <= 0) {
        setError(
          "يرجى إدخال مبلغ صحيح موجب للرصيد الافتتاحي.",
        );
        return;
      }
    }

    try {
      setSaving(true);
      setError("");
      setSuccess("");

      if (editingId !== null) {
        await resellerService.update(editingId, form);
        setSuccess("تم تحديث بيانات نقطة البيع بنجاح.");
      } else {
        await resellerService.create(form);
        setSuccess("تمت إضافة نقطة البيع ورصيده الافتتاحي بنجاح.");
      }

      setShowForm(false);
      setEditingId(null);
      setForm({ ...emptyForm });

      await loadResellers();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "حدث خطأ أثناء حفظ البيانات.",
      );
    } finally {
      setSaving(false);
    }
  }

  async function toggleStatus(reseller: Reseller) {
    const nextStatus: ResellerStatus =
      reseller.status === "active" ? "inactive" : "active";

    const confirmed = window.confirm(
      nextStatus === "inactive"
        ? `هل تريد إيقاف نقطة البيع "${reseller.name}"؟`
        : `هل تريد تفعيل نقطة البيع "${reseller.name}"؟`,
    );

    if (!confirmed) return;

    try {
      setError("");
      setSuccess("");

      await resellerService.setStatus(
        reseller.id,
        nextStatus,
      );

      setSuccess("تم تحديث حالة نقطة البيع بنجاح.");
      await loadResellers();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "تعذر تحديث حالة نقطة البيع.",
      );
    }
  }

  const activeCount = resellers.filter(
    (item) => item.status === "active",
  ).length;

  const inactiveCount = resellers.filter(
    (item) => item.status === "inactive",
  ).length;

  return (
    <main
      dir="rtl"
      className="min-h-screen bg-slate-50 p-4 text-slate-800 sm:p-6"
    >
      <div className="mx-auto max-w-6xl space-y-6">
        <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">
              نقاط البيع والموزعون
            </h1>
            <p className="mt-2 text-sm text-slate-500">
              إدارة بيانات نقاط البيع ومتابعة حالة نشاطها.
            </p>
          </div>

          <button
            type="button"
            onClick={openAddForm}
            className="rounded-xl bg-blue-600 px-5 py-3 font-semibold text-white transition hover:bg-blue-700"
          >
            + إضافة نقطة بيع جديد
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
              إجمالي نقاط البيع المعروضة
            </p>
            <p className="mt-2 text-3xl font-bold">
              {resellers.length}
            </p>
          </div>

          <div className="rounded-2xl border border-green-200 bg-white p-5 shadow-sm">
            <p className="text-sm text-slate-500">
              نقاط البيع النشطة
            </p>
            <p className="mt-2 text-3xl font-bold text-green-600">
              {activeCount}
            </p>
          </div>

          <div className="rounded-2xl border border-red-200 bg-white p-5 shadow-sm">
            <p className="text-sm text-slate-500">
              نقاط البيع الموقوفة
            </p>
            <p className="mt-2 text-3xl font-bold text-red-600">
              {inactiveCount}
            </p>
          </div>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex flex-col gap-3 sm:flex-row">
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="ابحث باسم نقطة البيع أو رقم الهاتف..."
              className="min-w-0 flex-1 rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            />

            <select
              value={statusFilter}
              onChange={(event) =>
                setStatusFilter(
                  event.target.value as ResellerStatus | "all",
                )
              }
              className="rounded-xl border border-slate-200 bg-white px-4 py-3 outline-none focus:border-blue-500"
            >
              <option value="all">جميع الحالات</option>
              <option value="active">نشط</option>
              <option value="inactive">موقوف</option>
            </select>
          </div>
        </section>

        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="border-b border-slate-100 p-4">
            <h2 className="font-bold">قائمة نقاط البيع</h2>
          </div>

          {loading ? (
            <div className="p-10 text-center text-slate-500">
              جارٍ تحميل البيانات...
            </div>
          ) : resellers.length === 0 ? (
            <div className="p-10 text-center">
              <p className="font-semibold text-slate-700">
                لا توجد نقاط بيع لعرضها
              </p>
              <p className="mt-2 text-sm text-slate-500">
                أضف نقطة بيعاً جديداً أو غيّر خيارات البحث.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[650px] text-right text-sm">
                <thead className="bg-slate-50 text-slate-500">
                  <tr>
                    <th className="px-4 py-4 font-semibold">نقطة البيع</th>
                    <th className="px-4 py-4 font-semibold">المسؤول</th>
                    <th className="px-4 py-4 font-semibold">الهاتف</th>
                    <th className="px-4 py-4 font-semibold">الحالة</th>
                    <th className="px-4 py-4 font-semibold">الإجراءات</th>
                  </tr>
                </thead>

                <tbody>
                  {resellers.map((reseller) => (
                    <tr
                      key={reseller.id}
                      className="border-t border-slate-100"
                    >
                      <td className="px-4 py-4 font-semibold">
                        {reseller.name}
                        {reseller.address && (
                          <p className="mt-1 text-xs font-normal text-slate-400">
                            {reseller.address}
                          </p>
                        )}
                      </td>

                      <td className="px-4 py-4">
                        {reseller.contact_person || "—"}
                      </td>

                      <td className="px-4 py-4" dir="ltr">
                        {reseller.phone || "—"}
                      </td>

                      <td className="px-4 py-4">
                        <span
                          className={
                            reseller.status === "active"
                              ? "rounded-full bg-green-100 px-3 py-1 text-xs font-semibold text-green-700"
                              : "rounded-full bg-red-100 px-3 py-1 text-xs font-semibold text-red-700"
                          }
                        >
                          {reseller.status === "active"
                            ? "نشط"
                            : "موقوف"}
                        </span>
                      </td>

                      <td className="px-4 py-4">
                        <div className="flex items-center gap-3">
                          <button
                            type="button"
                            onClick={() => openEditForm(reseller)}
                            className="font-semibold text-blue-600 hover:text-blue-800"
                          >
                            تعديل
                          </button>

                          <button
                            type="button"
                            onClick={() => void toggleStatus(reseller)}
                            className={
                              reseller.status === "active"
                                ? "font-semibold text-red-600 hover:text-red-800"
                                : "font-semibold text-green-600 hover:text-green-800"
                            }
                          >
                            {reseller.status === "active"
                              ? "إيقاف"
                              : "تفعيل"}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {showForm && (
          <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/50 p-4">
            <div className="my-auto w-full max-w-xl rounded-2xl bg-white p-5 shadow-xl sm:p-6">
              <div className="mb-5 flex items-center justify-between">
                <h2 className="text-xl font-bold">
                  {editingId !== null
                    ? "تعديل بيانات نقطة البيع"
                    : "إضافة نقطة بيع جديد"}
                </h2>

                <button
                  type="button"
                  onClick={closeForm}
                  disabled={saving}
                  className="text-2xl text-slate-400 hover:text-slate-700"
                  aria-label="إغلاق"
                >
                  ×
                </button>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="mb-2 block text-sm font-semibold">
                    اسم نقطة البيع *
                  </label>
                  <input
                    required
                    value={form.name ?? ""}
                    onChange={(event) =>
                      updateField("name", event.target.value)
                    }
                    placeholder="اسم نقطة البيع التجاري"
                    className="w-full rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold">
                    اسم الشخص المسؤول
                  </label>
                  <input
                    value={form.contact_person ?? ""}
                    onChange={(event) =>
                      updateField("contact_person", event.target.value)
                    }
                    placeholder="اسم المسؤول"
                    className="w-full rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold">
                    رقم الهاتف
                  </label>
                  <input
                    type="tel"
                    value={form.phone ?? ""}
                    onChange={(event) =>
                      updateField("phone", event.target.value)
                    }
                    placeholder="رقم الهاتف"
                    dir="ltr"
                    className="w-full rounded-xl border border-slate-200 px-4 py-3 text-right outline-none focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold">
                    العنوان أو المنطقة
                  </label>
                  <input
                    value={form.address ?? ""}
                    onChange={(event) =>
                      updateField("address", event.target.value)
                    }
                    placeholder="المنطقة أو العنوان"
                    className="w-full rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-blue-500"
                  />
                </div>

                {editingId === null && (
                  <div className="space-y-4 rounded-xl border border-blue-100 bg-blue-50/60 p-4">
                    <div>
                      <h3 className="font-bold text-slate-800">
                        الرصيد الافتتاحي
                      </h3>
                      <p className="mt-1 text-xs text-slate-500">
                        أدخل الرصيد السابق للنقطة بيع عند بدء استخدام النظام.
                      </p>
                    </div>

                    <div>
                      <label className="mb-2 block text-sm font-semibold">
                        نوع الرصيد
                      </label>
                      <select
                        value={form.opening_balance_type ?? "none"}
                        onChange={(event) =>
                          updateOpeningBalanceType(
                            event.target.value as OpeningBalanceType,
                          )
                        }
                        className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 outline-none focus:border-blue-500"
                      >
                        <option value="none">بدون رصيد</option>
                        <option value="debit">مدين - نقطة البيع عليه مبلغ</option>
                        <option value="credit">دائن - للنقطة بيع مبلغ لدينا</option>
                      </select>
                    </div>

                    {form.opening_balance_type !== "none" && (
                      <div>
                        <label className="mb-2 block text-sm font-semibold">
                          مبلغ الرصيد الافتتاحي (ريال يمني) *
                        </label>
                        <input
                          type="number"
                          min="1"
                          step="1"
                          required
                          value={
                            form.opening_balance_amount
                              ? form.opening_balance_amount
                              : ""
                          }
                          onChange={(event) =>
                            updateOpeningBalanceAmount(
                              event.target.value,
                            )
                          }
                          placeholder="أدخل المبلغ"
                          className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 outline-none focus:border-blue-500"
                        />
                        <p className="mt-2 text-xs text-slate-500">
                          {form.opening_balance_type === "debit"
                            ? "سيُضاف المبلغ إلى مديونية نقطة البيع."
                            : "سيُسجل المبلغ كرصيد دائن للنقطة بيع."}
                        </p>
                      </div>
                    )}
                  </div>
                )}

                <div>
                  <label className="mb-2 block text-sm font-semibold">
                    ملاحظات
                  </label>
                  <textarea
                    rows={3}
                    value={form.notes ?? ""}
                    onChange={(event) =>
                      updateField("notes", event.target.value)
                    }
                    placeholder="ملاحظات إضافية..."
                    className="w-full resize-y rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-blue-500"
                  />
                </div>

                <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row">
                  <button
                    type="button"
                    onClick={closeForm}
                    disabled={saving}
                    className="flex-1 rounded-xl border border-slate-200 px-4 py-3 font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-50"
                  >
                    إلغاء
                  </button>

                   <button
                    type="submit"
                    disabled={saving}
                    className="flex-1 rounded-xl bg-blue-600 px-4 py-3 font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {saving
                      ? "جارٍ الحفظ..."
                      : editingId !== null
                        ? "حفظ التعديلات"
                        : "إضافة نقطة البيع"}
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