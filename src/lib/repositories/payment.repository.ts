
import { getDatabase, saveDatabase } from "@/lib/database";

import type {
  Payment,
  PaymentInput,
} from "./payment.types";

export class PaymentRepository {
  async list(): Promise<Payment[]> {
    const db = await getDatabase();

    const result = await db.query(
      `SELECT
         p.*,
         r.name AS reseller_name
       FROM payments p
       INNER JOIN resellers r ON r.id = p.reseller_id
       ORDER BY p.id DESC
       LIMIT 500;`,
    );

    return (result.values ?? []) as Payment[];
  }

  async getById(id: number): Promise<Payment | null> {
    const db = await getDatabase();

    const result = await db.query(
      `SELECT
         p.*,
         r.name AS reseller_name
       FROM payments p
       INNER JOIN resellers r ON r.id = p.reseller_id
       WHERE p.id = ?
       LIMIT 1;`,
      [id],
    );

    return (result.values?.[0] as Payment | undefined) ?? null;
  }

  async createAndPost(input: PaymentInput): Promise<Payment> {
    const db = await getDatabase();

    const now = new Date().toISOString();

    const documentNumber =
      `PY-${now.replace(/[-:.TZ]/g, "").slice(0, 14)}`;

    let transactionStarted = false;

    try {
      await db.beginTransaction();
      transactionStarted = true;

      const resellerResult = await db.query(
        `SELECT id, name, status
         FROM resellers
         WHERE id = ?
         LIMIT 1;`,
        [input.reseller_id],
      );

      const reseller = resellerResult.values?.[0];

      if (!reseller) {
        throw new Error("نقطة البيع غير موجود.");
      }

      if (reseller.status !== "active") {
        throw new Error("لا يمكن تسجيل تحصيل لنقطة بيع موقوف.");
      }

      if (
        !Number.isSafeInteger(input.amount) ||
        input.amount <= 0
      ) {
        throw new Error("مبلغ التحصيل يجب أن يكون عدداً صحيحاً أكبر من صفر.");
      }

      if (!input.payment_date) {
        throw new Error("تاريخ التحصيل مطلوب.");
      }

      await db.run(
        `INSERT INTO payments (
          document_number,
          reseller_id,
          amount,
          payment_date,
          payment_method,
          notes,
          status,
          created_at,
          updated_at,
          posted_at
        ) VALUES (?, ?, ?, ?, ?, ?, 'posted', ?, ?, ?);`,
        [
          documentNumber,
          input.reseller_id,
          input.amount,
          input.payment_date,
          input.payment_method ?? null,
          input.notes ?? null,
          now,
          now,
          now,
        ],
        false,
      );

      const paymentResult = await db.query(
        `SELECT id
         FROM payments
         WHERE document_number = ?
         LIMIT 1;`,
        [documentNumber],
      );

      const paymentId = Number(
        paymentResult.values?.[0]?.id,
      );

      if (!Number.isInteger(paymentId) || paymentId <= 0) {
        throw new Error("تعذر تحديد رقم سند التحصيل.");
      }

      await db.run(
        `INSERT INTO account_transactions (
          reseller_id,
          transaction_date,
          transaction_type,
          reference_type,
          reference_id,
          description,
          debit,
          credit,
          created_at
        ) VALUES (?, ?, 'payment', 'payment', ?, ?, 0, ?, ?);`,
        [
          input.reseller_id,
          input.payment_date,
          paymentId,
          `سند تحصيل رقم ${documentNumber}`,
          input.amount,
          now,
        ],
        false,
      );

      await db.run(
        `INSERT INTO audit_logs (
          action,
          entity_type,
          entity_id,
          details,
          created_at
        ) VALUES (?, ?, ?, ?, ?);`,
        [
          "create_and_post",
          "payment",
          paymentId,
          JSON.stringify({
            document_number: documentNumber,
            reseller_id: input.reseller_id,
            amount: input.amount,
            payment_method: input.payment_method ?? null,
          }),
          now,
        ],
        false,
      );

      await db.commitTransaction();
      transactionStarted = false;

      await saveDatabase();

      const payment = await this.getById(paymentId);

      if (!payment) {
        throw new Error("تم حفظ التحصيل ولكن تعذرت قراءته.");
      }

      return payment;
    } catch (error) {
      if (transactionStarted) {
        try {
          await db.rollbackTransaction();
        } catch {
          // Preserve the original error.
        }
      }

      throw error;
    }
  }
}

export const paymentRepository = new PaymentRepository();
