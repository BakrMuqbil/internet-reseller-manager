
export interface AccountTransaction {
  id: number;
  reseller_id: number;
  reseller_name?: string;

  transaction_date: string;
  transaction_type: string;

  reference_type: string | null;
  reference_id: number | null;

  description: string | null;

  debit: number;
  credit: number;

  reversal_of: number | null;
  created_at: string;

  running_balance: number;
}

export interface AccountBalance {
  reseller_id: number;
  reseller_name: string;
  total_debit: number;
  total_credit: number;
  balance: number;
}

export interface AccountStatement {
  reseller_id: number;
  reseller_name: string;

  opening_balance: number;
  total_debit: number;
  total_credit: number;
  closing_balance: number;
  balance: number;

  transactions: AccountTransaction[];
}

export interface AccountStatementFilters {
  reseller_id: number;
  from_date?: string;
  to_date?: string;
}
