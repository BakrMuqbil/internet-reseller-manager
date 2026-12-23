
export interface ReportDateFilters {
  from_date?: string;
  to_date?: string;
  reseller_id?: number;
}

export interface DeliveryReportRow {
  id: number;
  document_number: string;
  reseller_id: number;
  reseller_name: string;
  document_date: string;
  total_amount: number;
  status: string;
}

export interface DeliveryReport {
  total_count: number;
  total_amount: number;
  deliveries: DeliveryReportRow[];
}

export interface PaymentReportRow {
  id: number;
  document_number: string;
  reseller_id: number;
  reseller_name: string;
  payment_date: string;
  amount: number;
  payment_method: string | null;
  status: string;
}

export interface PaymentReport {
  total_count: number;
  total_amount: number;
  payments: PaymentReportRow[];
}

export interface ResellerBalanceReportRow {
  reseller_id: number;
  reseller_name: string;
  total_debit: number;
  total_credit: number;
  balance: number;
}

export interface ResellerBalanceReport {
  total_resellers: number;
  debtor_count: number;
  creditor_count: number;
  balanced_count: number;
  total_debt: number;
  total_credit_balance: number;
  balances: ResellerBalanceReportRow[];
}

export interface PeriodSummaryReport {
  from_date: string | null;
  to_date: string | null;
  total_deliveries: number;
  deliveries_count: number;
  total_payments: number;
  payments_count: number;
  net_movement: number;
}
