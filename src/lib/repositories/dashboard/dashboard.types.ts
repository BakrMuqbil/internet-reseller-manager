
export interface DashboardSummary {
  total_receivables: number;
  total_payables: number;
  active_resellers: number;
  period_deliveries: number;
  period_payments: number;
  period_returns: number;
}

export interface DashboardOperation {
  id: number;
  type: "delivery" | "payment" | "return";
  document_number: string;
  reseller_name: string;
  operation_date: string;
  amount: number;
}

export interface DashboardDebtor {
  reseller_id: number;
  reseller_name: string;
  balance: number;
}

export interface DashboardOverview {
  summary: DashboardSummary;
  latest_operations: DashboardOperation[];
  top_debtors: DashboardDebtor[];
  from_date: string;
  to_date: string;
}
