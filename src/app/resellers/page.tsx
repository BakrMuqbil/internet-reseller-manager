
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

function StoreIcon({ name }: { name: "store" | "users" | "check" | "pause" | "search" | "edit" | "phone" | "map" }) {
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
    case "store":
      return <svg {...common}><path d="M3 10h18l-1.5-6h-15L3 10Z" /><path d="M5 10v10h14V10M9 20v-6h6v6" /><path d="M3 10a3 3 0 0 0 6 0 3 3 0 0 0 6 0 3 3 0 0 0 6 0" /></svg>;
    case "users":
      return <svg {...common}><path d="M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" /><circle cx="10" cy="7" r="4" /><path d="M20 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" /></svg>;
    case "check":
      return <svg {...common}><path d="m5 12 4 4L19 6" /></svg>;
    case "pause":
      return <svg {...common}><path d="M8 5v14M16 5v14" /></svg>;
    case "search":
      return <svg {...common}><circle cx="11" cy="11" r="7" /><path d="m20 20-4-4" /></svg>;
    case "edit":
      return <svg {...common}><path d="M12 20h9" /><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L8 18l-4 1 1-4Z" /></svg>;
    case "phone":
      return <svg {...common}><path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.4 19.4 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7l.5 2.8a2 2 0 0 1-.6 1.9L7.7 9.7a16 16 0 0 0 6.6 6.6l1.3-1.3a2 2 0 0 1 1.9-.6l2.8.5a2 2 0 0 1 1.7 2Z" /></svg>;
    case "map":
      return <svg {...common}><path d="m3 6 6-3 6 3 6-3v15l-6 3-6-3-6 3V6Z" /><path d="M9 3v15M15 6v15" /></svg>;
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
      icon: "text-blue-600 bg-blue-50",
      number: "text-slate-900",
    },
    active: {
      icon: "text-emerald-600 bg-emerald-50",
      number: "text-emerald-600",
    },
    inactive: {
      icon: "text-rose-600 bg-rose-50",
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
          {type === "total" && <StoreIcon name="users" />}
          {type === "active" && <StoreIcon name="check" />}
          {type === "inactive" && <StoreIcon name="pause" />}
        </span>
      </div>
      <p className={`mt-2 text-2xl font-extrabold tabular-nums sm:text-3xl ${styles[type].number}`}>
        {value}
      </p>
    </div>
  );
}

export default function ResellersPage() {
  const [resellers, setResellers] = useState<Reseller[]>([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<ResellerStatus | "all">("all");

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
      setError(err instanceof Error ? err.message : "تعذر تحميل نقاط البيع.");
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
    setForm((previous) => ({ ...previous, [field]: value }));
  }

  function updateOpeningBalanceType(value: OpeningBalanceType) {
    setForm((previous) => ({
      ...previous,
      opening_balance_type: value,
      opening_balance_amount: value === "none" ? 0 : previous.opening_balance_amount,
    }));
  }

  function updateOpeningBalanceAmount(value: string) {
    setForm((previous) => ({
      ...previous,
      opening_balance_amount: value === "" ? 0 : Number(value),
    }));
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!form.name.trim()) {
      setError("يرجى إدخال اسم نقطة البيع.");
      return;
    }

    if (editingId === null && form.opening_balance_type !== "none") {
      const amount = form.opening_balance_amount ?? 0;
      if (!Number.isSafeInteger(amount) || amount <= 0) {
        setError("يرجى إدخال مبلغ صحيح موجب للرصيد الافتتاحي.");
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
      setError(err instanceof Error ? err.message : "حدث خطأ أثناء حفظ البيانات.");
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
      await resellerService.setStatus(reseller.id, nextStatus);
      setSuccess("تم تحديث حالة نقطة البيع بنجاح.");
      await loadResellers();
    } catch (err) {
      setError(err instanceof Error ? err.message : "تعذر تحديث حالة نقطة البيع.");
    }
  }

  const activeCount = resellers.filter((item) => item.status === "active").length;
  const inactiveCount = resellers.filter((item) => item.status === "inactive").length;

  const inputClass =
    "w-full rounded-xl border border-[#E2E8F0] bg-white px-4 py-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-100";

  const labelClass = "mb-2 block text-sm font-semibold text-slate-700";

  return (
    <main dir="rtl" className="min-h-screen bg-[#F3F6FB] px-4 pb-10 pt-5 text-[#17243B] sm:px-6 sm:pt-6">
      <div className="mx-auto max-w-6xl space-y-5">

        {/* Page Header */}
        <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-2">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#E8F0FF] text-[#2864D8]">
                <StoreIcon name="store" />
              </span>
              <div>
                <h1 className="text-xl font-extrabold text-[#17243B] sm:text-2xl">
                  نقاط البيع
                </h1>
                <p className="mt-1 text-xs text-slate-500 sm:text-sm">
                  إدارة نقاط البيع ومتابعة نشاطها وأرصدتها
                </p>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={openAddForm}
            className="flex min-h-12 items-center justify-center gap-2 rounded-xl bg-[#2864D8] px-5 py-3 text-sm font-bold text-white shadow-md shadow-blue-600/15 transition hover:bg-blue-700 active:scale-[0.98]"
          >
            <span className="text-xl leading-none">+</span>
            إضافة نقطة بيع
          </button>
        </header>

        {/* Alerts */}
        {success && (
          <div role="status" className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm font-medium text-emerald-700">
            <StoreIcon name="check" />
            {success}
          </div>
        )}

        {error && (
          <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">
            {error}
          </div>
        )}

        {/* Statistics */}
        <section className="grid grid-cols-3 gap-2.5 sm:gap-4">
          <StatCard title="الإجمالي" value={resellers.length} type="total" />
          <StatCard title="النشطة" value={activeCount} type="active" />
          <StatCard title="الموقوفة" value={inactiveCount} type="inactive" />
        </section>

        {/* Search and Filter */}
        <section className="rounded-2xl border border-[#E5EAF2] bg-white p-3.5 shadow-[0_3px_12px_rgba(31,52,86,0.04)] sm:p-4">
          <div className="flex flex-col gap-3 sm:flex-row">
            <div className="relative min-w-0 flex-1">
              <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400">
                <StoreIcon name="search" />
              </span>
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="ابحث باسم نقطة البيع أو رقم الهاتف..."
                className={`${inputClass} pr-11`}
              />
            </div>

            <select
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value as ResellerStatus | "all")}
              className={`${inputClass} sm:w-44`}
              aria-label="تصفية حسب الحالة"
            >
              <option value="all">جميع الحالات</option>
              <option value="active">النشطة فقط</option>
              <option value="inactive">الموقوفة فقط</option>
            </select>
          </div>
        </section>

        {/* Resellers List */}
        <section className="overflow-hidden rounded-2xl border border-[#E5EAF2] bg-white shadow-[0_3px_12px_rgba(31,52,86,0.04)]">
          <div className="flex items-center justify-between border-b border-slate-100 px-4 py-4 sm:px-5">
            <div>
              <h2 className="font-bold text-slate-800">قائمة نقاط البيع</h2>
              <p className="mt-1 text-xs text-slate-400">
                {resellers.length} نقطة بيع
              </p>
            </div>
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#EDF3FF] text-[#2864D8]">
              <StoreIcon name="store" />
            </span>
          </div>

          {loading ? (
            <div className="space-y-3 p-4">
              {[1, 2, 3].map((item) => (
                <div key={item} className="animate-pulse rounded-xl border border-slate-100 p-4">
                  <div className="h-4 w-1/3 rounded bg-slate-100" />
                  <div className="mt-3 h-3 w-2/3 rounded bg-slate-100" />
                  <div className="mt-4 h-8 w-full rounded bg-slate-100" />
                </div>
              ))}
            </div>
          ) : resellers.length === 0 ? (
            <div className="px-5 py-14 text-center">
              <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
                <StoreIcon name="store" />
              </span>
              <p className="mt-4 font-bold text-slate-700">
                لا توجد نقاط بيع لعرضها
              </p>
              <p className="mt-2 text-sm text-slate-400">
                أضف نقطة بيع جديدة أو غيّر خيارات البحث.
              </p>
              {!search && statusFilter === "all" && (
                <button
                  type="button"
                  onClick={openAddForm}
                  className="mt-5 rounded-xl bg-[#2864D8] px-5 py-2.5 text-sm font-bold text-white"
                >
                  إضافة أول نقطة بيع
                </button>
              )}
            </div>
          ) : (
            <>
              {/* Mobile Cards */}
              <div className="space-y-3 p-3 sm:hidden">
                {resellers.map((reseller) => (
                  <article
                    key={reseller.id}
                    className="rounded-xl border border-[#E8EDF5] bg-white p-4 transition hover:border-blue-200"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex min-w-0 items-center gap-3">
                        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#EDF3FF] text-[#2864D8]">
                          <StoreIcon name="store" />
                        </span>
                        <div className="min-w-0">
                          <h3 className="truncate font-bold text-slate-800">
                            {reseller.name}
                          </h3>
                          {reseller.contact_person && (
                            <p className="mt-1 truncate text-xs text-slate-500">
                              المسؤول: {reseller.contact_person}
                            </p>
                          )}
                        </div>
                      </div>

                      <span className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-bold ${
                        reseller.status === "active"
                          ? "bg-emerald-50 text-emerald-700"
                          : "bg-rose-50 text-rose-700"
                      }`}>
                        {reseller.status === "active" ? "نشطة" : "موقوفة"}
                      </span>
                    </div>

                    {(reseller.phone || reseller.address) && (
                      <div className="mt-4 space-y-2 border-t border-slate-100 pt-3">
                        {reseller.phone && (
                          <div className="flex items-center gap-2 text-xs text-slate-500">
                            <span className="text-slate-400"><StoreIcon name="phone" /></span>
                            <span dir="ltr">{reseller.phone}</span>
                          </div>
                        )}
                        {reseller.address && (
                          <div className="flex items-center gap-2 text-xs text-slate-500">
                            <span className="text-slate-400"><StoreIcon name="map" /></span>
                            <span>{reseller.address}</span>
                          </div>
                        )}
                      </div>
                    )}

                    <div className="mt-4 flex gap-2 border-t border-slate-100 pt-3">
                      <button
                        type="button"
                        onClick={() => openEditForm(reseller)}
                        className="flex flex-1 items-center justify-center gap-2 rounded-lg bg-blue-50 px-3 py-2.5 text-xs font-bold text-blue-700 transition hover:bg-blue-100"
                      >
                        <StoreIcon name="edit" />
                        تعديل البيانات
                      </button>
                      <button
                        type="button"
                        onClick={() => void toggleStatus(reseller)}
                        className={`flex flex-1 items-center justify-center gap-2 rounded-lg px-3 py-2.5 text-xs font-bold transition ${
                          reseller.status === "active"
                            ? "bg-rose-50 text-rose-700 hover:bg-rose-100"
                            : "bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                        }`}
                      >
                        {reseller.status === "active" ? "إيقاف النقطة" : "تفعيل النقطة"}
                      </button>
                    </div>
                  </article>
                ))}
              </div>

              {/* Desktop Table */}
              <div className="hidden overflow-x-auto sm:block">
                <table className="w-full text-right text-sm">
                  <thead className="bg-[#F8FAFD] text-slate-500">
                    <tr>
                      <th className="px-5 py-4 font-semibold">نقطة البيع</th>
                      <th className="px-5 py-4 font-semibold">المسؤول</th>
                      <th className="px-5 py-4 font-semibold">الهاتف</th>
                      <th className="px-5 py-4 font-semibold">الحالة</th>
                      <th className="px-5 py-4 font-semibold">الإجراءات</th>
                    </tr>
                  </thead>
                  <tbody>
                    {resellers.map((reseller) => (
                      <tr key={reseller.id} className="border-t border-slate-100 transition hover:bg-slate-50/70">
                        <td className="px-5 py-4 font-bold text-slate-800">
                          {reseller.name}
                          {reseller.address && (
                            <p className="mt-1 text-xs font-normal text-slate-400">
                              {reseller.address}
                            </p>
                          )}
                        </td>
                        <td className="px-5 py-4 text-slate-600">
                          {reseller.contact_person || "—"}
                        </td>
                        <td className="px-5 py-4 text-slate-600" dir="ltr">
                          {reseller.phone || "—"}
                        </td>
                        <td className="px-5 py-4">
                          <span className={`rounded-full px-3 py-1 text-xs font-bold ${
                            reseller.status === "active"
                              ? "bg-emerald-50 text-emerald-700"
                              : "bg-rose-50 text-rose-700"
                          }`}>
                            {reseller.status === "active" ? "نشطة" : "موقوفة"}
                          </span>
                        </td>
                        <td className="px-5 py-4">
                          <div className="flex items-center gap-4">
                            <button
                              type="button"
                              onClick={() => openEditForm(reseller)}
                              className="font-bold text-blue-600 hover:text-blue-800"
                            >
                              تعديل
                            </button>
                            <button
                              type="button"
                              onClick={() => void toggleStatus(reseller)}
                              className={`font-bold ${
                                reseller.status === "active"
                                  ? "text-rose-600 hover:text-rose-800"
                                  : "text-emerald-600 hover:text-emerald-800"
                              }`}
                            >
                              {reseller.status === "active" ? "إيقاف" : "تفعيل"}
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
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
                    {editingId !== null ? "تعديل بيانات نقطة البيع" : "إضافة نقطة بيع جديدة"}
                  </h2>
                  <p className="mt-1 text-xs text-slate-400">
                    أدخل البيانات المطلوبة أدناه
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
                  <label className={labelClass}>اسم نقطة البيع *</label>
                  <input
                    required
                    value={form.name ?? ""}
                    onChange={(event) => updateField("name", event.target.value)}
                    placeholder="اسم نقطة البيع التجاري"
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className={labelClass}>اسم الشخص المسؤول</label>
                   <input
                    value={form.contact_person ?? ""}
                    onChange={(event) => updateField("contact_person", event.target.value)}
                    placeholder="اسم المسؤول"
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className={labelClass}>رقم الهاتف</label>
                  <input
                    type="tel"
                    value={form.phone ?? ""}
                    onChange={(event) => updateField("phone", event.target.value)}
                    placeholder="رقم الهاتف"
                    dir="ltr"
                    className={`${inputClass} text-right`}
                  />
                </div>

                <div>
                  <label className={labelClass}>العنوان أو المنطقة</label>
                  <input
                    value={form.address ?? ""}
                    onChange={(event) => updateField("address", event.target.value)}
                    placeholder="المنطقة أو العنوان"
                    className={inputClass}
                  />
                </div>

                {editingId === null && (
                  <div className="space-y-4 rounded-2xl border border-blue-100 bg-[#F5F8FF] p-4">
                    <div>
                      <h3 className="font-bold text-slate-800">الرصيد الافتتاحي</h3>
                      <p className="mt-1 text-xs leading-5 text-slate-500">
                        أدخل الرصيد السابق لنقطة البيع عند بدء استخدام النظام.
                      </p>
                    </div>

                    <div>
                      <label className={labelClass}>نوع الرصيد</label>
                      <select
                        value={form.opening_balance_type ?? "none"}
                        onChange={(event) => updateOpeningBalanceType(event.target.value as OpeningBalanceType)}
                        className={inputClass}
                      >
                        <option value="none">بدون رصيد</option><option value="debit">مدين - نقطة البيع عليه مبلغ</option>
                        <option value="credit">دائن - للنقطة مبلغ لدينا</option>
                      </select>
                    </div>

                    {form.opening_balance_type !== "none" && (
                      <div>
                        <label className={labelClass}>مبلغ الرصيد الافتتاحي (ريال يمني) *</label>
                        <input
                          type="number"
                          min="1"
                          step="1"
                          required
                          value={form.opening_balance_amount ? form.opening_balance_amount : ""}
                          onChange={(event) => updateOpeningBalanceAmount(event.target.value)}
                          placeholder="أدخل المبلغ"
                          className={inputClass}
                        />
                        <p className="mt-2 text-xs leading-5 text-slate-500">
                          {form.opening_balance_type === "debit"
                            ? "سيُضاف المبلغ إلى مديونية نقطة البيع."
                            : "سيُسجل المبلغ كرصيد دائن لنقطة البيع."}
                        </p>
                      </div>
                    )}
                  </div>
                )}

                <div>
                  <label className={labelClass}>ملاحظات</label>
                  <textarea
                    rows={3}
                    value={form.notes ?? ""}
                    onChange={(event) => updateField("notes", event.target.value)}
                    placeholder="ملاحظات إضافية..."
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
