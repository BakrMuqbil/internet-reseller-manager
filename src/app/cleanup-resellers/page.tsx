
"use client";

import { useEffect, useState } from "react";
import { getDatabase, saveDatabase } from "@/lib/database";

interface ResellerRow {
  id: number;
  name: string;
}

export default function CleanupResellersPage() {
  const [rows, setRows] = useState<ResellerRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [done, setDone] = useState(false);

  async function load() {
    try {
      const db = await getDatabase();
      const result = await db.query(
        "SELECT id, name FROM resellers ORDER BY id DESC;"
      );

      setRows((result.values ?? []) as ResellerRow[]);
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "تعذر قراءة البيانات."
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, []);

  async function cleanup() {
    if (rows.length <= 1) {
      setMessage("لا توجد سجلات قديمة تحتاج إلى الحذف.");
      return;
    }

    const newest = rows[0];

    const confirmed = window.confirm(
      `سيتم الاحتفاظ بنقطة البيع "${newest.name}" رقم ${newest.id} وحذف ${rows.length - 1} نقاط بيع أقدم. هل توافق؟`
    );

    if (!confirmed) return;

    try {
      setLoading(true);
      const db = await getDatabase();

      await db.run(
        `DELETE FROM resellers
         WHERE id <> (
           SELECT MAX(id) FROM resellers
         );`
      );

      await saveDatabase();

      setDone(true);
      setMessage("تم حذف نقاط البيع القديمة بنجاح.");
      await load();
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : "تعذر حذف السجلات."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main dir="rtl" className="min-h-screen bg-slate-50 p-6">
      <div className="mx-auto max-w-xl rounded-2xl bg-white p-6 shadow">
        <h1 className="mb-4 text-xl font-bold">
          تنظيف نقاط البيع التجريبية
        </h1>

        <p className="mb-4 text-sm text-slate-600">
          سيتم الاحتفاظ بأحدث نقطة بيع حسب رقم السجل وحذف نقاط البيع الأقدم.
        </p>

        {loading ? (
          <p>جارٍ تحميل البيانات...</p>
        ) : (
          <>
            <div className="mb-5 space-y-2">
              {rows.map((row, index) => (
                <div
                  key={row.id}
                  className="rounded-lg border p-3"
                >
                  <p className="font-semibold">{row.name}</p>
                  <p className="text-sm text-slate-500">
                    رقم السجل: {row.id}
                    {index === 0 ? " — سيبقى" : " — سيُحذف"}
                  </p>
                </div>
              ))}
            </div>

            {!done && rows.length > 1 && (
              <button
                onClick={() => void cleanup()}
                className="w-full rounded-xl bg-red-600 p-3 font-semibold text-white"
              >
                حذف نقاط البيع القديمة
              </button>
            )}
          </>
        )}

        {message && (
          <p className="mt-4 rounded-lg bg-slate-100 p-3 text-sm">
            {message}
          </p>
        )}
      </div>
    </main>
  );
}
