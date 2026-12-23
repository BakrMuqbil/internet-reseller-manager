
import { getDatabase, saveDatabase } from "@/lib/database";

import type {
  CardCategory,
  CategoryInput,
  CategoryListOptions,
  CategoryStatus,
} from "./category.types";

export class CategoryRepository {
  async create(input: CategoryInput): Promise<CardCategory> {
    const db = await getDatabase();
    const now = new Date().toISOString();

    await db.run(
      `INSERT INTO card_categories (
        name,
        face_value,
        wholesale_price,
        retail_price,
        description,
        status,
        created_at,
        updated_at
      ) VALUES (?, ?, ?, ?, ?, 'active', ?, ?);`,
      [
        input.name,
        input.face_value ?? null,
        input.wholesale_price,
        input.retail_price ?? null,
        input.description ?? null,
        now,
        now,
      ],
    );

    const result = await db.query(
      `SELECT *
       FROM card_categories
       WHERE name = ? AND created_at = ?
       ORDER BY id DESC
       LIMIT 1;`,
      [input.name, now],
    );

    const category = result.values?.[0] as CardCategory | undefined;

    if (!category) {
      throw new Error("تعذرت قراءة الفئة بعد إضافتها.");
    }

    await saveDatabase();

    return category;
  }

  async getById(id: number): Promise<CardCategory | null> {
    const db = await getDatabase();

    const result = await db.query(
      "SELECT * FROM card_categories WHERE id = ? LIMIT 1;",
      [id],
    );

    const category = result.values?.[0];

    return category ? (category as CardCategory) : null;
  }

  async list(
    options: CategoryListOptions = {},
  ): Promise<CardCategory[]> {
    const db = await getDatabase();

    const conditions: string[] = [];
    const values: (string | number)[] = [];

    const search = options.search?.trim();

    if (search) {
      conditions.push("(name LIKE ? OR description LIKE ?)");
      const searchValue = `%${search}%`;
      values.push(searchValue, searchValue);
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
       FROM card_categories
       ${whereClause}
       ORDER BY id DESC
       LIMIT ? OFFSET ?;`,
      values,
    );

    return (result.values ?? []) as CardCategory[];
  }

  async update(
    id: number,
    input: CategoryInput,
  ): Promise<CardCategory> {
    const db = await getDatabase();

    await db.run(
      `UPDATE card_categories
       SET
         name = ?,
         face_value = ?,
         wholesale_price = ?,
         retail_price = ?,
         description = ?,
         updated_at = ?
       WHERE id = ?;`,
      [
        input.name,
        input.face_value ?? null,
        input.wholesale_price,
        input.retail_price ?? null,
        input.description ?? null,
        new Date().toISOString(),
        id,
      ],
    );

    await saveDatabase();

    const category = await this.getById(id);

    if (!category) {
      throw new Error("الفئة غير موجودة.");
    }

    return category;
  }

  async setStatus(
    id: number,
    status: CategoryStatus,
  ): Promise<CardCategory> {
    const db = await getDatabase();

    await db.run(
      `UPDATE card_categories
       SET status = ?, updated_at = ?
       WHERE id = ?;`,
      [status, new Date().toISOString(), id],
    );

    await saveDatabase();

    const category = await this.getById(id);

    if (!category) {
      throw new Error("الفئة غير موجودة.");
    }

    return category;
  }
}

export const categoryRepository = new CategoryRepository();
