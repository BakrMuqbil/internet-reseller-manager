
import { dashboardRepository } from "./dashboard.repository";
import type { DashboardOverview } from "./dashboard.types";

export class DashboardService {
  async getOverview(
    fromDate: string,
    toDate: string,
  ): Promise<DashboardOverview> {
    if (!fromDate || !toDate) {
      throw new Error("يجب تحديد فترة لوحة التحكم.");
    }

    if (fromDate > toDate) {
      throw new Error("تاريخ البداية يجب أن يسبق تاريخ النهاية.");
    }

    return dashboardRepository.getOverview(fromDate, toDate);
  }
}

export const dashboardService = new DashboardService();
