
import { categoryRepository } from "@/lib/repositories/category.repository";

import type {
  CardCategory,
  CategoryInput,
  CategoryListOptions,
  CategoryStatus,
} from "@/lib/repositories/category.types";

function normalizeOptionalText(
  value?: string | null,
): string | null {
  const normalized = value?.trim();
  return normalized || null;
}

function validateOptionalPrice(
  value: number | null | undefined,
  fieldName: string,
): void {
  if (
    value !== undefined &&
    value !== null &&
    (!Number.isSafeInteger(value) || value < 0)
  ) {
    throw new Error(`${fieldName} يجب أن يكون رقماً صحيحاً غير سالب.`);
  }
}

function normalizeInput(input: CategoryInput): CategoryInput {
  const name = input.name?.trim();

  if (!name) {
    throw new Error("اسم الفئة مطلوب.");
  }

  if (
    !Number.isSafeInteger(input.wholesale_price) ||
    input.wholesale_price <= 0
  ) {
    throw new Error("سعر الجملة يجب أن يكون رقماً صحيحاً أكبر من صفر.");
  }

  validateOptionalPrice(input.face_value, "القيمة الاسمية");
  validateOptionalPrice(input.retail_price, "سعر التجزئة");

  return {
    name,
    face_value: input.face_value ?? null,
    wholesale_price: input.wholesale_price,
    retail_price: input.retail_price ?? null,
    description: normalizeOptionalText(input.description),
  };
}

function validateId(id: number): void {
  if (!Number.isInteger(id) || id <= 0) {
    throw new Error("رقم الفئة غير صحيح.");
  }
}

export class CategoryService {
  async create(input: CategoryInput): Promise<CardCategory> {
    return categoryRepository.create(normalizeInput(input));
  }

  async getById(id: number): Promise<CardCategory | null> {
    validateId(id);
    return categoryRepository.getById(id);
  }

  async list(
    options: CategoryListOptions = {},
  ): Promise<CardCategory[]> {
    return categoryRepository.list(options);
  }

  async update(
    id: number,
    input: CategoryInput,
  ): Promise<CardCategory> {
    validateId(id);

    const existing = await categoryRepository.getById(id);

    if (!existing) {
      throw new Error("الفئة غير موجودة.");
    }

    return categoryRepository.update(id, normalizeInput(input));
  }

  async setStatus(
    id: number,
    status: CategoryStatus,
  ): Promise<CardCategory> {
    validateId(id);

    if (status !== "active" && status !== "inactive") {
      throw new Error("حالة الفئة غير صحيحة.");
    }

    const existing = await categoryRepository.getById(id);

    if (!existing) {
      throw new Error("الفئة غير موجودة.");
    }

    return categoryRepository.setStatus(id, status);
  }

  async activate(id: number): Promise<CardCategory> {
    return this.setStatus(id, "active");
  }

  async deactivate(id: number): Promise<CardCategory> {
    return this.setStatus(id, "inactive");
  }
}

export const categoryService = new CategoryService();
