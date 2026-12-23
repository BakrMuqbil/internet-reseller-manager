
import { Capacitor } from "@capacitor/core";
import {
  CapacitorSQLite,
  SQLiteConnection,
  type SQLiteDBConnection,
} from "@capacitor-community/sqlite";
import { defineCustomElements } from "jeep-sqlite/loader";

const DATABASE_NAME = "internet_reseller_manager";
const DATABASE_VERSION = 1;

const sqlite = new SQLiteConnection(CapacitorSQLite);

let database: SQLiteDBConnection | null = null;
let initializationPromise: Promise<SQLiteDBConnection> | null = null;

const INITIAL_SCHEMA = `
CREATE TABLE IF NOT EXISTS resellers (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  contact_person TEXT,
  phone TEXT,
  address TEXT,
  notes TEXT,
  status TEXT NOT NULL DEFAULT 'active'
    CHECK (status IN ('active', 'inactive')),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS card_categories (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  face_value INTEGER CHECK (face_value IS NULL OR face_value >= 0),
  wholesale_price INTEGER NOT NULL CHECK (wholesale_price >= 0),
  retail_price INTEGER CHECK (retail_price IS NULL OR retail_price >= 0),
  description TEXT,
  status TEXT NOT NULL DEFAULT 'active'
    CHECK (status IN ('active', 'inactive')),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS deliveries (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  document_number TEXT NOT NULL UNIQUE,
  reseller_id INTEGER NOT NULL,
  document_date TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'draft'
    CHECK (status IN ('draft', 'posted', 'reversed')),
  total_amount INTEGER NOT NULL DEFAULT 0 CHECK (total_amount >= 0),
  notes TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  posted_at TEXT,
  reversed_at TEXT,
  FOREIGN KEY (reseller_id) REFERENCES resellers(id)
);

CREATE TABLE IF NOT EXISTS delivery_items (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  delivery_id INTEGER NOT NULL,
  category_id INTEGER NOT NULL,
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  unit_price INTEGER NOT NULL CHECK (unit_price >= 0),
  subtotal INTEGER NOT NULL CHECK (subtotal >= 0),
  created_at TEXT NOT NULL,
  FOREIGN KEY (delivery_id) REFERENCES deliveries(id),
  FOREIGN KEY (category_id) REFERENCES card_categories(id)
);

CREATE TABLE IF NOT EXISTS payments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  document_number TEXT NOT NULL UNIQUE,
  reseller_id INTEGER NOT NULL,
  amount INTEGER NOT NULL CHECK (amount > 0),
  payment_date TEXT NOT NULL,
  payment_method TEXT,
  notes TEXT,
  status TEXT NOT NULL DEFAULT 'draft'
    CHECK (status IN ('draft', 'posted', 'reversed')),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  posted_at TEXT,
  reversed_at TEXT,
  FOREIGN KEY (reseller_id) REFERENCES resellers(id)
);

CREATE TABLE IF NOT EXISTS returns (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  document_number TEXT NOT NULL UNIQUE,
  reseller_id INTEGER NOT NULL,
  return_date TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'draft'
    CHECK (status IN ('draft', 'posted', 'reversed')),
  total_amount INTEGER NOT NULL DEFAULT 0 CHECK (total_amount >= 0),
  notes TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  posted_at TEXT,
  reversed_at TEXT,
  FOREIGN KEY (reseller_id) REFERENCES resellers(id)
);

CREATE TABLE IF NOT EXISTS return_items (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  return_id INTEGER NOT NULL,
  delivery_item_id INTEGER NOT NULL,
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  unit_price INTEGER NOT NULL CHECK (unit_price >= 0),
  subtotal INTEGER NOT NULL CHECK (subtotal >= 0),
  created_at TEXT NOT NULL,
  FOREIGN KEY (return_id) REFERENCES returns(id),
  FOREIGN KEY (delivery_item_id) REFERENCES delivery_items(id)
);

CREATE TABLE IF NOT EXISTS account_transactions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  reseller_id INTEGER NOT NULL,
  transaction_date TEXT NOT NULL,
  transaction_type TEXT NOT NULL,
  reference_type TEXT NOT NULL,
  reference_id INTEGER NOT NULL,
  description TEXT,
  debit INTEGER NOT NULL DEFAULT 0 CHECK (debit >= 0),
  credit INTEGER NOT NULL DEFAULT 0 CHECK (credit >= 0),
  reversal_of INTEGER,
  created_at TEXT NOT NULL,
  CHECK (NOT (debit > 0 AND credit > 0)),
  CHECK (debit > 0 OR credit > 0),
  FOREIGN KEY (reseller_id) REFERENCES resellers(id),
  FOREIGN KEY (reversal_of) REFERENCES account_transactions(id)
);

CREATE TABLE IF NOT EXISTS settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS audit_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id INTEGER,
  details TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS schema_migrations (
  version INTEGER PRIMARY KEY,
  applied_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_deliveries_reseller_date
  ON deliveries(reseller_id, document_date);

CREATE INDEX IF NOT EXISTS idx_delivery_items_delivery
  ON delivery_items(delivery_id);

CREATE INDEX IF NOT EXISTS idx_payments_reseller_date
  ON payments(reseller_id, payment_date);

CREATE INDEX IF NOT EXISTS idx_returns_reseller_date
  ON returns(reseller_id, return_date);

CREATE INDEX IF NOT EXISTS idx_return_items_delivery_item
  ON return_items(delivery_item_id);

CREATE INDEX IF NOT EXISTS idx_transactions_reseller_date
  ON account_transactions(reseller_id, transaction_date);

CREATE UNIQUE INDEX IF NOT EXISTS idx_transactions_original_reference
  ON account_transactions(reference_type, reference_id)
  WHERE reversal_of IS NULL;

CREATE INDEX IF NOT EXISTS idx_audit_logs_entity
  ON audit_logs(entity_type, entity_id);
`;

async function initializeWebStore(): Promise<void> {
  await defineCustomElements(window);

  if (!document.querySelector("jeep-sqlite")) {
    const jeepSqlite = document.createElement("jeep-sqlite");
    document.body.appendChild(jeepSqlite);
  }

  await customElements.whenDefined("jeep-sqlite");
  await sqlite.initWebStore();
}

async function runMigrations(db: SQLiteDBConnection): Promise<void> {
  await db.execute("PRAGMA foreign_keys = ON;");
  await db.execute(INITIAL_SCHEMA);

  const result = await db.query(
    "SELECT version FROM schema_migrations WHERE version = ?;",
    [DATABASE_VERSION],
  );

  if (!result.values || result.values.length === 0) {
    await db.run(
      "INSERT INTO schema_migrations (version, applied_at) VALUES (?, ?);",
      [DATABASE_VERSION, new Date().toISOString()],
    );
  }

  if (Capacitor.getPlatform() === "web") {
    await sqlite.saveToStore(DATABASE_NAME);
  }
}

async function createDatabase(): Promise<SQLiteDBConnection> {
  if (Capacitor.getPlatform() === "web") {
    await initializeWebStore();
  }

  const consistency = await sqlite.checkConnectionsConsistency();

  const connectionExists = await sqlite.isConnection(
    DATABASE_NAME,
    false,
  );

  if (consistency.result && connectionExists.result) {
    database = await sqlite.retrieveConnection(DATABASE_NAME, false);
  } else {
    database = await sqlite.createConnection(
      DATABASE_NAME,
      false,
      "no-encryption",
      DATABASE_VERSION,
      false,
    );
  }

  await database.open();
  await runMigrations(database);

  return database;
}

export function getDatabase(): Promise<SQLiteDBConnection> {
  if (database) {
    return Promise.resolve(database);
  }

  if (!initializationPromise) {
    initializationPromise = createDatabase().catch((error) => {
      initializationPromise = null;
      database = null;
      throw error;
    });
  }

  return initializationPromise;
}

export async function saveDatabase(): Promise<void> {
  if (Capacitor.getPlatform() === "web") {
    await sqlite.saveToStore(DATABASE_NAME);
  }
}




export async function exportDatabaseBackup(): Promise<string> {
  const db = await getDatabase();
  const result = await db.exportToJson("full");

  if (!result.export) {
    throw new Error("تعذر إنشاء بيانات النسخة الاحتياطية.");
  }

  const backup = {
    ...result.export,
    overwrite: true,
  };

  return JSON.stringify(backup);
}


export async function validateDatabaseBackup(
  json: string
): Promise<boolean> {
  let result;

  try {
    result = await sqlite.isJsonValid(json);
  } catch (error) {
    const details =
      error instanceof Error ? error.message : String(error);

    throw new Error(
      `تعذر فحص النسخة الاحتياطية بواسطة SQLite: ${details}`
    );
  }

  if (result.result !== true) {
    throw new Error(
      `رفضت مكتبة SQLite النسخة الاحتياطية. نتيجة الفحص: ${JSON.stringify(result)}`
    );
  }

  return true;
}



export async function importDatabaseBackup(
  json: string
): Promise<void> {
  let parsed: unknown;

  try {
    parsed = JSON.parse(json);
  } catch {
    throw new Error("ملف النسخة الاحتياطية ليس JSON صالحاً.");
  }

  if (
    !parsed ||
    typeof parsed !== "object" ||
    !("database" in parsed) ||
    !("tables" in parsed)
  ) {
    throw new Error("بنية ملف النسخة الاحتياطية غير صحيحة.");
  }

  const backup = {
    ...(parsed as Record<string, unknown>),
    overwrite: true,
  };

  const backupJson = JSON.stringify(backup);

  const valid = await validateDatabaseBackup(backupJson);

  if (!valid) {
    throw new Error(
      "رفضت مكتبة SQLite صيغة النسخة الاحتياطية. راجع نتيجة Backup validation result في Console."
    );
  }

  if (database) {
    await sqlite.closeConnection(DATABASE_NAME, false);
  }

  database = null;
  initializationPromise = null;

  await sqlite.importFromJson(backupJson);

  await getDatabase();
  await saveDatabase();
}
