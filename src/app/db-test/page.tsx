"use client";

import { useState } from "react";
import { getDatabase, saveDatabase } from "@/lib/database";

const COMMIT_KEY = "__transaction_commit_test__";
const ROLLBACK_KEY = "__transaction_rollback_test__";

export default function DatabaseTestPage() {
  const [message, setMessage] = useState(
    "جاهز لاختبار معاملات SQLite."
  );
  const [loading, setLoading] = useState(false);

  async function isTransactionActive(
    db: Awaited<ReturnType<typeof getDatabase>>
  ): Promise<boolean> {
    const result = await db.isTransactionActive();
    return result.result === true;
  }

  async function runTests() {
    setLoading(true);
    setMessage("جارٍ تنفيذ اختبارات المعاملات...");

    const db = await getDatabase();

    try {
      // التأكد من عدم وجود معاملة سابقة معلقة.
      if (await isTransactionActive(db)) {
        await db.rollbackTransaction();
      }

      // تنظيف بيانات الاختبارات السابقة.
      await db.run(
        "DELETE FROM settings WHERE key IN (?, ?);",
        [COMMIT_KEY, ROLLBACK_KEY]
      );

      await saveDatabase();

      // =====================================
      // TEST 1: COMMIT
      // =====================================

      let commitStarted = false;

      try {
        await db.beginTransaction();

        commitStarted = await isTransactionActive(db);

        if (!commitStarted) {
          throw new Error(
            "BEGIN لم يبدأ المعاملة بنجاح."
          );
        }

        const commitValue = new Date().toISOString();

        await db.run(
          `INSERT OR REPLACE INTO settings
           (key, value, updated_at)
           VALUES (?, ?, ?);`,
          [COMMIT_KEY, commitValue, commitValue],
          false
        );

        if (!(await isTransactionActive(db))) {
          throw new Error(
            "المعاملة انتهت قبل تنفيذ COMMIT."
          );
        }

        await db.commitTransaction();
        commitStarted = false;

        if (await isTransactionActive(db)) {
          throw new Error(
            "المعاملة ما زالت نشطة بعد COMMIT."
          );
        }

        await saveDatabase();

        const commitResult = await db.query(
          "SELECT value FROM settings WHERE key = ?;",
          [COMMIT_KEY]
        );

        if (!commitResult.values?.length) {
          throw new Error(
            "البيانات غير موجودة بعد COMMIT."
          );
        }
      } catch (error) {
        if (
          commitStarted &&
          (await isTransactionActive(db))
        ) {
          await db.rollbackTransaction();
          await saveDatabase();
        }

        throw error;
      }

      // =====================================
      // TEST 2: ROLLBACK
      // =====================================

      let rollbackStarted = false;

      try {
        await db.beginTransaction();

        rollbackStarted = await isTransactionActive(db);

        if (!rollbackStarted) {
          throw new Error(
            "BEGIN لم يبدأ معاملة ROLLBACK."
          );
        }

        const rollbackValue = new Date().toISOString();

        await db.run(
          `INSERT INTO settings
           (key, value, updated_at)
           VALUES (?, ?, ?);`,
          [ROLLBACK_KEY, rollbackValue, rollbackValue],
          false
        );

        if (!(await isTransactionActive(db))) {
          throw new Error(
            "المعاملة انتهت قبل تنفيذ ROLLBACK."
          );
        }

        await db.rollbackTransaction();
        rollbackStarted = false;

        if (await isTransactionActive(db)) {
          throw new Error(
            "المعاملة ما زالت نشطة بعد ROLLBACK."
          );
        }

        await saveDatabase();

        const rollbackResult = await db.query(
          "SELECT value FROM settings WHERE key = ?;",
          [ROLLBACK_KEY]
        );

        if (rollbackResult.values?.length) {
          throw new Error(
            "فشل ROLLBACK: البيانات ما زالت موجودة."
          );
        }
      } catch (error) {
        if (
          rollbackStarted &&
          (await isTransactionActive(db))
        ) {
          await db.rollbackTransaction();
          await saveDatabase();
        }

        throw error;
      }

      // =====================================
      // FINAL RESULT
      // =====================================

      setMessage(
        "اكتملت اختبارات SQLite Transactions بنجاح.\n\n" +
          "✓ COMMIT\n" +
          "- بدأت المعاملة بنجاح.\n" +
          "- تم إدخال البيانات داخل المعاملة.\n" +
          "- تم اعتماد المعاملة.\n" +
          "- تم التحقق من وجود البيانات بعد الاعتماد.\n\n" +
          "✓ ROLLBACK\n" +
          "- بدأت المعاملة بنجاح.\n" +
          "- تم إدخال البيانات داخل المعاملة.\n" +
          "- تم التراجع عن المعاملة.\n" +
          "- تم التحقق من عدم وجود البيانات.\n\n" +
          "✓ انتهت المعاملتان دون وجود معاملة نشطة."
      );
    } catch (error) {
      console.error(
        "SQLite transaction test failed:",
        error
      );

      setMessage(
        `فشل اختبار المعاملات:\n\n${
          error instanceof Error
            ? error.message
            : String(error)
        }`
      );
    } finally {
      setLoading(false);
    }
  }

  async function cleanTests() {
    setLoading(true);
    setMessage("جارٍ تنظيف بيانات الاختبار...");

    try {
      const db = await getDatabase();

      if (await isTransactionActive(db)) {
        await db.rollbackTransaction();
      }

      await db.run(
        "DELETE FROM settings WHERE key IN (?, ?);",
        [COMMIT_KEY, ROLLBACK_KEY]
      );

      await saveDatabase();

      setMessage(
        "تم تنظيف بيانات اختبارات المعاملات بنجاح."
      );
    } catch (error) {
      setMessage(
        `فشل التنظيف:\n${
          error instanceof Error
            ? error.message
            : String(error)
        }`
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main
      dir="rtl"
      className="mx-auto min-h-screen w-full max-w-xl space-y-6 p-6"
    >
      <h1 className="text-2xl font-bold">
        اختبار SQLite Transactions
      </h1>

      <p className="text-sm text-gray-500">
        اختبار اعتماد العمليات والتراجع عنها والتحقق
        من حالة المعاملة.
      </p>

      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          disabled={loading}
          onClick={() => void runTests()}
          className="rounded-lg bg-green-700 px-4 py-3 text-white disabled:opacity-50"
        >
          تشغيل اختبارات المعاملات
        </button>

        <button
          type="button"
          disabled={loading}
          onClick={() => void cleanTests()}
          className="rounded-lg bg-gray-700 px-4 py-3 text-white disabled:opacity-50"
        >
          تنظيف الاختبارات
        </button>
      </div>

      <pre className="min-h-40 whitespace-pre-wrap break-words rounded-lg border p-4 text-sm leading-7">
        {loading
          ? "جارٍ تنفيذ الاختبارات..."
          : message}
      </pre>
    </main>
  );
}