
import { getDatabase } from "@/lib/database";

import type {
  AccountBalance,
  AccountStatement,
  AccountStatementFilters,
  AccountTransaction,
} from "./account.types";

interface BalanceRow {
  reseller_id: number;
  reseller_name: string;
  total_debit: number;
  total_credit: number;
  balance: number;
}

interface TransactionRow {
  id: number;
  reseller_id: number;
  reseller_name: string;
  transaction_date: string;
  transaction_type: string;
  reference_type: string | null;
  reference_id: number | null;
  description: string | null;
  debit: number;
  credit: number;
  reversal_of: number | null;
  created_at: string;
}

export class AccountRepository {
  /**
   * عرض أرصدة جميع نقاط البيع، بما فيها نقاط البيع التي لا تملك حركات.
   */
  async listBalances(): Promise<AccountBalance[]> {
    const db = await getDatabase();

    const result = await db.query(
      `SELECT
        r.id AS reseller_id,
        r.name AS reseller_name,
        COALESCE(SUM(t.debit), 0) AS total_debit,
        COALESCE(SUM(t.credit), 0) AS total_credit,
        COALESCE(SUM(t.debit), 0) -
        COALESCE(SUM(t.credit), 0) AS balance
      FROM resellers r
      LEFT JOIN account_transactions t
        ON t.reseller_id = r.id
      GROUP BY r.id, r.name
      ORDER BY r.name COLLATE NOCASE ASC`
    );

    return (result.values ?? []).map((row) => {
      const item = row as BalanceRow;

      return {
        reseller_id: Number(item.reseller_id),
        reseller_name: item.reseller_name,
        total_debit: Number(item.total_debit),
        total_credit: Number(item.total_credit),
        balance: Number(item.balance),
      };
    });
  }

  /**
   * جلب كشف حساب نقطة بيع مع الرصيد الافتتاحي
   * والرصيد التراكمي لكل حركة.
   */
  async getStatement(
    filters: AccountStatementFilters
  ): Promise<AccountStatement | null> {
    const db = await getDatabase();

    const resellerResult = await db.query(
      `SELECT id, name
       FROM resellers
       WHERE id = ?
       LIMIT 1`,
      [filters.reseller_id]
    );

    const reseller = resellerResult.values?.[0] as
      | { id: number; name: string }
      | undefined;

    if (!reseller) {
      return null;
    }

    const conditions: string[] = ["t.reseller_id = ?"];
    const values: (string | number)[] = [filters.reseller_id];

    if (filters.to_date) {
      conditions.push("t.transaction_date <= ?");
      values.push(filters.to_date);
    }

    const result = await db.query(
      `SELECT
        t.id,
        t.reseller_id,
        r.name AS reseller_name,
        t.transaction_date,
        t.transaction_type,
        t.reference_type,
        t.reference_id,
        t.description,
        t.debit,
        t.credit,
        t.reversal_of,
        t.created_at
      FROM account_transactions t
      INNER JOIN resellers r
        ON r.id = t.reseller_id
      WHERE ${conditions.join(" AND ")}
      ORDER BY t.transaction_date ASC, t.id ASC`,
      values
    );

    const rows = (result.values ?? []) as TransactionRow[];

    let runningBalance = 0;
    let openingBalance = 0;

    let totalDebit = 0;
    let totalCredit = 0;

    const transactions: AccountTransaction[] = [];

    for (const row of rows) {
      const debit = Number(row.debit ?? 0);
      const credit = Number(row.credit ?? 0);

      runningBalance += debit - credit;

      const transaction: AccountTransaction = {
        id: Number(row.id),
        reseller_id: Number(row.reseller_id),
        reseller_name: row.reseller_name,
        transaction_date: row.transaction_date,
        transaction_type: row.transaction_type,
        reference_type: row.reference_type,
        reference_id:
          row.reference_id === null
            ? null
            : Number(row.reference_id),
        description: row.description,
        debit,
        credit,
        reversal_of:
          row.reversal_of === null
            ? null
            : Number(row.reversal_of),
        created_at: row.created_at,
        running_balance: runningBalance,
      };

      const beforeStartDate =
        filters.from_date &&
        row.transaction_date < filters.from_date;

      // الحركات السابقة لبداية الفترة تدخل في الرصيد الافتتاحي.
      if (beforeStartDate) {
        openingBalance = runningBalance;
        continue;
      }

      // الرصيد الافتتاحي لا يدخل ضمن إجمالي المدين أو الدائن.
      if (row.transaction_type === "opening_balance") {
        openingBalance += debit - credit;

        // نحتفظ بالحركة في تفاصيل كشف الحساب.
        transactions.push(transaction);
        continue;
      }

      // احتساب الحركات العادية فقط ضمن إجمالي الفترة.
      totalDebit += debit;
      totalCredit += credit;

      transactions.push(transaction);
    }

    return {
      reseller_id: Number(reseller.id),
      reseller_name: reseller.name,
      opening_balance: openingBalance,
      total_debit: totalDebit,
      total_credit: totalCredit,
      closing_balance: runningBalance,
      balance: runningBalance,
      transactions,
    };
  }
}
