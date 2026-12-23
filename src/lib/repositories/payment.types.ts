
export type PaymentStatus = "draft" | "posted" | "reversed";

export interface PaymentInput {
  reseller_id: number;
  payment_date: string;
  amount: number;
  payment_method?: string | null;
  notes?: string | null;
}

export interface Payment {
  id: number;
  document_number: string;
  reseller_id: number;
  reseller_name?: string;
  amount: number;
  payment_date: string;
  payment_method: string | null;
  notes: string | null;
  status: PaymentStatus;
  created_at: string;
  updated_at: string;
  posted_at: string | null;
  reversed_at: string | null;
}
