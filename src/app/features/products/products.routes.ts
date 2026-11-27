import type { CanDeactivateFn, Route } from '@angular/router';
import type { ProductEditorComponent } from './pages/product-editor.component';

const confirmProductDiscard: CanDeactivateFn<ProductEditorComponent> = component =>
  !component.form.dirty || window.confirm('Discard unsaved product changes?');

const loadEditor = () => import('./pages/product-editor.component').then(module => module.ProductEditorComponent);

export const PRODUCT_ROUTES: Route[] = [
  {
    path: 'list',
    loadComponent: () => import('./pages/product-search.component').then(module => module.ProductSearchComponent),
    data: { title: 'Product Inventory & Stock' },
  },
  {
    path: 'manage',
    loadComponent: loadEditor,
    canDeactivate: [confirmProductDiscard],
    data: { title: 'Manage Product' },
  },
  {
    path: 'add',
    loadComponent: loadEditor,
    canDeactivate: [confirmProductDiscard],
    data: { title: 'Add Product' },
  },
  {
    path: 'edit',
    loadComponent: loadEditor,
    canDeactivate: [confirmProductDiscard],
    data: { title: 'Edit Product' },
  },
  {
    path: 'details',
    redirectTo: 'list',
    pathMatch: 'full',
  },
  {
    path: 'grid',
    redirectTo: 'list',
    pathMatch: 'full',
  },
];

export const PRODUCTS_ROUTES = PRODUCT_ROUTES;
