
import { AccountRepository } from "@/lib/repositories/account.repository";

import type {
  AccountBalance,
  AccountStatement,
  AccountStatementFilters,
} from "@/lib/repositories/account.types";

export class AccountService {
  private repository: AccountRepository;

  constructor() {
    this.repository = new AccountRepository();
  }

  /**
   * عرض أرصدة جميع نقاط البيع.
   */
  async listBalances(): Promise<AccountBalance[]> {
    return this.repository.listBalances();
  }

  /**
   * عرض كشف حساب نقطة بيع مع إمكانية تحديد فترة زمنية.
   */
  async getStatement(
    filters: AccountStatementFilters
  ): Promise<AccountStatement> {
    if (
      !Number.isInteger(filters.reseller_id) ||
      filters.reseller_id <= 0
    ) {
      throw new Error("يجب اختيار نقطة بيع صحيح.");
    }

    if (filters.from_date && !this.isValidDate(filters.from_date)) {
      throw new Error("تاريخ البداية غير صحيح.");
    }

    if (filters.to_date && !this.isValidDate(filters.to_date)) {
      throw new Error("تاريخ النهاية غير صحيح.");
    }

    if (
      filters.from_date &&
      filters.to_date &&
      filters.from_date > filters.to_date
    ) {
      throw new Error("تاريخ البداية يجب أن يسبق تاريخ النهاية.");
    }

    const statement = await this.repository.getStatement(filters);

    if (!statement) {
      throw new Error("نقطة البيع المطلوب غير موجود.");
    }

    return statement;
  }

  /**
   * التحقق من صحة التاريخ بصيغة YYYY-MM-DD.
   */
  private isValidDate(value: string): boolean {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
      return false;
    }

    const date = new Date(`${value}T00:00:00`);

    return (
      !Number.isNaN(date.getTime()) &&
      date.toISOString().slice(0, 10) === value
    );
  }
}

export const accountService = new AccountService();
