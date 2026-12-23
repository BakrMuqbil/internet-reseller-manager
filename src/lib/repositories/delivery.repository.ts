
import { getDatabase, saveDatabase } from "@/lib/database";

import type {
  Delivery,
  DeliveryInput,
  
} from "./delivery.types";

export class DeliveryRepository {
  async list(): Promise<Delivery[]> {
    const db = await getDatabase();

    const result = await db.query(
      `SELECT
         d.*,
         r.name AS reseller_name
       FROM deliveries d
       INNER JOIN resellers r ON r.id = d.reseller_id
       ORDER BY d.id DESC
       LIMIT 500;`,
    );

    return (result.values ?? []) as Delivery[];
  }

  async getById(id: number): Promise<Delivery | null> {
    const db = await getDatabase();

    const result = await db.query(
      `SELECT
         d.*,
         r.name AS reseller_name
       FROM deliveries d
       INNER JOIN resellers r ON r.id = d.reseller_id
       WHERE d.id = ?
       LIMIT 1;`,
      [id],
    );

    const delivery = result.values?.[0] as Delivery | undefined;

    if (!delivery) return null;

    const itemsResult = await db.query(
      `SELECT
         di.*,
         c.name AS category_name
       FROM delivery_items di
       INNER JOIN card_categories c ON c.id = di.category_id
       WHERE di.delivery_id = ?
       ORDER BY di.id ASC;`,
      [id],
    );

    delivery.items = (itemsResult.values ?? []) as Delivery["items"];

    return delivery;
  }

  async createAndPost(input: DeliveryInput): Promise<Delivery> {
    const db = await getDatabase();

    const now = new Date().toISOString();
    const documentNumber =
      `DL-${now.replace(/[-:.TZ]/g, "").slice(0, 14)}`;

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
        throw new Error("لا يمكن تسجيل تسليم لنقطة بيع موقوف.");
      }

      let totalAmount = 0;

      const preparedItems: Array<{
        category_id: number;
        quantity: number;
        unit_price: number;
        subtotal: number;
      }> = [];

      for (const item of input.items) {
        const categoryResult = await db.query(
          `SELECT id, name, wholesale_price, status
           FROM card_categories
           WHERE id = ?
           LIMIT 1;`,
          [item.category_id],
        );

        const category = categoryResult.values?.[0];

        if (!category) {
          throw new Error("إحدى فئات الكروت غير موجودة.");
        }

        if (category.status !== "active") {
          throw new Error(
            `فئة "${category.name}" متوقفة ولا يمكن تسليمها.`,
          );
        }

        const unitPrice = Number(category.wholesale_price);
        const subtotal = item.quantity * unitPrice;

        if (
          !Number.isSafeInteger(subtotal) ||
          subtotal <= 0
        ) {
          throw new Error("قيمة أحد بنود التسليم غير صحيحة.");
        }

        totalAmount += subtotal;

        if (!Number.isSafeInteger(totalAmount)) {
          throw new Error("إجمالي التسليم أكبر من الحد المسموح.");
        }

        preparedItems.push({
          category_id: item.category_id,
          quantity: item.quantity,
          unit_price: unitPrice,
          subtotal,
        });
      }

      await db.run(
  `INSERT INTO deliveries (
    document_number,
    reseller_id,
    document_date,
    status,
    total_amount,
    notes,
    created_at,
    updated_at,
    posted_at
  ) VALUES (?, ?, ?, 'posted', ?, ?, ?, ?, ?);`,
  [
    documentNumber,
    input.reseller_id,
    input.document_date,
    totalAmount,
    input.notes ?? null,
    now,
    now,
    now,
  ],
  false,
);

const deliveryResult = await db.query(
  `SELECT id
   FROM deliveries
   WHERE document_number = ?
   LIMIT 1;`,
  [documentNumber],
);

const deliveryId = Number(deliveryResult.values?.[0]?.id);

if (!Number.isInteger(deliveryId) || deliveryId <= 0) {
  throw new Error("تعذر تحديد رقم سند التسليم.");
}

      for (const item of preparedItems) {
        await db.run(
          `INSERT INTO delivery_items (
            delivery_id,
            category_id,
            quantity,
            unit_price,
            subtotal,
            created_at
          ) VALUES (?, ?, ?, ?, ?, ?);`,
          [
            deliveryId,
            item.category_id,
            item.quantity,
            item.unit_price,
            item.subtotal,
            now,
          ],
          false,
        );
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
        ) VALUES (?, ?, 'delivery', 'delivery', ?, ?, ?, 0, ?);`,
        [
          input.reseller_id,
          input.document_date,
          deliveryId,
          `سند تسليم رقم ${documentNumber}`,
          totalAmount,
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
          "delivery",
          deliveryId,
          JSON.stringify({
            document_number: documentNumber,
            reseller_id: input.reseller_id,
            total_amount: totalAmount,
            items_count: preparedItems.length,
          }),
          now,
        ],
        false,
      );

      await db.commitTransaction();
      transactionStarted = false;

      await saveDatabase();

      const delivery = await this.getById(deliveryId);

      if (!delivery) {
        throw new Error("تم حفظ السند ولكن تعذرت قراءته.");
      }

      return delivery;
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

export const deliveryRepository = new DeliveryRepository();
