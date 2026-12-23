
export type DeliveryStatus = "draft" | "posted" | "reversed";

export interface DeliveryItemInput {
  category_id: number;
  quantity: number;
}

export interface DeliveryInput {
  reseller_id: number;
  document_date: string;
  notes?: string | null;
  items: DeliveryItemInput[];
}

export interface DeliveryItem {
  id: number;
  delivery_id: number;
  category_id: number;
  category_name?: string;
  quantity: number;
  unit_price: number;
  subtotal: number;
  created_at: string;
}

export interface Delivery {
  id: number;
  document_number: string;
  reseller_id: number;
  reseller_name?: string;
  document_date: string;
  status: DeliveryStatus;
  total_amount: number;
  notes: string | null;
  created_at: string;
  updated_at: string;
  posted_at: string | null;
  reversed_at: string | null;
  items?: DeliveryItem[];
}
