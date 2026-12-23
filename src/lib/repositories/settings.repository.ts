
import { getDatabase, saveDatabase } from "@/lib/database";

import {
  DEFAULT_SETTINGS,
  type AppSettings,
  type AppSettingKey,
  type SettingRecord,
} from "./settings.types";

export class SettingsRepository {
  async getAll(): Promise<AppSettings> {
    const db = await getDatabase();

    const result = await db.query(
      `SELECT key, value, updated_at
       FROM settings`
    );

    const settings: AppSettings = { ...DEFAULT_SETTINGS };

    for (const row of (result.values ?? []) as SettingRecord[]) {
      if (row.key in settings) {
        settings[row.key as AppSettingKey] = row.value;
      }
    }

    return settings;
  }

  async get(key: AppSettingKey): Promise<string> {
    const db = await getDatabase();

    const result = await db.query(
      `SELECT value FROM settings WHERE key = ? LIMIT 1`,
      [key]
    );

    const value = result.values?.[0]?.value;

    return typeof value === "string"
      ? value
      : DEFAULT_SETTINGS[key];
  }

  async update(data: Partial<AppSettings>): Promise<AppSettings> {
    const db = await getDatabase();
    const updatedAt = new Date().toISOString();

    const entries = Object.entries(data) as [
      AppSettingKey,
      string
    ][];

    if (entries.length === 0) {
      return this.getAll();
    }

    await db.beginTransaction();

    try {
      for (const [key, value] of entries) {
        await db.run(
          `INSERT INTO settings (key, value, updated_at)
           VALUES (?, ?, ?)
           ON CONFLICT(key) DO UPDATE SET
             value = excluded.value,
             updated_at = excluded.updated_at`,
          [key, value, updatedAt],
          false
        );

        await db.run(
          `INSERT INTO audit_logs (
            action,
            entity_type,
            entity_id,
            details,
            created_at
          ) VALUES (?, ?, ?, ?, ?)`,
          [
            "update",
            "settings",
            null,
            JSON.stringify({ key, value }),
            updatedAt,
          ],
          false
        );
      }

      await db.commitTransaction();
      await saveDatabase();

      return this.getAll();
    } catch (error) {
      await db.rollbackTransaction();
      throw error;
    }
  }
}

export const settingsRepository = new SettingsRepository();
