export type ResellerStatus = "active" | "inactive";

export type OpeningBalanceType = "none" | "debit" | "credit";

export interface Reseller {
  id: number;
  name: string;
  contact_person: string | null;
  phone: string | null;
  address: string | null;
  notes: string | null;
  status: ResellerStatus;
  created_at: string;
  updated_at: string;
}

export interface ResellerInput {
  name: string;
  contact_person?: string | null;
  phone?: string | null;
  address?: string | null;
  notes?: string | null;

  opening_balance_type?: OpeningBalanceType;
  opening_balance_amount?: number;
}

export interface ResellerListOptions {
  search?: string;
  status?: ResellerStatus | "all";
  limit?: number;
  offset?: number;
}