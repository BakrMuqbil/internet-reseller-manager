
"use client";

import { useRef, useState } from "react";
import { Capacitor } from "@capacitor/core";
import {
  Filesystem,
  Directory,
  Encoding,
} from "@capacitor/filesystem";

import { backupService } from "@/lib/backup/backup.service";

const BACKUP_FOLDER =
  "InternetResellerManager/Backups";

export default function BackupPage() {
  const fileInput = useRef<HTMLInputElement>(null);

  const [creating, setCreating] = useState(false);
  const [restoring, setRestoring] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function createBackup() {
    setCreating(true);
    setMessage("");
    setError("");

    try {
      // إنشاء محتوى النسخة من قاعدة البيانات.
      const backup = await backupService.createBackup();

      if (Capacitor.isNativePlatform()) {
        // حفظ النسخة داخل مجلد Documents على Android.
        const path = `${BACKUP_FOLDER}/${backup.fileName}`;

        await Filesystem.writeFile({
          path,
          data: backup.content,
          directory: Directory.Documents,
          encoding: Encoding.UTF8,
          recursive: true,
        });

        // التحقق من وجود الملف بعد الكتابة.
        const savedFile = await Filesystem.stat({
          path,
          directory: Directory.Documents,
        });

        if (!savedFile || savedFile.size <= 0) {
          throw new Error(
            "لم يتم التأكد من حفظ ملف النسخة الاحتياطية."
          );
        }

        setMessage(
          `تم حفظ النسخة الاحتياطية بنجاح.\n\n` +
          `المسار: Documents/${BACKUP_FOLDER}/${backup.fileName}\n\n` +
          `حجم الملف: ${savedFile.size} بايت`
        );
      } else {
        // تنزيل عادي عند استخدام نسخة المتصفح.
        const blob = new Blob(
          [backup.content],
          {
            type: "application/json;charset=utf-8",
          }
        );

        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");

        link.href = url;
        link.download = backup.fileName;

        document.body.appendChild(link);
        link.click();
        link.remove();

        window.setTimeout(() => {
          URL.revokeObjectURL(url);
        }, 1000);

        setMessage(
          "تم تجهيز ملف النسخة الاحتياطية للتنزيل."
        );
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "تعذر حفظ النسخة الاحتياطية."
      );
    } finally {
      setCreating(false);
    }
  }

  async function restoreBackup(
    event: React.ChangeEvent<HTMLInputElement>
  ) {
    const file = event.target.files?.[0];

    if (!file) return;

    setRestoring(true);
    setMessage("");
    setError("");

    try {
      if (!file.name.toLowerCase().endsWith(".json")) {
        throw new Error(
          "يرجى اختيار ملف نسخة احتياطية بصيغة JSON."
        );
      }

      const content = await file.text();

      if (!content.trim()) {
        throw new Error("ملف النسخة الاحتياطية فارغ.");
      }

      const confirmed = window.confirm(
        "تحذير: ستُستبدل بيانات التطبيق الحالية ببيانات النسخة الاحتياطية. هل تريد المتابعة؟"
      );

      if (!confirmed) return;

      const result =
        await backupService.restoreBackup(content);

      setMessage(result.message);

      window.alert(
        "تمت الاستعادة بنجاح. يُفضّل إعادة تحميل التطبيق."
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "تعذرت استعادة النسخة الاحتياطية."
      );
    } finally {
      setRestoring(false);

      if (fileInput.current) {
        fileInput.current.value = "";
      }
    }
  }

  return (
    <main
      dir="rtl"
      className="mx-auto max-w-3xl space-y-6 p-4 sm:p-6"
    >
      <header>
        <h1 className="text-2xl font-bold">
          النسخ الاحتياطي والاستعادة
        </h1>

        <p className="mt-2 text-sm text-gray-500">
          احفظ بيانات نشاطك واستعدها عند الحاجة.
        </p>
      </header>

      <section className="space-y-4 rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
        <div>
          <h2 className="text-lg font-bold">
            إنشاء نسخة احتياطية
          </h2>

          <p className="mt-2 text-sm leading-7 text-gray-500">
            إنشاء ملف JSON يحتوي على بيانات قاعدة
            البيانات بالكامل وحفظه خارج مساحة التطبيق
            الداخلية.
          </p>
        </div>

        <div className="rounded-lg bg-blue-50 p-3 text-sm leading-7 text-blue-800">
          <p className="font-semibold">
            مكان الحفظ على Android:
          </p>
          <p dir="ltr" className="break-all text-left">
            Documents/{BACKUP_FOLDER}/
          </p>
        </div>

        <button
          type="button"
          onClick={createBackup}
          disabled={creating || restoring}
          className="w-full rounded-lg bg-blue-600 px-5 py-3 font-medium text-white hover:bg-blue-700 disabled:opacity-60"
        >
          {creating
            ? "جارٍ إنشاء وحفظ النسخة..."
            : "إنشاء وحفظ نسخة احتياطية"}
        </button>
      </section>

      <section className="space-y-4 rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
        <div>
          <h2 className="text-lg font-bold">
            استعادة نسخة احتياطية
          </h2>

          <p className="mt-2 text-sm leading-7 text-gray-500">
            اختر ملف JSON من الهاتف لاستعادة بيانات
            قاعدة البيانات منه.
          </p>
        </div>

        <input
          ref={fileInput}
          type="file"
          accept=".json,application/json"
          onChange={restoreBackup}
          disabled={creating || restoring}
          className="block w-full text-sm"
        />

        {restoring && (
          <p className="text-sm text-blue-600">
            جارٍ التحقق والاستعادة، يرجى عدم إغلاق التطبيق...
          </p>
        )}
      </section>

      {error && (
        <div className="whitespace-pre-line rounded-lg bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      {message && (
        <div className="whitespace-pre-line rounded-lg bg-green-50 p-4 text-sm leading-7 text-green-700">
          {message}
        </div>
      )}

      <div className="rounded-xl border border-amber-200 bg-amber-50 p-4">
        <h3 className="font-bold text-amber-800">
          تنبيه مهم
        </h3>

        <p className="mt-2 text-sm leading-7 text-amber-800">
          احتفظ بنسخة احتياطية دورية في مكان آمن.
          استعادة نسخة سابقة تستبدل البيانات الحالية،
          لذلك تأكد من اختيار الملف الصحيح.
        </p>
      </div>
    </main>
  );
}
