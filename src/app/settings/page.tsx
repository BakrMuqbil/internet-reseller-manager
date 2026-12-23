
"use client";

import { useEffect, useState, type FormEvent } from "react";
import { settingsService } from "@/lib/services/settings.service";
import type { AppSettings } from "@/lib/repositories/settings.types";

export default function SettingsPage() {
  const [settings, setSettings] = useState<AppSettings>({
    shop_name: "",
    currency: "",
    invoice_footer: "",
  });

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    let active = true;

    settingsService
      .getSettings()
      .then((data) => {
        if (active) setSettings(data);
      })
      .catch(() => {
        if (active) setError("تعذر تحميل الإعدادات.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  function updateField(
    field: keyof AppSettings,
    value: string
  ) {
    setSettings((current) => ({
      ...current,
      [field]: value,
    }));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setSaving(true);
    setError("");
    setSuccess("");

    try {
      const updated = await settingsService.updateSettings(settings);
      setSettings(updated);
      setSuccess("تم حفظ الإعدادات بنجاح.");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "تعذر حفظ الإعدادات."
      );
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <main dir="rtl" className="mx-auto max-w-3xl p-5">
        <p className="text-gray-500">جارٍ تحميل الإعدادات...</p>
      </main>
    );
  }

  return (
    <main
      dir="rtl"
      className="mx-auto max-w-3xl space-y-6 p-4 sm:p-6"
    >
      <header>
        <h1 className="text-2xl font-bold">الإعدادات</h1>
        <p className="mt-2 text-sm text-gray-500">
          إدارة بيانات النشاط والإعدادات العامة.
        </p>
      </header>

      <form
        onSubmit={handleSubmit}
        className="space-y-5 rounded-xl border border-gray-200 bg-white p-5 shadow-sm"
      >
        <div>
          <label
            htmlFor="shop_name"
            className="mb-2 block text-sm font-medium"
          >
            اسم النشاط
          </label>
          <input
            id="shop_name"
            type="text"
            value={settings.shop_name}
            onChange={(event) =>
              updateField("shop_name", event.target.value)
            }
            required
            className="w-full rounded-lg border border-gray-300 p-3 text-sm outline-none focus:border-blue-500"
            placeholder="اسم نقطة بيع كروت الإنترنت"
          />
        </div>

        <div>
          <label
            htmlFor="currency"
            className="mb-2 block text-sm font-medium"
          >
            العملة
          </label>
          <input
            id="currency"
            type="text"
            value={settings.currency}
            onChange={(event) =>
              updateField("currency", event.target.value)
            }
            required
            className="w-full rounded-lg border border-gray-300 p-3 text-sm outline-none focus:border-blue-500"
            placeholder="ر.ي"
          />
        </div>

        <div>
          <label
            htmlFor="invoice_footer"
            className="mb-2 block text-sm font-medium"
          >
            ملاحظة أسفل الفاتورة
          </label>
          <textarea
            id="invoice_footer"
            value={settings.invoice_footer}
            onChange={(event) =>
              updateField("invoice_footer", event.target.value)
            }
            maxLength={500}
            rows={4}
            className="w-full resize-y rounded-lg border border-gray-300 p-3 text-sm outline-none focus:border-blue-500"
            placeholder="شكراً لثقتكم بنا"
          />
          <p className="mt-1 text-xs text-gray-400">
            الحد الأقصى 500 حرف.
          </p>
        </div>

        {error && (
          <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
            {error}
          </p>
        )}

        {success && (
          <p className="rounded-lg bg-green-50 p-3 text-sm text-green-700">
            {success}
          </p>
        )}

        <button
          type="submit"
          disabled={saving}
          className="w-full rounded-lg bg-blue-600 px-5 py-3 font-medium text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {saving ? "جارٍ الحفظ..." : "حفظ الإعدادات"}
        </button>
      </form>
    </main>
  );
}
