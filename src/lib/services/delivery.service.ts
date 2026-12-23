
import { deliveryRepository } from "@/lib/repositories/delivery.repository";

import type {
  Delivery,
  DeliveryInput,
} from "@/lib/repositories/delivery.types";

function validateInput(input: DeliveryInput): DeliveryInput {
  if (!Number.isInteger(input.reseller_id) || input.reseller_id <= 0) {
    throw new Error("يرجى اختيار نقطة بيع صحيح.");
  }

  if (!input.document_date) {
    throw new Error("تاريخ التسليم مطلوب.");
  }

  if (!input.items || input.items.length === 0) {
    throw new Error("أضف فئة كروت واحدة على الأقل.");
  }

  const categoryIds = new Set<number>();

  const items = input.items.map((item) => {
    if (!Number.isInteger(item.category_id) || item.category_id <= 0) {
      throw new Error("فئة الكرت غير صحيحة.");
    }

    if (!Number.isSafeInteger(item.quantity) || item.quantity <= 0) {
      throw new Error("الكمية يجب أن تكون عدداً صحيحاً أكبر من صفر.");
    }

    if (categoryIds.has(item.category_id)) {
      throw new Error("لا تضف الفئة نفسها مرتين في السند.");
    }

    categoryIds.add(item.category_id);

    return {
      category_id: item.category_id,
      quantity: item.quantity,
    };
  });

  return {
    reseller_id: input.reseller_id,
    document_date: input.document_date,
    notes: input.notes?.trim() || null,
    items,
  };
}

export class DeliveryService {
  async list(): Promise<Delivery[]> {
    return deliveryRepository.list();
  }

  async getById(id: number): Promise<Delivery | null> {
    if (!Number.isInteger(id) || id <= 0) {
      throw new Error("رقم سند التسليم غير صحيح.");
    }

    return deliveryRepository.getById(id);
  }

  async createAndPost(input: DeliveryInput): Promise<Delivery> {
    return deliveryRepository.createAndPost(
      validateInput(input),
    );
  }
}

export const deliveryService = new DeliveryService();
