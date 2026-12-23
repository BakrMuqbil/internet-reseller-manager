
import { getDatabase } from "@/lib/database";

import type {
  DeliveryReport,
  DeliveryReportRow,
  PaymentReport,
  PaymentReportRow,
  PeriodSummaryReport,
  ReportDateFilters,
  ResellerBalanceReport,
  ResellerBalanceReportRow,
} from "./report.types";

export class ReportRepository {
  /**
   * إنشاء شروط تصفية التاريخ ونقطة البيع.
   */
  private buildDateConditions(
    dateColumn: string,
    filters: ReportDateFilters,
    resellerColumn?: string
  ): {
    conditions: string[];
    values: (string | number)[];
  } {
    const tableAlias = dateColumn.split(".")[0];
const conditions: string[] = [`${tableAlias}.status = 'posted'`];
    const values: (string | number)[] = [];

    if (filters.from_date) {
      conditions.push(`date(${dateColumn}) >= date(?)`);
      values.push(filters.from_date);
    }

    if (filters.to_date) {
      conditions.push(`date(${dateColumn}) <= date(?)`);
      values.push(filters.to_date);
    }

    if (filters.reseller_id && resellerColumn) {
      conditions.push(`${resellerColumn} = ?`);
      values.push(filters.reseller_id);
    }

    return { conditions, values };
  }

  /**
   * تقرير التسليمات خلال فترة.
   */
  async getDeliveryReport(
    filters: ReportDateFilters = {}
  ): Promise<DeliveryReport> {
    const db = await getDatabase();

    const { conditions, values } = this.buildDateConditions(
      "d.document_date",
      filters,
      "d.reseller_id"
    );

    const result = await db.query(
      `SELECT
        d.id,
        d.document_number,
        d.reseller_id,
        r.name AS reseller_name,
        d.document_date,
        d.total_amount,
        d.status
      FROM deliveries d
      INNER JOIN resellers r
        ON r.id = d.reseller_id
      WHERE ${conditions.join(" AND ")}
      ORDER BY d.document_date DESC, d.id DESC`,
      values
    );

    const deliveries: DeliveryReportRow[] = (
      result.values ?? []
    ).map((row) => {
      const item = row as DeliveryReportRow;

      return {
        id: Number(item.id),
        document_number: item.document_number,
        reseller_id: Number(item.reseller_id),
        reseller_name: item.reseller_name,
        document_date: item.document_date,
        total_amount: Number(item.total_amount),
        status: item.status,
      };
    });

    return {
      total_count: deliveries.length,
      total_amount: deliveries.reduce(
        (sum, item) => sum + item.total_amount,
        0
      ),
      deliveries,
    };
  }

  /**
   * تقرير التحصيلات خلال فترة.
   */
  async getPaymentReport(
    filters: ReportDateFilters = {}
  ): Promise<PaymentReport> {
    const db = await getDatabase();

    const { conditions, values } = this.buildDateConditions(
      "p.payment_date",
      filters,
      "p.reseller_id"
    );

    const result = await db.query(
      `SELECT
        p.id,
        p.document_number,
        p.reseller_id,
        r.name AS reseller_name,
        p.payment_date,
        p.amount,
        p.payment_method,
        p.status
      FROM payments p
      INNER JOIN resellers r
        ON r.id = p.reseller_id
      WHERE ${conditions.join(" AND ")}
      ORDER BY p.payment_date DESC, p.id DESC`,
      values
    );

    const payments: PaymentReportRow[] = (
      result.values ?? []
    ).map((row) => {
      const item = row as PaymentReportRow;

      return {
        id: Number(item.id),
        document_number: item.document_number,
        reseller_id: Number(item.reseller_id),
        reseller_name: item.reseller_name,
        payment_date: item.payment_date,
        amount: Number(item.amount),
        payment_method: item.payment_method,
        status: item.status,
      };
    });

    return {
      total_count: payments.length,
      total_amount: payments.reduce(
        (sum, item) => sum + item.amount,
        0
      ),
      payments,
    };
  }

  /**
   * تقرير أرصدة جميع نقاط البيع.
   */
  async getResellerBalanceReport(): Promise<ResellerBalanceReport> {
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
      ORDER BY balance DESC, r.name COLLATE NOCASE ASC`
    );

    const balances: ResellerBalanceReportRow[] = (
      result.values ?? []
    ).map((row) => {
      const item = row as ResellerBalanceReportRow;

      return {
        reseller_id: Number(item.reseller_id),
        reseller_name: item.reseller_name,
        total_debit: Number(item.total_debit),
        total_credit: Number(item.total_credit),
        balance: Number(item.balance),
      };
    });

    const debtors = balances.filter((item) => item.balance > 0);
    const creditors = balances.filter((item) => item.balance < 0);
    const balanced = balances.filter((item) => item.balance === 0);

    return {
      total_resellers: balances.length,
      debtor_count: debtors.length,
      creditor_count: creditors.length,
      balanced_count: balanced.length,
      total_debt: debtors.reduce(
        (sum, item) => sum + item.balance,
        0
      ),
      total_credit_balance: creditors.reduce(
        (sum, item) => sum + Math.abs(item.balance),
        0
      ),
      balances,
    };
  }

  /**
   * ملخص الحركة المالية خلال فترة.
   * المرتجعات ستضاف عند تنفيذ وحدة المرتجعات.
   */
  async getPeriodSummary(
    filters: ReportDateFilters = {}
  ): Promise<PeriodSummaryReport> {
    const [deliveries, payments] = await Promise.all([
      this.getDeliveryReport(filters),
      this.getPaymentReport(filters),
    ]);

    return {
      from_date: filters.from_date ?? null,
      to_date: filters.to_date ?? null,
      total_deliveries: deliveries.total_amount,
      deliveries_count: deliveries.total_count,
      total_payments: payments.total_amount,
      payments_count: payments.total_count,
      net_movement:
        deliveries.total_amount - payments.total_amount,
    };
  }
}

export const reportRepository = new ReportRepository();
