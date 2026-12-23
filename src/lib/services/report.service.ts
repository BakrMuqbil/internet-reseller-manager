
import { reportRepository } from "@/lib/repositories/report.repository";

import type {
  DeliveryReport,
  PaymentReport,
  PeriodSummaryReport,
  ReportDateFilters,
  ResellerBalanceReport,
} from "@/lib/repositories/report.types";

export class ReportService {
  private validateFilters(filters: ReportDateFilters): void {
    const { from_date, to_date, reseller_id } = filters;

    const datePattern = /^\d{4}-\d{2}-\d{2}$/;

    if (from_date && !datePattern.test(from_date)) {
      throw new Error("تاريخ البداية غير صالح.");
    }

    if (to_date && !datePattern.test(to_date)) {
      throw new Error("تاريخ النهاية غير صالح.");
    }

    if (from_date && to_date && from_date > to_date) {
      throw new Error("تاريخ البداية يجب ألا يتجاوز تاريخ النهاية.");
    }

    if (
      reseller_id !== undefined &&
      (!Number.isInteger(reseller_id) || reseller_id <= 0)
    ) {
      throw new Error("رقم نقطة البيع غير صالح.");
    }
  }

  async getDeliveryReport(
    filters: ReportDateFilters = {}
  ): Promise<DeliveryReport> {
    this.validateFilters(filters);
    return reportRepository.getDeliveryReport(filters);
  }

  async getPaymentReport(
    filters: ReportDateFilters = {}
  ): Promise<PaymentReport> {
    this.validateFilters(filters);
    return reportRepository.getPaymentReport(filters);
  }

  async getResellerBalanceReport(): Promise<ResellerBalanceReport> {
    return reportRepository.getResellerBalanceReport();
  }

  async getPeriodSummary(
    filters: ReportDateFilters = {}
  ): Promise<PeriodSummaryReport> {
    this.validateFilters(filters);
    return reportRepository.getPeriodSummary(filters);
  }
}

export const reportService = new ReportService();
