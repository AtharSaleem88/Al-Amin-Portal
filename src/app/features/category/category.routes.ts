import type { Routes } from '@angular/router';
import { backendUnavailable } from '@shared/ui/backend-unavailable/backend-unavailable.route';

const loadCatalog = () => import('./pages/catalog-browser.component').then(module => module.CatalogBrowserComponent);

export const CATEGORY_ROUTES: Routes = [
  { path: 'list', loadComponent: loadCatalog, data: { title: 'Categories', view: 'categories' } },
  { path: 'sub-category', loadComponent: loadCatalog, data: { title: 'Departments', view: 'departments' } },
  { path: 'sub-sub-category', loadComponent: loadCatalog, data: { title: 'Sub-subcategories', view: 'unavailable' } },
  { path: 'brands', loadComponent: loadCatalog, data: { title: 'Brands', view: 'brands' } },
  backendUnavailable('landing-sections', 'Landing Page Sections', 'The backend does not yet expose landing banner management.'),
  { path: 'edit', redirectTo: 'list' },
  { path: 'add', redirectTo: 'list' },
];

export const CATEGORIES_ROUTES = CATEGORY_ROUTES;
