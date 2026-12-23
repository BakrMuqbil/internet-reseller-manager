
import { paymentRepository } from "@/lib/repositories/payment.repository";

import type {
  Payment,
  PaymentInput,
} from "@/lib/repositories/payment.types";

function validateInput(input: PaymentInput): PaymentInput {
  if (
    !Number.isInteger(input.reseller_id) ||
    input.reseller_id <= 0
  ) {
    throw new Error("يرجى اختيار نقطة بيع صحيح.");
  }

  if (!input.payment_date) {
    throw new Error("تاريخ التحصيل مطلوب.");
  }

  if (
    !Number.isSafeInteger(input.amount) ||
    input.amount <= 0
  ) {
    throw new Error("مبلغ التحصيل يجب أن يكون عدداً صحيحاً أكبر من صفر.");
  }

  return {
    reseller_id: input.reseller_id,
    payment_date: input.payment_date,
    amount: input.amount,
    payment_method: input.payment_method?.trim() || null,
    notes: input.notes?.trim() || null,
  };
}

export class PaymentService {
  async list(): Promise<Payment[]> {
    return paymentRepository.list();
  }

  async getById(id: number): Promise<Payment | null> {
    if (!Number.isInteger(id) || id <= 0) {
      throw new Error("رقم سند التحصيل غير صحيح.");
    }

    return paymentRepository.getById(id);
  }

  async createAndPost(input: PaymentInput): Promise<Payment> {
    return paymentRepository.createAndPost(
      validateInput(input),
    );
  }
}

export const paymentService = new PaymentService();
