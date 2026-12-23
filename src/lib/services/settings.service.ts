
import { settingsRepository } from "@/lib/repositories/settings.repository";

import {
  DEFAULT_SETTINGS,
  type AppSettings,
} from "@/lib/repositories/settings.types";

export class SettingsService {
  async getSettings(): Promise<AppSettings> {
    return settingsRepository.getAll();
  }

  async updateSettings(
    data: Partial<AppSettings>
  ): Promise<AppSettings> {
    const validated: Partial<AppSettings> = {};

    if (data.shop_name !== undefined) {
      const value = data.shop_name.trim();

      if (!value) {
        throw new Error("اسم النشاط مطلوب.");
      }

      validated.shop_name = value;
    }

    if (data.currency !== undefined) {
      const value = data.currency.trim();

      if (!value) {
        throw new Error("العملة مطلوبة.");
      }

      validated.currency = value;
    }

    if (data.invoice_footer !== undefined) {
      if (data.invoice_footer.length > 500) {
        throw new Error("ملاحظة الفاتورة طويلة جداً.");
      }

      validated.invoice_footer = data.invoice_footer.trim();
    }

    return settingsRepository.update(validated);
  }

  getDefaults(): AppSettings {
    return { ...DEFAULT_SETTINGS };
  }
}

export const settingsService = new SettingsService();
