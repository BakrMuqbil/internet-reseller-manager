import { getDatabase, saveDatabase } from "@/lib/database";

import type {
  Reseller,
  ResellerInput,
  ResellerListOptions,
  ResellerStatus,
} from "./reseller.types";

export class ResellerRepository {
  async create(input: ResellerInput): Promise<Reseller> {
    const db = await getDatabase();
    const now = new Date().toISOString();

    const balanceType = input.opening_balance_type ?? "none";
    const balanceAmount = input.opening_balance_amount ?? 0;

    let transactionStarted = false;
    let resellerId = 0;

    try {
      await db.beginTransaction();
      transactionStarted = true;

      await db.run(
        `INSERT INTO resellers (
          name,
          contact_person,
          phone,
          address,
          notes,
          created_at,
          updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?);`,
        [
          input.name,
          input.contact_person ?? null,
          input.phone ?? null,
          input.address ?? null,
          input.notes ?? null,
          now,
          now,
        ],
        false,
      );

      const idResult = await db.query(
        "SELECT last_insert_rowid() AS id;",
      );

      resellerId = Number(idResult.values?.[0]?.id);

      if (!Number.isInteger(resellerId) || resellerId <= 0) {
        throw new Error("تعذر تحديد رقم نقطة البيع بعد إضافته.");
      }

      if (balanceType !== "none" && balanceAmount > 0) {
        const debit =
          balanceType === "debit" ? balanceAmount : 0;

        const credit =
          balanceType === "credit" ? balanceAmount : 0;

        const description =
          balanceType === "debit"
            ? "رصيد افتتاحي مدين"
            : "رصيد افتتاحي دائن";

        const referenceResult = await db.query(
          `SELECT id
           FROM account_transactions
           WHERE reference_type = 'opening_balance'
             AND reference_id = ?
           LIMIT 1;`,
          [resellerId],
        );

        if (referenceResult.values?.length) {
          throw new Error(
            "يوجد رصيد افتتاحي مسجل لهذا نقطة البيع مسبقاً.",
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
          ) VALUES (?, ?, 'opening_balance', 'opening_balance', ?, ?, ?, ?, ?);`,
          [
            resellerId,
            now.slice(0, 10),
            resellerId,
            description,
            debit,
            credit,
            now,
          ],
          false,
        );
      }

      await db.commitTransaction();
      transactionStarted = false;

      await saveDatabase();

      const result = await db.query(
        `SELECT *
         FROM resellers
         WHERE id = ?
         LIMIT 1;`,
        [resellerId],
      );

      const reseller = result.values?.[0] as
        | Reseller
        | undefined;

      if (!reseller) {
        throw new Error("تمت الإضافة ولكن تعذرت قراءة بيانات نقطة البيع.");
      }

      return reseller;
    } catch (error) {
      if (transactionStarted) {
        try {
          await db.rollbackTransaction();
        } catch {
          // الاحتفاظ بالخطأ الأصلي.
        }
      }

      throw error;
    }
  }

  async getById(id: number): Promise<Reseller | null> {
    const db = await getDatabase();

    const result = await db.query(
      `SELECT *
       FROM resellers
       WHERE id = ?
       LIMIT 1;`,
      [id],
    );

    const reseller = result.values?.[0];

    return reseller ? (reseller as Reseller) : null;
  }

  async list(
    options: ResellerListOptions = {},
  ): Promise<Reseller[]> {
    const db = await getDatabase();

    const conditions: string[] = [];
    const values: (string | number)[] = [];

    const search = options.search?.trim();

    if (search) {
      conditions.push(
        "(name LIKE ? OR contact_person LIKE ? OR phone LIKE ?)",
      );

      const searchValue = `%${search}%`;
      values.push(searchValue, searchValue, searchValue);
    }

    if (options.status && options.status !== "all") {
      conditions.push("status = ?");
      values.push(options.status);
    }

    const whereClause =
      conditions.length > 0
        ? `WHERE ${conditions.join(" AND ")}`
        : "";

    const limit = Math.min(
      500,
      Math.max(1, Math.floor(options.limit ?? 100)),
    );

    const offset = Math.max(
      0,
      Math.floor(options.offset ?? 0),
    );

    values.push(limit, offset);

    const result = await db.query(
      `SELECT *
       FROM resellers
       ${whereClause}
       ORDER BY id DESC
       LIMIT ? OFFSET ?;`,
      values,
    );

    return (result.values ?? []) as Reseller[];
  }

  async update(
    id: number,
    input: ResellerInput,
  ): Promise<Reseller> {
    const db = await getDatabase();

    await db.run(
      `UPDATE resellers
       SET
         name = ?,
         contact_person = ?,
         phone = ?,
         address = ?,
         notes = ?,
         updated_at = ?
       WHERE id = ?;`,
      [
        input.name,
        input.contact_person ?? null,
        input.phone ?? null,
        input.address ?? null,
        input.notes ?? null,
        new Date().toISOString(),
        id,
      ],
    );

    await saveDatabase();

    const reseller = await this.getById(id);

    if (!reseller) {
      throw new Error("نقطة البيع غير موجود.");
    }

    return reseller;
  }

  async setStatus(
    id: number,
    status: ResellerStatus,
  ): Promise<Reseller> {
    const db = await getDatabase();

    await db.run(
      `UPDATE resellers
       SET status = ?, updated_at = ?
       WHERE id = ?;`,
      [status, new Date().toISOString(), id],
    );

    await saveDatabase();

    const reseller = await this.getById(id);

    if (!reseller) {
      throw new Error("نقطة البيع غير موجود.");
    }

    return reseller;
  }
}

export const resellerRepository = new ResellerRepository();