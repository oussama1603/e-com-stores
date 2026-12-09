import type { Category, CategoryInput } from '@multistore/shared';
import { prisma } from '../../lib/prisma.js';
import { HttpError } from '../../utils/http-error.js';
import { slugify, uniqueSlug } from '../../utils/slug.js';

export async function listCategories(storeId: string): Promise<Category[]> {
  const rows = await prisma.category.findMany({
    where: { storeId },
    orderBy: { name: 'asc' },
    include: { _count: { select: { products: true } } },
  });
  return rows.map((c) => ({
    id: c.id,
    name: c.name,
    slug: c.slug,
    productCount: c._count.products,
  }));
}

export async function createCategory(storeId: string, input: CategoryInput): Promise<Category> {
  const existing = await prisma.category.findFirst({
    where: { storeId, name: { equals: input.name, mode: 'insensitive' } },
    select: { id: true },
  });
  if (existing) {
    throw HttpError.conflict('A category with this name already exists', {
      name: ['A category with this name already exists'],
    });
  }

  const base = slugify(input.name, 'category');
  const slug = await uniqueSlug(
    base,
    async (s) => (await prisma.category.count({ where: { storeId, slug: s } })) > 0,
  );
  const category = await prisma.category.create({
    data: { storeId, name: input.name, slug },
  });
  return { id: category.id, name: category.name, slug: category.slug, productCount: 0 };
}

/** Products in the category keep existing and become uncategorized (ON DELETE SET NULL). */
export async function deleteCategory(storeId: string, categoryId: string): Promise<void> {
  const { count } = await prisma.category.deleteMany({ where: { id: categoryId, storeId } });
  if (count === 0) throw HttpError.notFound('Category not found');
}
