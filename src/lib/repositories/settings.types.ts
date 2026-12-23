
export interface AppSettings {
  shop_name: string;
  currency: string;
  invoice_footer: string;
}

export type AppSettingKey = keyof AppSettings;

export interface SettingRecord {
  key: string;
  value: string;
  updated_at: string;
}

export const DEFAULT_SETTINGS: AppSettings = {
  shop_name: "نقطة بيع كروت الإنترنت",
  currency: "ر.ي",
  invoice_footer: "شكراً لثقتكم بنا",
};
