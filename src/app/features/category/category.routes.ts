import type { Routes } from '@angular/router';

const loadCatalog = () => import('./pages/catalog-browser.component').then(module => module.CatalogBrowserComponent);

export const CATEGORY_ROUTES: Routes = [
  { path: 'list', loadComponent: loadCatalog, data: { title: 'Categories', view: 'categories' } },
  { path: 'sub-category', loadComponent: loadCatalog, data: { title: 'Departments', view: 'departments' } },
  { path: 'sub-sub-category', loadComponent: loadCatalog, data: { title: 'Sub-subcategories', view: 'unavailable' } },
  { path: 'brands', loadComponent: loadCatalog, data: { title: 'Brands', view: 'brands' } },
  {
    path: 'landing-sections',
    loadComponent: () => import('./landing-sections/landing-sections.component').then(module => module.LandingSectionsComponent),
    data: { title: 'Landing Page Sections' },
  },
  { path: 'edit', redirectTo: 'list' },
  { path: 'add', redirectTo: 'list' },
];

export const CATEGORIES_ROUTES = CATEGORY_ROUTES;
