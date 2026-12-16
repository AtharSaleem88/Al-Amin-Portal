import { AdminCategoryRow } from '@data/categories/category.api';
import { MasterCategory } from './data';

/** Maps a backend AdminCategoryRow to the MasterCategory view model used by the list and modal forms. */
export function toMasterCategory(row: AdminCategoryRow): MasterCategory {
  const slug = row.name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');

  return {
    id: row.id,
    name: row.name,
    slug,
    image: row.image ?? '',
    imageBasePath: row.imageBasePath,
    icon: 'solar:box-minimalistic-linear',
    subCategoryCount: row.subCategoryCount,
    totalProducts: row.totalProducts,
    status: row.status,
    createdBy: 'Admin',
    skuPrefix: '',
    description: '',
    priority: row.priority,
  };
}

/** Extracts a user-facing error message from an HTTP ProblemDetails or API error response. */
export function extractCategoryApiError(error: unknown, fallback: string): string {
  if (error && typeof error === 'object' && 'error' in error) {
    const body = (error as { error?: unknown }).error;
    if (body && typeof body === 'object') {
      const details = body as { title?: unknown; message?: unknown; detail?: unknown };
      if (typeof details.title === 'string' && details.title.trim()) return details.title;
      if (typeof details.message === 'string' && details.message.trim()) return details.message;
      if (typeof details.detail === 'string' && details.detail.trim()) return details.detail;
    }
  }
  return fallback;
}
