
export type CategoryStatus = "active" | "inactive";

export interface CardCategory {
  id: number;
  name: string;
  face_value: number | null;
  wholesale_price: number;
  retail_price: number | null;
  description: string | null;
  status: CategoryStatus;
  created_at: string;
  updated_at: string;
}

export interface CategoryInput {
  name: string;
  face_value?: number | null;
  wholesale_price: number;
  retail_price?: number | null;
  description?: string | null;
}

export interface CategoryListOptions {
  search?: string;
  status?: CategoryStatus | "all";
  limit?: number;
  offset?: number;
}
