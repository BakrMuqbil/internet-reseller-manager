
import { getDatabase } from "@/lib/database";

import type {
  DashboardDebtor,
  DashboardOperation,
  DashboardOverview,
  DashboardSummary,
} from "./dashboard.types";

interface SummaryRow {
  total_receivables: number;
  total_payables: number;
  active_resellers: number;
  period_deliveries: number;
  period_payments: number;
  period_returns: number;
}

interface DebtorRow {
  reseller_id: number;
  reseller_name: string;
  balance: number;
}

interface OperationRow {
  id: number;
  type: "delivery" | "payment" | "return";
  document_number: string;
  reseller_name: string;
  operation_date: string;
  amount: number;
}

export class DashboardRepository {
  async getOverview(
    fromDate: string,
    toDate: string,
  ): Promise<DashboardOverview> {
    const db = await getDatabase();

    // الأرصدة الحالية وعدد نقاط البيع النشطة.
    const balancesResult = await db.query(
      `SELECT
        COALESCE(SUM(
          CASE
            WHEN balance > 0 THEN balance
            ELSE 0
          END
        ), 0) AS total_receivables,

        COALESCE(SUM(
          CASE
            WHEN balance < 0 THEN ABS(balance)
            ELSE 0
          END
        ), 0) AS total_payables

      FROM (
        SELECT
          COALESCE(SUM(t.debit), 0) -
          COALESCE(SUM(t.credit), 0) AS balance
        FROM resellers r
        LEFT JOIN account_transactions t
          ON t.reseller_id = r.id
        GROUP BY r.id
      );`,
    );

    const activeResult = await db.query(
      `SELECT COUNT(*) AS active_resellers
       FROM resellers
       WHERE status = 'active';`,
    );

    // إجماليات العمليات المعتمدة خلال الفترة.
    const deliveriesResult = await db.query(
      `SELECT COALESCE(SUM(total_amount), 0) AS total
       FROM deliveries
       WHERE status = 'posted'
         AND document_date >= ?
         AND document_date <= ?;`,
      [fromDate, toDate],
    );

    const paymentsResult = await db.query(
      `SELECT COALESCE(SUM(amount), 0) AS total
       FROM payments
       WHERE status = 'posted'
         AND payment_date >= ?
         AND payment_date <= ?;`,
      [fromDate, toDate],
    );

    const returnsResult = await db.query(
      `SELECT COALESCE(SUM(total_amount), 0) AS total
       FROM returns
       WHERE status = 'posted'
         AND return_date >= ?
         AND return_date <= ?;`,
      [fromDate, toDate],
    );

    const balanceRow = balancesResult.values?.[0] as
      | {
          total_receivables: number;
          total_payables: number;
        }
      | undefined;

    const activeRow = activeResult.values?.[0] as
      | { active_resellers: number }
      | undefined;

    const summary: DashboardSummary = {
      total_receivables: Number(
        balanceRow?.total_receivables ?? 0,
      ),
      total_payables: Number(
        balanceRow?.total_payables ?? 0,
      ),
      active_resellers: Number(
        activeRow?.active_resellers ?? 0,
      ),
      period_deliveries: Number(
        deliveriesResult.values?.[0]?.total ?? 0,
      ),
      period_payments: Number(
        paymentsResult.values?.[0]?.total ?? 0,
      ),
      period_returns: Number(
        returnsResult.values?.[0]?.total ?? 0,
      ),
    };

    // آخر العمليات المعتمدة من مختلف أنواع السندات.
    const operationsResult = await db.query(
      `SELECT *
       FROM (
         SELECT
           d.id,
           'delivery' AS type,
           d.document_number,
           r.name AS reseller_name,
           d.document_date AS operation_date,
           d.total_amount AS amount
         FROM deliveries d
         INNER JOIN resellers r
           ON r.id = d.reseller_id
         WHERE d.status = 'posted'

         UNION ALL

         SELECT
           p.id,
           'payment' AS type,
           p.document_number,
           r.name AS reseller_name,
           p.payment_date AS operation_date,
           p.amount AS amount
         FROM payments p
         INNER JOIN resellers r
           ON r.id = p.reseller_id
         WHERE p.status = 'posted'

         UNION ALL

         SELECT
           rt.id,
           'return' AS type,
           rt.document_number,
           r.name AS reseller_name,
           rt.return_date AS operation_date,
           rt.total_amount AS amount
         FROM returns rt
         INNER JOIN resellers r
           ON r.id = rt.reseller_id
         WHERE rt.status = 'posted'
       )
       ORDER BY operation_date DESC, id DESC
       LIMIT 8;`,
    );

    const latestOperations: DashboardOperation[] = (
      (operationsResult.values ?? []) as OperationRow[]
    ).map((row) => ({
      id: Number(row.id),
      type: row.type,
      document_number: row.document_number,
      reseller_name: row.reseller_name,
      operation_date: row.operation_date,
      amount: Number(row.amount),
    }));

    // أعلى خمسة نقاط بيع من حيث المديونية الحالية.
    const debtorsResult = await db.query(
      `SELECT
        r.id AS reseller_id,
        r.name AS reseller_name,
        SUM(t.debit) - SUM(t.credit) AS balance
      FROM resellers r
      INNER JOIN account_transactions t
        ON t.reseller_id = r.id
      GROUP BY r.id, r.name
      HAVING SUM(t.debit) - SUM(t.credit) > 0
      ORDER BY balance DESC
      LIMIT 5;`,
    );

    const topDebtors: DashboardDebtor[] = (
      (debtorsResult.values ?? []) as DebtorRow[]
    ).map((row) => ({
      reseller_id: Number(row.reseller_id),
      reseller_name: row.reseller_name,
      balance: Number(row.balance),
    }));

    return {
      summary,
      latest_operations: latestOperations,
      top_debtors: topDebtors,
      from_date: fromDate,
      to_date: toDate,
    };
  }
}

export const dashboardRepository = new DashboardRepository();
