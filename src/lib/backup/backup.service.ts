
import { getDatabase, saveDatabase } from "@/lib/database";
import type { BackupResult, RestoreResult } from "./backup.types";

const BACKUP_FORMAT = "internet-reseller-manager";
const BACKUP_VERSION = 1;

const TABLES = {
  resellers: [
    "id",
    "name",
    "contact_person",
    "phone",
    "address",
    "notes",
    "status",
    "created_at",
    "updated_at",
  ],
  card_categories: [
    "id",
    "name",
    "face_value",
    "wholesale_price",
    "retail_price",
    "description",
    "status",
    "created_at",
    "updated_at",
  ],
  deliveries: [
    "id",
    "document_number",
    "reseller_id",
    "document_date",
    "status",
    "total_amount",
    "notes",
    "created_at",
    "updated_at",
    "posted_at",
    "reversed_at",
  ],
  delivery_items: [
    "id",
    "delivery_id",
    "category_id",
    "quantity",
    "unit_price",
    "subtotal",
    "created_at",
  ],
  payments: [
    "id",
    "document_number",
    "reseller_id",
    "amount",
    "payment_date",
    "payment_method",
    "notes",
    "status",
    "created_at",
    "updated_at",
    "posted_at",
    "reversed_at",
  ],
  returns: [
    "id",
    "document_number",
    "reseller_id",
    "return_date",
    "status",
    "total_amount",
    "notes",
    "created_at",
    "updated_at",
    "posted_at",
    "reversed_at",
  ],
  return_items: [
    "id",
    "return_id",
    "delivery_item_id",
    "quantity",
    "unit_price",
    "subtotal",
    "created_at",
  ],
  account_transactions: [
    "id",
    "reseller_id",
    "transaction_date",
    "transaction_type",
    "reference_type",
    "reference_id",
    "description",
    "debit",
    "credit",
    "reversal_of",
    "created_at",
  ],
  settings: [
    "key",
    "value",
    "updated_at",
  ],
  audit_logs: [
    "id",
    "action",
    "entity_type",
    "entity_id",
    "details",
    "created_at",
  ],
  schema_migrations: [
    "version",
    "applied_at",
  ],
} as const;

type TableName = keyof typeof TABLES;

type BackupRow = Record<string, unknown>;

type BackupPayload = {
  format: string;
  version: number;
  exportedAt: string;
  tables: Record<TableName, BackupRow[]>;
};

type SQLiteTask = {
  statement: string;
  values?: any[];
};

// حذف الجداول التابعة قبل الجداول الرئيسية.
// لا نحذف schema_migrations لأنها تخص إصدار بنية قاعدة البيانات.
const DELETE_ORDER: TableName[] = [
  "account_transactions",
  "return_items",
  "returns",
  "delivery_items",
  "deliveries",
  "payments",
  "audit_logs",
  "settings",
  "card_categories",
  "resellers",
];

// إدراج الجداول الرئيسية قبل الجداول التابعة.
const INSERT_ORDER: TableName[] = [
  "resellers",
  "card_categories",
  "deliveries",
  "delivery_items",
  "payments",
  "returns",
  "return_items",
  "account_transactions",
  "settings",
  "audit_logs",
];

function getErrorMessage(error: unknown): string {
  if (error instanceof Error) {
    return error.message;
  }

  return String(error);
}

function parseBackup(content: string): BackupPayload {
  let parsed: unknown;

  try {
    parsed = JSON.parse(content);
  } catch {
    throw new Error("ملف النسخة الاحتياطية ليس JSON صالحاً.");
  }

  if (
    !parsed ||
    typeof parsed !== "object" ||
    Array.isArray(parsed)
  ) {
    throw new Error("بنية ملف النسخة الاحتياطية غير صحيحة.");
  }

  const payload = parsed as Record<string, unknown>;

  if (
    payload.format !== BACKUP_FORMAT ||
    payload.version !== BACKUP_VERSION ||
    !payload.tables ||
    typeof payload.tables !== "object" ||
    Array.isArray(payload.tables)
  ) {
    throw new Error(
      "صيغة النسخة الاحتياطية غير مدعومة أو إصدارها غير صحيح."
    );
  }

  const sourceTables = payload.tables as Record<
    string,
    unknown
  >;

  const tables = {} as Record<TableName, BackupRow[]>;

  for (const tableName of Object.keys(TABLES) as TableName[]) {
    const rows = sourceTables[tableName];

    if (!Array.isArray(rows)) {
      throw new Error(
        `بيانات جدول ${tableName} غير موجودة أو غير صالحة.`
      );
    }

    for (const row of rows) {
      if (
        !row ||
        typeof row !== "object" ||
        Array.isArray(row)
      ) {
        throw new Error(
          `يوجد سجل غير صالح في جدول ${tableName}.`
        );
      }
    }

    tables[tableName] = rows as BackupRow[];
  }

  return {
    format: BACKUP_FORMAT,
    version: BACKUP_VERSION,
    exportedAt:
      typeof payload.exportedAt === "string"
        ? payload.exportedAt
        : "",
    tables,
  };
}

async function readAllTables(): Promise<
  Record<TableName, BackupRow[]>
> {
  const db = await getDatabase();

  const result = {} as Record<TableName, BackupRow[]>;

  for (const tableName of Object.keys(TABLES) as TableName[]) {
    const queryResult = await db.query(
      `SELECT * FROM "${tableName}";`
    );

    result[tableName] = (queryResult.values ?? []) as BackupRow[];
  }

  return result;
}

function buildRestoreTasks(
  tables: Record<TableName, BackupRow[]>
): SQLiteTask[] {
  const tasks: SQLiteTask[] = [];

  // أولاً: حذف البيانات القديمة.
  for (const tableName of DELETE_ORDER) {
    tasks.push({
      statement: `DELETE FROM "${tableName}";`,
    });
  }

  // ثانياً: تجهيز إدراج البيانات الجديدة.
  for (const tableName of INSERT_ORDER) {
    const columns = TABLES[tableName];
    const rows = tables[tableName];

    if (rows.length === 0) {
      continue;
    }

    const columnNames = columns
      .map((column) => `"${column}"`)
      .join(", ");

    const placeholders = columns
      .map(() => "?")
      .join(", ");

    const statement =
      `INSERT INTO "${tableName}" ` +
      `(${columnNames}) VALUES (${placeholders});`;

    for (const row of rows) {
      const values = columns.map((column) => {
        if (
          Object.prototype.hasOwnProperty.call(row, column)
        ) {
          return row[column];
        }

        return null;
      });

      tasks.push({
        statement,
        values,
      });
    }
  }

  return tasks;
}

export class BackupService {
  async createBackup(): Promise<BackupResult> {
    const tables = await readAllTables();

    const createdAt = new Date().toISOString();

    const payload: BackupPayload = {
      format: BACKUP_FORMAT,
      version: BACKUP_VERSION,
      exportedAt: createdAt,
      tables,
    };

    return {
      fileName:
        `internet-reseller-backup-${createdAt.replace(
          /[:.]/g,
          "-"
        )}.json`,
      content: JSON.stringify(payload, null, 2),
      createdAt,
    };
  }

  async restoreBackup(
    content: string
  ): Promise<RestoreResult> {
    if (!content.trim()) {
      throw new Error("ملف النسخة الاحتياطية فارغ.");
    }

    // قراءة بنية النسخة وتجهيز الأوامر قبل تعديل قاعدة البيانات.
    const payload = parseBackup(content);
    const tasks = buildRestoreTasks(payload.tables);

    if (tasks.length === 0) {
      throw new Error(
        "لا توجد عمليات صالحة لتنفيذ الاستعادة."
      );
    }

    const db = await getDatabase();

    // تنفيذ كل عمليات الحذف والإدراج داخل معاملة واحدة.
    // المكتبة تتولى إدارة COMMIT وROLLBACK.
    try {
      await db.executeTransaction(tasks, true);
    } catch (error) {
      throw new Error(
        `فشلت استعادة النسخة الاحتياطية.

السبب:
${getErrorMessage(error)}

لم يتم تأكيد نجاح الاستعادة. احتفظ بنسخة الأمان.`
      );
    }

    // حفظ التغييرات بعد نجاح المعاملة.
    try {
      await saveDatabase();
    } catch (error) {
      throw new Error(
        `تم تنفيذ معاملة الاستعادة، لكن تعذر حفظ قاعدة البيانات في التخزين الدائم.

السبب:
${getErrorMessage(error)}

لا تغلق التطبيق ولا تحاول استعادة نسخة أخرى قبل معالجة المشكلة.`
      );
    }

    return {
      success: true,
      message: "تمت استعادة النسخة الاحتياطية بنجاح.",
    };
  }
}

export const backupService = new BackupService();
